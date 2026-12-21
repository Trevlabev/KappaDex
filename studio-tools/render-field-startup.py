# GreenKappa Labs original Field Unit 02 startup derivative.
# blender -b -t 12 --python studio-tools/render-field-startup.py -- standalone/private-living/Field02-Compact.glb /tmp/field-frames
# ffmpeg -framerate 24 -i /tmp/field-frames/frame-%04d.png -vf hqdn3d=2.0:1.5:3:3 -c:v libvpx-vp9 -crf 24 -b:v 0 -row-mt 1 -pix_fmt yuv420p -an standalone/public/living-assets/field-open-cinematic.webm
# Original authored model and Open animation remain unmodified.
import bpy, math, os, sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
model=args[0]; out=args[1]; mode=args[2] if len(args)>2 else 'all'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=model)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=40
scene.cycles.use_denoising=False
scene.render.resolution_x=704;scene.render.resolution_y=704;scene.render.resolution_percentage=100
scene.render.fps=24;scene.frame_start=1;scene.frame_end=60
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('Midnight studio');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.018,.033,.048,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45
for obj in scene.objects:
 if obj.animation_data:
  for t in obj.animation_data.nla_tracks:t.mute=True
  obj.animation_data.action=None
shield=bpy.data.objects['12_Shield'];shield.animation_data.action=bpy.data.actions['Open_12_Shield']
# Retain exactly the authored Open action. Its original 0-36 frames become 13-49, a 1.5 s open.
for f in shield.animation_data.action.fcurves:
 for k in f.keyframe_points:
  k.co.x+=13;k.handle_left.x+=13;k.handle_right.x+=13
# Branded studio lighting without additional graphics.
def area(name,loc,power,color,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
 ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.035))-ob.location).to_track_quat('-Z','Y').to_euler()
area('Warm key',(-.27,-.35,.40),20,(1,.91,.76),.38)
area('Soft fill',(.32,-.20,.08),13,(.66,.85,1),.32)
area('Jade rim',(.10,.24,.30),21,(.51,1,.79),.25)
data=bpy.data.cameras.new('Product camera');cam=bpy.data.objects.new('Product camera',data);scene.collection.objects.link(cam);scene.camera=cam
data.type='ORTHO';data.ortho_scale=.33;data.lens=50;data.clip_start=.005
# Measure actual closed/open bounds to precisely frame motion.
for t in [1,13,31,49,60]:
 scene.frame_set(t);pts=[ob.matrix_world@Vector(v) for ob in scene.objects if ob.type=='MESH' for v in ob.bound_box];print('BOUND',t,[min(v[i] for v in pts) for i in range(3)],[max(v[i] for v in pts) for i in range(3)])
for f,pos,scale,target in [(1,(.25,-.55,.12),.215,(0,0,.0)),(13,(.18,-.55,.11),.23,(0,0,.005)),(49,(.10,-.55,.10),.275,(0,0,.037)),(60,(.07,-.55,.095),.275,(0,0,.037))]:
 scene.frame_set(f);cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();data.ortho_scale=scale
 cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f);data.keyframe_insert('ortho_scale',frame=f)
os.makedirs(out,exist_ok=True)
if mode=='probe':
 scene.render.resolution_percentage=65
 scene.frame_set(48);scene.render.filepath=out+'/probe.png';bpy.ops.render.render(write_still=True)
else:
 scene.render.filepath=out+'/frame-';bpy.ops.render.render(animation=True)
