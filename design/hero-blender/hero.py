import bpy,math,random,sys
from mathutils import Vector,noise
W,H,S,OUT=[*map(int,sys.argv[sys.argv.index('--')+1:][:3]),sys.argv[-1]];KEY=sys.argv[-2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=S;cy.use_denoising=True;cy.max_bounces=6;cy.transparent_max_bounces=12
try:
    pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices()
    for d in pr.devices:d.use=True
    cy.device='GPU'
except Exception as e:print('cpu',e)
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.1
def mat(n,c,r=.6,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m,b
def mesh(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);me.materials.append(m)
    if smooth:me.shade_smooth()
    return o
def box(n,x0,x1,y0,y1,z0,z1,m,bev=.006,par=None):
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)];o=mesh(n,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,False)
    b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;o.data.shade_smooth()
    o.modifiers.new('w','WEIGHTED_NORMAL')
    if par:o.parent=par
    return o
BW,BH,BD,ROT=1.41,2.0,.25,math.radians(-27);BP=Vector((-.12,0,.015))
import os;PLAIN=bool(os.environ.get('PLAIN'))
# snow
sm,sb=mat('snow',(.86,.9,.97),.55,Subsurface_Weight=.35,Subsurface_Scale=.06);nt=sm.node_tree;N=nt.nodes;L=nt.links
if PLAIN:
    sb.inputs['Base Color'].default_value=(.80,.62,.40,1);sb.inputs['Subsurface Weight'].default_value=0;sb.inputs['Roughness'].default_value=.9
sb.inputs['Subsurface Radius'].default_value=(.5,.8,1)
tc=N.new('ShaderNodeTexCoord');nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=38;nz.inputs['Detail'].default_value=8;bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.28;bp.inputs['Distance'].default_value=.02
L.new(tc.outputs['Object'],nz.inputs['Vector']);L.new(nz.outputs['Fac'],bp.inputs['Height']);L.new(bp.outputs['Normal'],sb.inputs['Normal'])
gm=sm.copy();g=gm.node_tree;at=g.nodes.new('ShaderNodeAttribute');at.attribute_name='fade';g.links.new(at.outputs['Fac'],g.nodes['Principled BSDF'].inputs['Alpha'])
c,s=math.cos(-ROT),math.sin(-ROT)
def rectd(x,y):
    dx,dy=x-BP.x,y-BP.y;u,v=c*dx-s*dy,s*dx+c*dy
    a,b=max(abs(u)-BW/2,0),max(abs(v)-BD/2,0);return math.hypot(a,b)
MP=Vector({'tanets':(-1.03,-.95,0),'seryy-dol':(-1.0,-.95,0),'orden':(-1.0,-.8,0),'ambook':(-1.12,-.42,0)}[KEY])
def hgt(x,y):
    p=Vector((x*.55,y*.8,3.1));h=.2*noise.noise(p)+.1*noise.noise(p*2.7)+.03*noise.noise(p*7)+.012*noise.noise(p*17)
    d=rectd(x,y);h=h*min(1,.08+d*.9)+.055*math.exp(-(d/.13)**2)*(1+.8*noise.noise(Vector((x*5,y*5,1))))-.03*math.exp(-((d-.32)/.16)**2)
    m=math.hypot(x-MP.x,y-MP.y);return h+.03*math.exp(-(m/.07)**2)
nx,ny=560,420;X0,X1,Y0,Y1=-3.6,3.6,-4.2,2.6;vs=[];fd=[]
for j in range(ny):
    y=Y0+(Y1-Y0)*(j/(ny-1))
    for i in range(nx):
        x=X0+(X1-X0)*i/(nx-1);vs.append((x,y,hgt(x,y)))
        e=y+.75*noise.noise(Vector((x*1.3,2,5)))+.25*noise.noise(Vector((x*6,y*3,5)));t=min(1,max(0,(1.75-e)/1.35));fd.append(t*t*(3-2*t))
