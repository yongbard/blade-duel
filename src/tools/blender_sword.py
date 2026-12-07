# 칼(외날, 둥근 코등이, 끈 감은 검은 손잡이)을 Blender 로 만들어 GLB 로 내보낸다
# 손잡이 가운데가 원점, 칼날은 +Z (glTF 로는 +Y). 날은 -Y (glTF 로는 +Z) 쪽
# 종류: long 장검(곧은 날), great 대도(넓고 살짝 휜 날, 긴 손잡이)
# 실행: blender -b --factory-startup -P src/tools/blender_sword.py -- {출력.glb} [long|great]
import sys, math
import bpy, bmesh

args = sys.argv[sys.argv.index('--') + 1:]
out, kind = args[0], (args[1] if len(args) > 1 else 'long')
# 폰에서 잘 보이게 실제보다 조금 크게. L 날 길이, W 날 폭, T 등 두께, C 끝에서 등 쪽으로 휜 정도, G 손잡이 길이, R 코등이 반지름
L, W, T, C, G, R = {'long': (0.82, 0.042, 0.012, 0.0, 0.2, 0.036), 'great': (0.9, 0.06, 0.014, 0.05, 0.3, 0.045)}[kind]
bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    return m


STEEL = mat('steel', (0.78, 0.8, 0.84), 1.0, 0.28)
EDGE = mat('edge', (0.95, 0.96, 0.98), 1.0, 0.12)
IRON = mat('iron', (0.12, 0.1, 0.09), 0.8, 0.45)
WRAP = mat('wrap', (0.03, 0.03, 0.035), 0.0, 0.8)
RED = mat('cord', (0.42, 0.04, 0.07), 0.0, 0.6)


def obj(name, bm, m):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o


# 칼날: 단면은 등(+y)이 두껍고 날(-y)이 얇은 쐐기. 끝은 등 쪽에 모여 날 쪽이 비스듬히 깎인다
z0 = 0.115
bend = lambda f: C * f * f   # 날 길이 비율 f 에서 등 쪽으로 휜 양
bm = bmesh.new()
sec = [(T / 2, W / 2), (-T / 2, W / 2), (-0.0015, -W / 2 + 0.006), (0, -W / 2), (0.0015, -W / 2 + 0.006)]   # (x, y)
rings = [[bm.verts.new((x, y + bend(f), z0 + L * f)) for x, y in sec] for f in (0, 0.3, 0.6, 0.85)]
tip = bm.verts.new((0, W / 2 - 0.003 + bend(1), z0 + L))
for a, b in zip(rings, rings[1:]):
    for i in range(5):
        j = (i + 1) % 5
        bm.faces.new((a[i], a[j], b[j], b[i]))
for i in range(5):
    bm.faces.new((rings[-1][i], rings[-1][(i + 1) % 5], tip))
bm.faces.new(rings[0][::-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
blade = obj('blade', bm, STEEL)
blade.data.materials.append(EDGE)
for f in blade.data.polygons:   # 날 쪽 면은 더 밝은 재질
    if all(blade.data.vertices[v].co.y < -W / 2 + 0.007 for v in f.vertices): f.material_index = 1

# 코등이: 둥근 판, 칼날 밑 받침
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=R, radius2=R, depth=0.008)
bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.004, z0 - 0.006))
obj('guard', bm, IRON)
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.016, radius2=0.014, depth=0.02)
bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.004, z0 - 0.02))
obj('collar', bm, IRON)

# 손잡이: 타원 기둥 + 끈 마디(조금 굵은 고리)
bm = bmesh.new()
gc = z0 - 0.03 - G / 2   # 손잡이 가운데
bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.015, radius2=0.015, depth=G)
bmesh.ops.scale(bm, vec=(0.8, 1.0, 1.0), verts=bm.verts)
bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.004, gc))
obj('grip', bm, WRAP)
n = round(G / 0.033)
for i in range(n):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.0165, radius2=0.0165, depth=0.008)
    bmesh.ops.scale(bm, vec=(0.8, 1.0, 1.0), verts=bm.verts)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.004, z0 - 0.05 - i * (G - 0.04) / (n - 1)))
    obj('wrap%d' % i, bm, RED)
# 끝 마개
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.016, radius2=0.012, depth=0.016)
bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.004, z0 - 0.038 - G))
obj('pommel', bm, IRON)

# 손잡이 가운데를 원점으로, 하나로 합친다
for o in bpy.data.objects: o.location.z -= gc
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.data.objects['blade']
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
s = bpy.context.active_object
s.name = 'sword'
print('SWORD', kind, 'tris', sum(len(p.vertices) - 2 for p in s.data.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
print('OUT', out)
