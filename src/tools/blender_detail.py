# 색 텍스처의 잔 명암(주름·천 결)을 요철 지도(normal map)로 만들어 붙인다. 모양은 그대로, 빛이 닿을 때 결이 산다
# 실행: blender -b --factory-startup -P src/tools/blender_detail.py -- {입력.glb} {출력.glb} [세기=2.5]
import sys
import bpy
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:]
src, out = args[:2]
strength = float(args[2]) if len(args) > 2 else 2.5
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
mat = mesh.data.materials[0]
nodes, links = mat.node_tree.nodes, mat.node_tree.links
tex = next(n.image for n in nodes if n.type == 'TEX_IMAGE' and n.image)
W, H = tex.size
C = np.array(tex.pixels[:], dtype=np.float32).reshape(H, W, 4)[..., :3]
L = C @ np.array([0.299, 0.587, 0.114], dtype=np.float32)


def box(a, r):   # 가로·세로 상자 흐림 (누적합)
    for ax in (0, 1):
        p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(2)], mode='edge').cumsum(ax)
        a = (np.take(p, range(2 * r + 1, p.shape[ax]), ax) - np.take(p, range(0, p.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
    return a


h = L - box(box(L, 6), 6)            # 큰 명암(빛)은 빼고 잔 결만 높이로
h = box(h, 1)                        # 낟알 잡음 줄이기
gx = np.gradient(h, axis=1) * strength * 10
gy = np.gradient(h, axis=0) * strength * 10
n = np.stack([-gx, -gy, np.ones_like(h)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
img = bpy.data.images.new('detail_normal', W, H, alpha=True)
img.colorspace_settings.name = 'Non-Color'
px = np.concatenate([n * 0.5 + 0.5, np.ones((H, W, 1), np.float32)], -1)
img.pixels[:] = px.ravel()
img.filepath_raw = out.replace('.glb', '_normal.png')
img.file_format = 'PNG'
img.save()
img.pack()

bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
tn = nodes.new('ShaderNodeTexImage'); tn.image = img
nm = nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0
links.new(tn.outputs['Color'], nm.inputs['Color'])
links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
print('DETAIL', W, H, 'height p99', float(np.percentile(np.abs(h), 99)), 'OUT', out)