go=mesh('ground',vs,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)],gm)
a=go.data.attributes.new('fade','FLOAT','POINT');a.data.foreach_set('value',fd)
# book
bk=bpy.data.objects.new('book',None);sc.collection.objects.link(bk);bk.location=BP;bk.rotation_euler=(math.radians(-2.5),0,ROT)
cm,cb=mat('cover',(1,1,1),.38,Coat_Weight=.15);im=cm.node_tree.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(bpy.path.abspath('//')+'cover.png' if False else sys.argv[-1].rsplit('/',1)[0]+'/cover-'+KEY+'.png');cm.node_tree.links.new(im.outputs['Color'],cb.inputs['Base Color'])
wm,_=mat('board',(.86,.85,.83),.45);pm,pb=mat('pages',(.86,.81,.7),.85)
pn=pm.node_tree;wv=pn.nodes.new('ShaderNodeTexNoise');mp=pn.nodes.new('ShaderNodeMapping');t2=pn.nodes.new('ShaderNodeTexCoord');mp.inputs['Scale'].default_value=(1,260,1);wv.inputs['Scale'].default_value=1.2
rp=pn.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.3;rp.color_ramp.elements[0].color=(.5,.44,.35,1);rp.color_ramp.elements[1].position=.62;rp.color_ramp.elements[1].color=(.93,.89,.79,1)
pn.links.new(t2.outputs['Object'],mp.inputs['Vector']);pn.links.new(mp.outputs['Vector'],wv.inputs['Vector']);pn.links.new(wv.outputs['Fac'],rp.inputs['Fac']);pn.links.new(rp.outputs['Color'],pb.inputs['Base Color'])
w,d,t=BW/2,BD/2,.022
box('pg',-w+.02,w-.035,-d+t,d-t,.03,BH-.03,pm,.004,bk)
fr=box('front',-w,w,-d,-d+t,0,BH,wm,.008,bk);box('back',-w,w,d-t,d,0,BH,wm,.008,bk);box('spine',-w,-w+.022,-d,d,0,BH,wm,.01,bk)
f=mesh('art',[(-w+.004,-d-.0012,.004),(w-.004,-d-.0012,.004),(w-.004,-d-.0012,BH-.004),(-w+.004,-d-.0012,BH-.004)],[(0,1,2,3)],cm,False);uv=f.data.uv_layers.new();[setattr(uv.data[i],'uv',q) for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)])];f.parent=bk
# hinge groove
box('groove',-w+.075,-w+.083,-d-.002,-d+.004,.004,BH-.004,mat('gr',(.55,.55,.55),.6)[0],.001,bk)
# snow on the top edge
def cap(x0,x1,seed,hh):
    n,k=150,26;v=[]
    for i in range(n):
        u=i/(n-1);e=min(1,min(u,1-u)*7)**.5;x=x0+(x1-x0)*u;hgt_=hh*e*(.75+.6*noise.noise(Vector((u*5,seed,0)))+.2*noise.noise(Vector((u*17,seed,3))));dep=(d+.028)*e*(.95+.12*noise.noise(Vector((u*8,seed,7))))+.002
        for q in range(k):
            a=math.pi*2*q/k;zz=math.sin(a);z=hgt_*max(zz,0)**.75 if zz>0 else .022*zz*e*(1+1.6*max(0,noise.noise(Vector((u*13,seed,q*.01)))));v.append((x,-math.cos(a)*dep*(1-.0*z),BH+.004+z))
    fs=[(i*k+q,i*k+(q+1)%k,(i+1)*k+(q+1)%k,(i+1)*k+q) for i in range(n-1) for q in range(k)]+[tuple(range(k)),tuple(range((n-1)*k,n*k))[::-1]]
    o=mesh('cap',v,fs,sm);o.parent=bk
if not PLAIN:cap(-w+.01,w*.52,2.3,.085);cap(w*.6,w*.93,8.1,.04)
def light(ty,n,**k):
    l=bpy.data.lights.new(n,ty);o=bpy.data.objects.new(n,l);sc.collection.objects.link(o)
    for a,v in k.items():setattr(l,a,v)
    return o
