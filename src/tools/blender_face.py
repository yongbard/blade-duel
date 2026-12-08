# 원화의 얼굴을 모델 얼굴 텍스처에 정면 투영으로 굽는다 (TRELLIS 는 원화를 518px 로 줄여 읽어 얼굴이 뭉개진다)
# 원화와 모델은 같은 정면·같은 비율이라 둘의 전신 사각형을 맞추면 위치가 맞는다
# 실행: blender -b --factory-startup -P src/blender_face.py -- {모델.glb} {원화.png} {출력.glb} {얼굴 사각형 x0,y0,x1,y1(원화 픽셀)}
import sys
import bpy
import numpy as np
from mathutils import Vector

src, concept_path, out, box = sys.argv[sys.argv.index('--') + 1:][:4]
bx0, by0, bx1, by1 = map(float, box.split(','))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
me = mesh.data
tex = next(n.image for m in me.materials for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
TW, TH = tex.size
T = np.array(tex.pixels[:], dtype=np.float32).reshape(TH, TW, 4)

ci = bpy.data.images.load(concept_path)
CW, CH = ci.size
C = np.array(ci.pixels[:], dtype=np.float32).reshape(CH, CW, 4)[::-1]  # 위가 0 인 행으로
dark = C[..., :3].sum(2) < 720 / 255   # 흰 배경이 아닌 곳 = 캐릭터
C = np.concatenate([C, dark[..., None].astype(np.float32)], -1)   # 5번째 칸: 캐릭터 몫 (실루엣이 조금 어긋나도 흰 배경을 칠하지 않게)
ys, xs = np.where(dark)
cx0, cx1, cy0, cy1 = xs.min(), xs.max(), ys.min(), ys.max()

W = mesh.matrix_world
P = np.array([(W @ v.co)[:] for v in me.vertices])
lo, hi = P.min(0), P.max(0)


def to_concept(p):
    # 모델 (x, z) → 원화 픽셀 (px, py)
    px = cx0 + (p[..., 0] - lo[0]) / (hi[0] - lo[0]) * (cx1 - cx0)
    py = cy1 - (p[..., 2] - lo[2]) / (hi[2] - lo[2]) * (cy1 - cy0)
    return px, py


def sample(px, py):
    x0 = np.clip(np.floor(px).astype(int), 0, CW - 2); y0 = np.clip(np.floor(py).astype(int), 0, CH - 2)
    fx = (px - x0)[..., None]; fy = (py - y0)[..., None]
    c = C[y0, x0] * (1 - fx) * (1 - fy) + C[y0, x0 + 1] * fx * (1 - fy) + C[y0 + 1, x0] * (1 - fx) * fy + C[y0 + 1, x0 + 1] * fx * fy
    return c[..., :3], c[..., 4]   # 색, 캐릭터 몫(배경이면 0)


uv = np.zeros((len(me.loops), 2))
me.uv_layers.active.data.foreach_get('uv', uv.ravel())
me.calc_loop_triangles()
painted = 0
bw, bh = bx1 - bx0, by1 - by0
for t in me.loop_triangles:
    n = (W.to_3x3() @ t.normal).normalized()
    if n.y > -0.2: continue   # 앞(-y)을 보는 면만
    tp = P[list(t.vertices)]
    px, py = to_concept(tp.mean(0))
    if not (bx0 <= px <= bx1 and by0 <= py <= by1): continue
    tuv = uv[list(t.loops)] * [TW, TH]
    (u0, v0), (u1, v1), (u2, v2) = tuv
    xs_ = np.arange(int(np.floor(tuv[:, 0].min())), int(np.ceil(tuv[:, 0].max())) + 1)
    ys_ = np.arange(int(np.floor(tuv[:, 1].min())), int(np.ceil(tuv[:, 1].max())) + 1)
    gx, gy = np.meshgrid(xs_ + 0.5, ys_ + 0.5)
    d = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
    if abs(d) < 1e-9: continue
    a = ((v1 - v2) * (gx - u2) + (u2 - u1) * (gy - v2)) / d
    b = ((v2 - v0) * (gx - u2) + (u0 - u2) * (gy - v2)) / d
    c = 1 - a - b
    inside = (a >= -0.02) & (b >= -0.02) & (c >= -0.02)
    if not inside.any(): continue
    p3 = a[..., None] * tp[0] + b[..., None] * tp[1] + c[..., None] * tp[2]
    qx, qy = to_concept(p3)
    # 사각형 가장자리와 옆을 보는 면은 원래 색과 섞는다 (경계가 안 보이게)
    edge = np.clip(np.minimum.reduce([qx - bx0, bx1 - qx, qy - by0, by1 - qy]) / (0.15 * min(bw, bh)), 0, 1)
    wgt = (edge * np.clip((-n.y - 0.2) / 0.5, 0, 1))[..., None]
    rows, cols = np.clip(gy.astype(int), 0, TH - 1), np.clip(gx.astype(int), 0, TW - 1)
    old = T[rows, cols, :3]
    col, inner = sample(qx, qy)
    wgt = wgt * np.clip((inner[..., None] - 0.5) * 2, 0, 1)
    new = old * (1 - wgt) + (np.array([1.0, 0, 0]) if 'DEBUG' in __import__('os').environ else col) * wgt
    T[rows[inside], cols[inside], :3] = new[inside]
    painted += int(inside.sum())
print('FACE texels', painted, 'texture', TW, TH)

tex.pixels[:] = T.ravel()
tex.filepath_raw = out.replace('.glb', '_tex.png')
tex.file_format = 'PNG'
tex.save()
# 가져온 이미지는 원본 바이트가 묶여 있어 내보내기가 그것을 쓴다. 저장한 파일로 새 이미지를 만들어 바꿔 끼운다
img = bpy.data.images.load(tex.filepath_raw)
img.pack()
for m in me.materials:
    for nd in m.node_tree.nodes:
        if nd.type == 'TEX_IMAGE' and nd.image == tex: nd.image = img
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
print('OUT', out)
