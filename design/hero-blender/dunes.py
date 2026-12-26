"""blender -b --factory-startup -P dunes.py -- W H SAMPLES out.png
The sands behind the books: long soft dunes, a low warm sun, the far ones dissolve into the paper of the page."""
import bpy,math,sys
from mathutils import Vector,noise
W,H,S,OUT=[*map(int,sys.argv[sys.argv.index('--')+1:][:3]),sys.argv[-1]]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=S;cy.use_denoising=True;cy.max_bounces=4
try:
    pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices()
    for d in pr.devices:d.use=True
    cy.device='GPU'
except Exception as e:print('cpu',e)
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.view_settings.view_transform='Standard'
def ridge(x,y,s,a,b):   # a dune: a long slope to the wind, a short one behind the crest
    u=(y+.55*x*a+1.6*noise.noise(Vector((x*.09,y*.05,s)))*2.2)/b;f=u-math.floor(u);k=.72
    v=f/k if f<k else 1-(f-k)/(1-k);return v*v*(3-2*v)
def hgt(x,y):
    amp=.35+.65*max(0,noise.noise(Vector((x*.05,y*.045,9)))+.45)
    h=1.15*amp*ridge(x,y,2,.35,8.5)+.45*ridge(x,y,7,-.5,5.2)*amp+.5*noise.noise(Vector((x*.06,y*.06,4)))
    return h*min(1,max(.05,(y+3)/9))+.05*max(0,y)*.55
nx,ny=900,900;vs=[]
for j in range(ny):
    t=j/(ny-1);y=-4+74*t**1.9
    for i in range(nx):
        x=(i/(nx-1)-.5)*(18+y*1.7+8);vs.append((x,y,hgt(x,y)))
me=bpy.data.meshes.new('d');me.from_pydata(vs,[],[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]);me.shade_smooth()
o=bpy.data.objects.new('d',me);sc.collection.objects.link(o)
m=bpy.data.materials.new('sand');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=.95;b.inputs['Specular IOR Level'].default_value=.1
tc=N.new('ShaderNodeTexCoord');wv=N.new('ShaderNodeTexWave');wv.bands_direction='Y';wv.inputs['Scale'].default_value=2.6;wv.inputs['Distortion'].default_value=5;wv.inputs['Detail'].default_value=2;wv.inputs['Detail Scale'].default_value=.6
nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=60;nz.inputs['Detail'].default_value=6
b1=N.new('ShaderNodeBump');b1.inputs['Strength'].default_value=.16;b1.inputs['Distance'].default_value=.05;b2=N.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.12;b2.inputs['Distance'].default_value=.02
L.new(tc.outputs['Object'],wv.inputs['Vector']);L.new(tc.outputs['Object'],nz.inputs['Vector']);L.new(wv.outputs['Fac'],b1.inputs['Height']);L.new(nz.outputs['Fac'],b2.inputs['Height']);L.new(b1.outputs['Normal'],b2.inputs['Normal']);L.new(b2.outputs['Normal'],b.inputs['Normal'])
b.inputs['Base Color'].default_value=(.80,.62,.40,1)
# the air: with distance the sand turns into the light of the page
cd=N.new('ShaderNodeCameraData');mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=7;mr.inputs[2].default_value=62;mr.interpolation_type='SMOOTHSTEP';mr.inputs[4].default_value=.985
em=N.new('ShaderNodeEmission');em.inputs[0].default_value=(.913,.838,.705,1);mx=N.new('ShaderNodeMixShader')
L.new(cd.outputs['View Z Depth'],mr.inputs[0]);L.new(mr.outputs[0],mx.inputs[0]);L.new(b.outputs[0],mx.inputs[1]);L.new(em.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],N['Material Output'].inputs[0]);me.materials.append(m)
su=bpy.data.lights.new('s','SUN');su.energy=3.3;su.color=(1,.86,.68);su.angle=math.radians(2.5);so=bpy.data.objects.new('s',su);sc.collection.objects.link(so);so.rotation_euler=Vector((-.86,.42,-.30)).to_track_quat('-Z','Y').to_euler()
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;n=wd.node_tree.nodes;l=wd.node_tree.links;bg=n['Background'];bg.inputs[1].default_value=1
g=n.new('ShaderNodeValToRGB');e=g.color_ramp.elements;e[0].position=.0;e[0].color=(.913,.838,.705,1);e[1].position=.42;e[1].color=(.93,.90,.835,1)
t=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');l.new(t.outputs['Generated'],sp.inputs[0]);l.new(sp.outputs['Z'],g.inputs[0]);l.new(g.outputs[0],bg.inputs[0])
lp=n.new('ShaderNodeLightPath');b3=n.new('ShaderNodeBackground');b3.inputs[0].default_value=(1,.88,.72,1);b3.inputs[1].default_value=.5;mm=n.new('ShaderNodeMixShader')
l.new(lp.outputs['Is Camera Ray'],mm.inputs[0]);l.new(b3.outputs[0],mm.inputs[1]);l.new(bg.outputs[0],mm.inputs[2]);l.new(mm.outputs[0],n['World Output'].inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,-8,2.6);co.rotation_euler=(math.radians(88),0,0);cam.lens=34;cam.shift_y=.035
sc.render.filepath=OUT;sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