T=None
if KEY=='tanets':
# match
    M=bpy.data.objects.new('m',None);sc.collection.objects.link(M);M.location=(MP.x,MP.y,-.12);M.rotation_euler=(math.radians(5),math.radians(9),.5)
    woo,wb=mat('wood',(.78,.6,.36),.7);wn=woo.node_tree;tc2=wn.nodes.new('ShaderNodeTexCoord');sx=wn.nodes.new('ShaderNodeSeparateXYZ');r2=wn.nodes.new('ShaderNodeValToRGB');e=r2.color_ramp.elements;e[0].position=.55;e[0].color=(.8,.62,.38,1);e[1].position=.72;e[1].color=(.02,.015,.012,1)
    wn.links.new(tc2.outputs['Object'],sx.inputs['Vector']);wn.links.new(sx.outputs['Z'],r2.inputs['Fac']);wn.links.new(r2.outputs['Color'],wb.inputs['Base Color'])
    box('stick',-.021,.021,-.021,.021,0,.78,woo,.004,M)
    hm,_=mat('head',(.03,.012,.01),.9);bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.034);hd=bpy.context.object;hd.scale=(1,1,1.45);hd.location=(0,0,.79);hd.parent=M;hd.data.materials.append(hm);hd.data.shade_smooth()
    def flame(r,h,cin,cout,st,z,al):
        m=bpy.data.materials.new('fl');m.use_nodes=True;q=m.node_tree;q.nodes.clear();o=q.nodes.new('ShaderNodeOutputMaterial');em=q.nodes.new('ShaderNodeEmission');tr=q.nodes.new('ShaderNodeBsdfTransparent');mx=q.nodes.new('ShaderNodeMixShader');lw=q.nodes.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.35;cr=q.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(*cin,1);cr.color_ramp.elements[1].color=(*cout,1);cr.color_ramp.elements[1].position=.75
        mm=q.nodes.new('ShaderNodeMapRange');mm.inputs[1].default_value=.15;mm.inputs[2].default_value=.95;mm.inputs[3].default_value=al;mm.inputs[4].default_value=0
        q.links.new(lw.outputs['Facing'],cr.inputs[0]);q.links.new(cr.outputs[0],em.inputs[0]);em.inputs[1].default_value=st;q.links.new(lw.outputs['Facing'],mm.inputs[0]);q.links.new(mm.outputs[0],mx.inputs[0]);q.links.new(tr.outputs[0],mx.inputs[1]);q.links.new(em.outputs[0],mx.inputs[2]);q.links.new(mx.outputs[0],o.inputs[0])
        n,k=40,28;v=[]
        for i in range(n):
            u=i/(n-1);rr=r*(math.sin(math.pi*min(1,u**.62))**.85)*(1-.25*u)+.0005;sw=.03*u*u*math.sin(u*4)
            for j in range(k):a=2*math.pi*j/k;v.append((rr*math.cos(a)+sw-.03*u*u,rr*math.sin(a),z+h*u))
        o=mesh('flame',v,[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k)],m);o.location=M.matrix_basis@Vector((0,0,0)) if 0 else (0,0,0);o.visible_shadow=False;return o
    bpy.context.view_layer.update();T=M.matrix_world@Vector((0,0,.76))
    for a_ in[(.056,.40,(1,.42,.1),(1,.16,.02),1.5,.0,.8),(.034,.27,(1,.8,.5),(1,.4,.08),3.2,.02,1)]:
        o=flame(*a_);o.location=T
WARM=(26,(1,.6,.3))
def lathe(n,pr,m,par,k=64):
    v=[(r_*math.cos(2*math.pi*q/k),r_*math.sin(2*math.pi*q/k),z) for r_,z in pr for q in range(k)]
    o=mesh(n,v,[(i*k+q,i*k+(q+1)%k,(i+1)*k+(q+1)%k,(i+1)*k+q) for i in range(len(pr)-1) for q in range(k)],m);o.parent=par;return o
