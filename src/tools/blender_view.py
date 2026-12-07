# GLB 를 앞·옆·뒤·3/4 에서 렌더링해 한 장씩 PNG 로 저장 (품질 확인용)
# 실행: blender -b --factory-startup -P src/blender_view.py -- {모델.glb} {출력 접두어} [face]  (face: 얼굴만 크게)
import sys, math
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
src, prefix = args[:2]
face = 'face' in args[2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
center, size = (lo + hi) / 2, max(hi - lo)
print('tris', sum(len(o.data.polygons) for o in meshes), 'size', tuple(round(v, 3) for v in hi - lo))

sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 512, 768
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.8, 0.8, 0.8)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.rotation_euler = (math.radians(40), 0, math.radians(20)); sun.data.energy = 3
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = size * (0.22 if face else 1.1)
if face: center.z = hi.z - (hi.z - lo.z) * 0.12
for name, ang in ([('front', 0), ('q34', 35)] if face else [('front', 0), ('side', 90), ('back', 180), ('q34', 35)]):
    a = math.radians(ang)
    cam.location = center + Vector((math.sin(a), -math.cos(a), 0)) * size * 3
    cam.rotation_euler = (math.radians(90), 0, a)
    sc.render.filepath = f'{prefix}_{name}.png'
    bpy.ops.render.render(write_still=True)