def tube(n,pts,rad,m,par,res=6):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=rad;cu.bevel_resolution=res;cu.use_fill_caps=True;sp=cu.splines.new('NURBS' if len(pts)>2 else 'POLY');sp.points.add(len(pts)-1)
    for a_,q in zip(sp.points,pts):a_.co=(*q,1)
    if len(pts)>2:sp.use_endpoint_u=True;sp.order_u=min(4,len(pts));sp.resolution_u=16
    o=bpy.data.objects.new(n,cu);sc.collection.objects.link(o);cu.materials.append(m);o.parent=par;return o
G=bpy.data.objects.new('thing',None);sc.collection.objects.link(G);gz=hgt(MP.x,MP.y)
if KEY=='orden':
    br,_=mat('brass',(.78,.5,.17),.24,Metallic=1);G.location=(MP.x,MP.y,gz-.05);G.rotation_euler=(0,math.radians(-3),math.radians(34));G.scale=(.86,)*3
    lathe('foot',[(0,.0),(.23,.0),(.235,.03),(.2,.06),(.17,.07),(.13,.12),(.07,.17),(.05,.2),(.062,.225),(.04,.25),(.03,.3),(.026,.75),(.03,.95),(.045,.98),(.03,1.01),(.026,1.06),(.05,1.09),(.055,1.13),(.03,1.17),(.012,1.2),(.02,1.225),(0,1.25)],br,G)
    A=math.radians(9);cx_,sx_=math.cos(A),math.sin(A);piv=1.1
    def arm(u,h):return (u*cx_+h*sx_,-.0,piv-u*sx_+h*cx_)
    tube('beam',[arm(-.44,.0),arm(-.47,.05),arm(-.4,.09),arm(-.25,.01),arm(-.1,.07),arm(0,.03),arm(.1,.07),arm(.25,.01),arm(.4,.09),arm(.47,.05),arm(.44,.0)],.017,br,G)
    for sg,ln in((-1,.5),(1,.5)):
        e_=arm(.45*sg,.0);cz=e_[2]-ln
        lathe('pan',[(0,0),(.1,.004),(.17,.03),(.205,.062),(.212,.062),(.175,.022),(.1,-.008),(0,-.012)],br,G).location=(e_[0],0,cz)
        for q in range(3):
            a_=2*math.pi*q/3+.5;tube('ch',[(e_[0],0,e_[2]),(e_[0]+.2*math.cos(a_),.2*math.sin(a_),cz+.06)],.0045,br,G)
        lathe('hook',[(.001,-.02),(.02,0),(.001,.02)],br,G,24).location=e_
        if sg>0:   # the crumpled page of the cover
            pp,_=mat('paper',(.9,.89,.86),.8);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=.115);o=bpy.context.object;o.data.materials.append(pp)
            for v_ in o.data.vertices:v_.co*=1+.34*(abs(noise.noise(v_.co*17))-.2)+.3*(abs(noise.noise(v_.co*34))-.15)
            o.location=(e_[0],0,cz+.11);o.parent=G;de=o.modifiers.new('d','DECIMATE');de.ratio=.22;o.data.shade_flat()
if KEY=='seryy-dol':
    WARM=(20,(1,.55,.25));si,_=mat('silver',(.62,.6,.57),.3,Metallic=1);bl,_=mat('enamel',(.012,.012,.016),.35);G.location=(MP.x,MP.y,gz+.17);G.rotation_euler=(math.radians(36),math.radians(-6),math.radians(38));G.scale=(1.25,)*3
    n,k=420,144;v=[]   # the band
    for i in range(n):
        a_=2*math.pi*i/n;up=(1+math.sin(a_))/2;wd_=.05+.10*up**3;th=.022+.03*up**4;R=.2+th
        for q in range(k):
            y_=-1+2*(q+.5)/(k/2) if q<k/2 else 1-2*(q-k/2+.5)/(k/2);rr=R+(1 if q<k/2 else -1)*th*max(0,1-abs(y_)**4)**.5
            v.append((rr*math.cos(a_),wd_*y_,rr*math.sin(a_)))
    mesh('band',v,[(i*k+q,i*k+(q+1)%k,((i+1)%n)*k+(q+1)%k,((i+1)%n)*k+q) for i in range(n) for q in range(k)],si).parent=G
    bo=G.children[-1] if G.children else [o for o in bpy.data.objects if o.name=='band'][0];bo=bpy.data.objects['band'];bo.data.materials.append(bl)
    for p_ in bo.data.polygons:   # the squares of the cover, black in the hollows
        c_=p_.center;R_=math.hypot(c_.x,c_.z);a_=math.degrees(math.atan2(c_.z,c_.x))
        if (p_.normal.x*c_.x+p_.normal.z*c_.z)<=.35*R_:continue
        for m_ in(38,142):
            u_=abs(a_-m_)*math.pi/180*R_;d_=max(u_,abs(c_.y))
            if d_<.014 or .028<d_<.042 or .058<d_<.066:p_.material_index=1
    o=lathe('bezel',[(.125,-.03),(.15,0),(.158,.03),(.15,.055),(.132,.066),(.122,.05)],si,G);o.location=(0,0,.262);o.scale=(1,1.12,1)
    for q in range(26):
        a_=2*math.pi*q/26;bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.0125,location=(.153*math.cos(a_),.171*math.sin(a_),.312));o=bpy.context.object;o.parent=G;o.data.materials.append(si);o.data.shade_smooth()
    gem=bpy.data.materials.new('gem');gem.use_nodes=True;gb=gem.node_tree.nodes['Principled BSDF'];gb.inputs['Base Color'].default_value=(.42,.003,.008,1);gb.inputs['Roughness'].default_value=.04;gb.inputs['Transmission Weight'].default_value=.9;gb.inputs['IOR'].default_value=1.76;gb.inputs['Emission Color'].default_value=(1,.03,.01,1);gb.inputs['Emission Strength'].default_value=.1
    o=lathe('stone',[(0,-.05),(.07,-.03),(.124,.012),(.126,.02),(.104,.058),(.068,.082),(0,.084)],gem,G,9);o.location=(0,0,.31);o.scale=(1,1.12,1);o.data.shade_flat()
    pl=light('POINT','stone',energy=1.6,color=(1,.08,.03),shadow_soft_size=.08);pl.location=(MP.x-.05,MP.y-.45,gz+.35)
if KEY=='ambook':
    WARM=(22,(1,.66,.36));ye,yb=mat('silk',(1,.6,.03),.42,Sheen_Weight=.3);vi,_=mat('violet',(.13,.06,.3),.32,Coat_Weight=.5);dk,_=mat('steel',(.03,.03,.04),.3,Metallic=.9)
    G.location=(MP.x,MP.y,gz-.1);G.rotation_euler=(math.radians(-9),math.radians(15),math.radians(-25));G.scale=(1.06,)*3
    n,k=90,200;v=[]
    for i in range(n):
        u=i/(n-1);z=.2+1.05*u;R=.012+.155*u**.8*(1-.12*u**6)*(1 if u<.97 else 1)
        for q in range(k):
            a_=2*math.pi*q/k;ph=a_*8+u*2.2;w_=.5+.5*math.cos(ph);w_=w_**.55;rr=R*(.66+.34*w_)+(.035*u**6)*(w_-.4);aa=a_+.32*math.sin(ph)/8*2.2+u*.5
            v.append((rr*math.cos(aa),rr*math.sin(aa),z+.05*u**8*(w_-.5)))
    o=mesh('canopy',v,[(i*k+q,i*k+(q+1)%k,(i+1)*k+(q+1)%k,(i+1)*k+q) for i in range(n-1) for q in range(k)],ye);o.parent=G;so=o.modifiers.new('s','SOLIDIFY');so.thickness=.004
    tube('rod',[(0,0,-.05),(0,0,1.45)],.013,dk,G);lathe('tip',[(0,0),(.012,.02),(.02,.2),(.024,.24),(0,.25)],dk,G)
    lathe('tie',[(.128,.9),(.139,.905),(.139,.945),(.13,.95)],ye,G)
    for q in range(8):
        a_=2*math.pi*(q+.05)/8+.5+.0;tube('rib',[(.13*math.cos(a_),.13*math.sin(a_),1.2),(.15*math.cos(a_),.15*math.sin(a_),1.3)],.0065,dk,G)
    tube('hand',[(0,0,1.4),(0,0,1.55),(0,0,1.7),(-.01,0,1.8),(-.09,0,1.86),(-.18,0,1.8),(-.19,0,1.7),(-.19,0,1.66)],.024,vi,G)

if T is not None:
    p=light('POINT','fire',energy=20,color=(1,.5,.18),shadow_soft_size=.06);p.location=T+Vector((0,-.02,.17))
else:   # the same warm evening light from the left, only softer: the four pictures are one series
    p=light('AREA','warm',energy=WARM[0],color=WARM[1],size=.7);p.location=(-2.6,-2.2,.8);p.rotation_euler=(Vector((-.4,-.2,.5))-p.location).to_track_quat('-Z','Y').to_euler()
fl=light('AREA','fill',energy=95 if KEY!='tanets' else 55,color=(1,.95,.88),size=2.5);fl.location=(-1.6,-5,2.4);fl.rotation_euler=(Vector((0,0,1))-fl.location).to_track_quat('-Z','Y').to_euler()
only=bpy.data.collections.new('lit');[only.objects.link(o) for o in bpy.data.objects if o.type in('MESH','CURVE') and o.name.split('.')[0] not in('ground','cap')];fl.light_linking.receiver_collection=only
su=light('SUN','sun',energy=3.2,color=(1,.87,.7),angle=math.radians(3));su.rotation_euler=Vector((-.86,.5,-.36)).to_track_quat('-Z','Y').to_euler()
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,.86,.68,1) if PLAIN else (.52,.68,1,1);bg.inputs[1].default_value=.5
wn=wd.node_tree;im=wn.nodes.new('ShaderNodeTexEnvironment');im.image=bpy.data.images.load(sys.argv[-1].rsplit('/',1)[0]+'/shishkin-1890.jpg');lp=wn.nodes.new('ShaderNodeLightPath');mx=wn.nodes.new('ShaderNodeMixShader');b2=wn.nodes.new('ShaderNodeBackground');b2.inputs[1].default_value=1.1
wn.links.new(im.outputs[0],b2.inputs[0]);wn.links.new(lp.outputs['Is Glossy Ray'],mx.inputs[0]);wn.links.new(bg.outputs[0],mx.inputs[1]);wn.links.new(b2.outputs[0],mx.inputs[2]);wn.links.new(mx.outputs[0],wn.nodes['World Output'].inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(.12,-8,1.35);co.rotation_euler=(math.pi/2,0,0);cam.sensor_fit='VERTICAL';cam.sensor_height=24;cam.lens=24*8/3.85;cam.shift_y=.045;cam.shift_x=.005
cam.dof.use_dof=True;cam.dof.focus_distance=7.8;cam.dof.aperture_fstop=1.2
import os
if os.environ.get('CROP'):
    a_=[float(q) for q in os.environ['CROP'].split(',')];sc.render.use_border=sc.render.use_crop_to_border=True;sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=a_
if os.environ.get('MASK'):go.visible_camera=False;cy.use_denoising=False
sc.render.filepath=OUT;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view as wc
if T is not None:
    v=wc(sc,co,T+Vector((0,0,.15)));print('FLAME',v.x,1-v.y)
