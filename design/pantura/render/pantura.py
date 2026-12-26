# Pantura (Dekito agreed, 26 Dec 2026): low on the hot, rippling asphalt of the north-coast road in a jam (trucks, buses,
# cars, far motorbikes, brake lights; riders only as small far silhouettes), the sea glittering on the left, salted fish
# drying on bamboo racks by the road, wild flowers on the verge, a fierce midday sun going down to a shaded dusk. Heat
# shimmer, grade and the cream with the bottle are added in panturapost.py.
from sambac import *
import json
from bpy_extras.object_utils import world_to_camera_view
B=int(os.environ.get('B',200))
SUNROT=math.radians(220)                                # the sun stands ahead and to the left, over the sea

def sky(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); t=n.new('ShaderNodeTexSky')
    t.sky_type='NISHITA'; t.sun_elevation=math.radians(66); t.sun_rotation=SUNROT; t.altitude=10; t.air_density=1.3; t.dust_density=1.6; t.sun_intensity=.7; t.sun_size=math.radians(1.2)
    l.new(t.outputs[0],b.inputs[0]); b.inputs[1].default_value=.18; l.new(b.outputs[0],o.inputs[0]); return t,b

def box(s,name,c,size,m,parent=None):
    x,y,z=size[0]/2,size[1]/2,size[2]/2
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o=mesh(s,name,v,f,m,False); o.location=c
    if parent: o.parent=parent
    return o

def glow_mat(name,color):
    """Lamps: on and off by the clock and by chance, the way a jam brakes and creeps."""
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(*color,1)
    oi=n.new('ShaderNodeObjectInfo'); ns=n.new('ShaderNodeTexNoise'); ns.noise_dimensions='1D'; ns.inputs['Scale'].default_value=1.0
    t=n.new('ShaderNodeValue'); ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=37
    l.new(oi.outputs['Random'],ad.inputs[0]); l.new(t.outputs[0],ad.inputs[2]); l.new(ad.outputs[0],ns.inputs['W'])
    gt=n.new('ShaderNodeMapRange'); gt.inputs[1].default_value=.44; gt.inputs[2].default_value=.50; gt.inputs[3].default_value=.12; gt.inputs[4].default_value=1
    k=n.new('ShaderNodeValue'); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'
    l.new(ns.outputs[0],gt.inputs[0]); l.new(gt.outputs[0],mu.inputs[0]); l.new(k.outputs[0],mu.inputs[1]); l.new(mu.outputs[0],e.inputs[1]); l.new(e.outputs[0],o.inputs[0])
    return m,t,k

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.glossy_bounces=2
    st,sb=sky(s); s.view_settings.exposure=-.9
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.015; sun.energy=2.6; sun.color=(1,.97,.92); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    # ground: the road runs along +y; we drive on the left (x<0), the sea is on the left beyond the shoulder
    asph,ap,an,al=principled('asphalt',Base_Color=(.035,.035,.038,1),Roughness=.62,Coat_Weight=.22,Coat_Roughness=.12)
    nz=an.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=40; nz.inputs['Detail'].default_value=8; bm=an.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.25
    tc=an.new('ShaderNodeTexCoord'); al.new(tc.outputs['Object'],nz.inputs['Vector']); al.new(nz.outputs[0],bm.inputs['Height']); al.new(bm.outputs[0],ap.inputs['Normal'])
    cr=an.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.025,.025,.028,1); cr.color_ramp.elements[1].color=(.07,.068,.066,1); al.new(nz.outputs[0],cr.inputs[0]); al.new(cr.outputs[0],ap.inputs['Base Color'])
    mesh(s,'road',[(-7.5,-40,0),(7.5,-40,0),(7.5,4000,0),(-7.5,4000,0)],[(0,1,2,3)],asph,False)
    dust=principled('dust',Base_Color=(.20,.16,.11,1),Roughness=.95)[0]
    mesh(s,'shoulderL',[(-11,-40,-.02),(-7.5,-40,-.02),(-7.5,4000,-.02),(-11,4000,-.02)],[(0,1,2,3)],dust,False)
    mesh(s,'shoulderR',[(7.5,-40,-.02),(11,-40,-.02),(11,4000,-.02),(7.5,4000,-.02)],[(0,1,2,3)],dust,False)
    sand=principled('sand',Base_Color=(.30,.25,.18,1),Roughness=.9)[0]
    mesh(s,'beach',[(-21,-40,-.04),(-11,-40,-.04),(-11,4000,-.04),(-21,4000,-.04)],[(0,1,2,3)],sand,False)
    field,fp,fn,fl=principled('field',Roughness=.9); fz=fn.new('ShaderNodeTexNoise'); fz.inputs['Scale'].default_value=.08; fz.inputs['Detail'].default_value=6
    fc=fn.new('ShaderNodeValToRGB'); fc.color_ramp.elements[0].color=(.05,.12,.02,1); fc.color_ramp.elements[1].color=(.22,.26,.06,1); fl.new(fz.outputs[0],fc.inputs[0]); fl.new(fc.outputs[0],fp.inputs['Base Color'])
    mesh(s,'field',[(11,-40,-.04),(9000,-40,-.04),(9000,9000,-.04),(11,9000,-.04)],[(0,1,2,3)],field,False)
    water,wp,wn,wl=principled('sea',Base_Color=(.01,.05,.10,1),Roughness=.10,IOR=1.33)
    wz=wn.new('ShaderNodeTexNoise'); wz.inputs['Scale'].default_value=.9; wz.inputs['Detail'].default_value=10; wz.inputs['Roughness'].default_value=.6
    wb=wn.new('ShaderNodeBump'); wb.inputs['Strength'].default_value=.22; wt=wn.new('ShaderNodeTexCoord'); wm=wn.new('ShaderNodeMapping'); wm.inputs['Scale'].default_value=(1,3,1)
    wl.new(wt.outputs['Object'],wm.inputs[0]); wl.new(wm.outputs[0],wz.inputs['Vector']); wl.new(wz.outputs[0],wb.inputs['Height']); wl.new(wb.outputs[0],wp.inputs['Normal'])
    mesh(s,'sea',[(-60000,-60000,-.12),(-21,-60000,-.12),(-21,60000,-.12),(-60000,60000,-.12)],[(0,1,2,3)],water,False)
    paint=principled('paint',Base_Color=(.85,.85,.80,1),Roughness=.7)[0]; yel=principled('yel',Base_Color=(.85,.62,.05,1),Roughness=.7)[0]
    for x in (-.12,.12): mesh(s,'cl',[(x-.06,-40,.004),(x+.06,-40,.004),(x+.06,4000,.004),(x-.06,4000,.004)],[(0,1,2,3)],yel,False)
    V=[];F=[]
    for x in (-3.75,3.75):
        for y in range(-40,1500,9):
            k=len(V); V+=[(x-.07,y,.004),(x+.07,y,.004),(x+.07,y+4,.004),(x-.07,y+4,.004)]; F.append((k,k+1,k+2,k+3))
    for x in (-7.3,7.3): k=len(V); V+=[(x-.08,-40,.004),(x+.08,-40,.004),(x+.08,4000,.004),(x-.08,4000,.004)]; F.append((k,k+1,k+2,k+3))
    mesh(s,'dashes',V,F,paint,False)
    # electricity poles along the left shoulder
    pole=principled('pole',Base_Color=(.45,.44,.42,1),Roughness=.7)[0]; wire=principled('wire',Base_Color=(.02,.02,.02,1),Roughness=.6)[0]
    for y in range(-20,900,42):
        v,f=lathe([(.14,0),(.09,9.5)],8); o=mesh(s,'pl',v,f,pole); o.location=(10.2,y,0); box(s,'arm',(10.2,y,9.1),(1.8,.12,.12),pole)
    for x in (9.4,11):
        for k in range(22):
            y0=-20+k*42; pts=[(x,y0+42*u/10,9.05-.5*math.sin(math.pi*u/10)) for u in range(11)]
            V=[];F=[]
            for j,(a,b,c) in enumerate(pts): V+=[(a,b,c),(a,b,c+.03)]
            for j in range(10): F.append((2*j,2*j+2,2*j+3,2*j+1))
            mesh(s,'w',V,F,wire,False)
    # salted fish on bamboo racks (para-para) between the shoulder and the beach
    bam=principled('bamboo',Base_Color=(.50,.38,.18,1),Roughness=.6)[0]; mesh_=principled('weave',Base_Color=(.14,.10,.05,1),Roughness=.8)[0]
    fish=principled('fish',Base_Color=(.72,.74,.76,1),Roughness=.22,Metallic=.55,Specular_IOR_Level=.8)[0]
    R=np.random.default_rng(5); fv,ff=ico(1); FV=[];FF=[]
    for r in range(9):
        cx=-11.9-(r%3)*2.3; cy=16+r//3*7.5+R.uniform(-1,1); L=6.0; W=1.7; H=1.0
        for dx in (-W/2,W/2):
            for dy in (-L/2,0,L/2):
                v,f=lathe([(.035,0),(.035,H)],6); o=mesh(s,'leg',v,f,bam); o.location=(cx+dx,cy+dy,0)
        box(s,'rack',(cx,cy,H),(W+.1,L+.1,.03),mesh_)
        for i in range(int(L*W*52)):
            px=cx+R.uniform(-W/2+.08,W/2-.08); py=cy+R.uniform(-L/2+.1,L/2-.1); a=R.uniform(0,TAU)
            sc=np.array([.2,.06,.016])*R.uniform(.8,1.2); vv=fv*sc; ca,sa=math.cos(a),math.sin(a); vv=np.stack([vv[:,0]*ca-vv[:,1]*sa,vv[:,0]*sa+vv[:,1]*ca,vv[:,2]],1)+[px,py,H+.03]
            k=len(FV); FV+=vv.tolist(); FF+=[[k+q for q in p] for p in ff]
    mesh(s,'fish',FV,FF,fish,True)
    # wild flowers and grass on the left verge, where the camera crouches
    stem=principled('grass',Base_Color=(.05,.16,.02,1),Roughness=.6,Sheen_Weight=.3)[0]
    pet=[principled(f'pet{i}',Base_Color=(*c,1),Roughness=.5,Sheen_Weight=.4,Subsurface_Weight=.15)[0] for i,c in enumerate(((.95,.70,.02),(.55,.30,.75),(.95,.92,.86),(.95,.35,.55),(.98,.50,.05)))]
    GV=[];GF=[]
    for i in range(26000):
        x=R.uniform(-10.8,-7.4); y=R.uniform(20,110); hh=R.uniform(.08,.32)*(1.3 if x<-9.5 else 1); a=R.uniform(0,TAU); lean=R.uniform(-.12,.12)
        k=len(GV); GV+=[(x-.02*math.cos(a),y-.02*math.sin(a),0),(x+.02*math.cos(a),y+.02*math.sin(a),0),(x+lean,y+lean*.5,hh)]; GF.append((k,k+1,k+2))
    g=mesh(s,'grass',GV,GF,stem,False)
    HV=[[] for _ in pet];HF=[[] for _ in pet];SV=[];SF=[]
    for i in range(4200):
        x=R.uniform(-10.6,-7.6); y=R.uniform(22,105); hh=R.uniform(.12,.38); kind=R.choice(5,p=[.34,.2,.22,.12,.12]); r_=R.uniform(.025,.05)
        k=len(SV); SV+=[(x-.006,y,0),(x+.006,y,0),(x+.006,y,hh),(x-.006,y,hh)]; SF.append((k,k+1,k+2,k+3))
        vv=fv*[r_,r_,r_*.45]+[x,y,hh]; k=len(HV[kind]); HV[kind]+=vv.tolist(); HF[kind]+=[[k+q for q in p] for p in ff]
    mesh(s,'stems',SV,SF,stem,False)
    for kind,m_ in enumerate(pet): mesh(s,f'heads{kind}',HV[kind],HF[kind],m_,True)
    # trees and low houses beyond the field on the right, a line of palms by the beach on the left
    tree=principled('tree',Base_Color=(.04,.12,.03,1),Roughness=.8)[0]; tv,tf=ico(2)
    for i in range(70):
        x=R.uniform(30,260); y=R.uniform(-10,1200); sc=R.uniform(3,7); o=mesh(s,'t',tv*[sc,sc,sc*.8]+[0,0,0],tf,tree); o.location=(x,y,sc*.9)
    # the jam: two queues on our side, a thinner line coming the other way
    glass=principled('glass',Base_Color=(.01,.012,.015,1),Roughness=.08,Coat_Weight=1)[0]
    tyre=principled('tyre',Base_Color=(.015,.015,.015,1),Roughness=.8)[0]
    brake,bt,bk=glow_mat('brake',(1,.04,.02)); head,ht,hk=glow_mat('head',(1,.88,.65))
    sil=principled('sil',Base_Color=(.012,.012,.014,1),Roughness=.9)[0]
    cols=[(.85,.62,.05),(.08,.35,.12),(.75,.12,.05),(.9,.9,.88),(.08,.22,.55),(.55,.56,.58),(.05,.05,.05),(.85,.85,.82),(.9,.45,.05)]
    CM=[principled(f'car{i}',Base_Color=(*c,1),Roughness=.35,Coat_Weight=.7,Metallic=.2)[0] for i,c in enumerate(cols)]
    wood=principled('cargo',Base_Color=(.42,.25,.10,1),Roughness=.75)[0]
    def wheels(o,L,W,r):
        for yy in (-L*.32,L*.32):
            for xx in (-W/2,W/2):
                v,f=lathe([(.001,-.12),(r,-.12),(r,.12),(.001,.12)],10); q=mesh(s,'wh',v,f,tyre,False); q.parent=o; q.location=(xx,yy,r); q.rotation_euler=(0,math.pi/2,0)
    def vehicle(kind,x,y,toward=1):
        o=bpy.data.objects.new(kind,None); s.collection.objects.link(o); o.location=(x,y,0); o.rotation_euler=(0,0,0 if toward>0 else math.pi)
        c=CM[int(R.integers(len(CM)))]
        if kind=='truck':
            L,W=7.0,2.4; box(s,'cab',(0,L/2-1,1.45),(2.2,1.9,1.9),c,o); box(s,'ws',(0,L/2-.04,1.75),(2.0,.02,.8),glass,o)
            box(s,'load',(0,-.9,1.75),(W,L-2.3,2.5),wood if R.random()<.6 else CM[int(R.integers(len(CM)))],o); box(s,'chassis',(0,0,.55),(2.0,L,.3),tyre,o); wheels(o,L,W-.2,.5)
            rear=-L/2
        elif kind=='bus':
            L,W=11.5,2.5; box(s,'body',(0,0,1.85),(W,L,2.9),c,o); box(s,'win',(0,0,2.25),(W+.02,L-1.2,1.0),glass,o); box(s,'stripe',(0,0,1.25),(W+.03,L-.4,.25),CM[int(R.integers(len(CM)))],o); wheels(o,L,W-.1,.55)
            rear=-L/2
        elif kind=='car':
            L,W=4.3,1.75; box(s,'body',(0,0,.62),(W,L,.75),c,o); box(s,'top',(0,-.2,1.25),(W-.2,2.2,.55),glass,o); wheels(o,L*1.1,W-.1,.32)
            rear=-L/2
        else:
            L,W=1.9,.35; box(s,'bike',(0,0,.55),(W,L,.5),c,o); wheels(o,L*1.4,0,.3)
            if y>55: box(s,'rider',(0,-.15,1.25),(.45,.35,.95),sil,o); h_=mesh(s,'helm',fv*.16,ff,sil); h_.parent=o; h_.location=(0,-.1,1.85)
            rear=-L/2
        for xx in ((-W/2+.2,W/2-.2) if W>.5 else (0,)):
            box(s,'brake' if toward>0 else 'lamp',(xx,rear-.03,.95 if kind in('car','bike') else .7),(.32 if W>.5 else .12,.04,.14),brake,o)
            box(s,'head',(xx,-rear+.03,.75),(.3 if W>.5 else .1,.04,.12),head,o)
        o['L']=L; o['W']=W
        return o,L
    traffic=[]
    for x,start,gap in ((-1.75,7,1.6),(-5.3,3,1.4)):
        y=start
        while y<900:
            kind=R.choice(['truck','bus','car','car','bike'],p=[.28,.14,.24,.22,.12]); o,L=vehicle(kind,x+R.uniform(-.2,.2),y+3.5,1); traffic.append(o); y+=L+gap+R.uniform(0,2.5)+(y>200)*R.uniform(0,6)
    y=10
    while y<900:
        kind=R.choice(['truck','bus','car','bike'],p=[.3,.15,.35,.2]); o,L=vehicle(kind,R.choice([1.75,5.3]),y,-1); traffic.append(o); y+=L+R.uniform(14,40)
    for k in range(40):                                                   # motorbikes filtering between the queues, far ahead
        o,L=vehicle('bike',-3.5+R.uniform(-.3,.3),R.uniform(70,500),1); traffic.append(o)
    base=[o.location.y for o in traffic]
    if os.path.exists('clip_pantura.json'):                               # the camera slips through a gap in the queue, never through a car
        for k in json.load(open('clip_pantura.json')):
            for ch in [traffic[k],*traffic[k].children_recursive]: ch.hide_render=True
    cm=cam(s,(-3.5,-6,.85),(-3.5,20,.9),30 if WIDE else 22,8,12); c=cm.data

    def at(p):
        t=p*30
        # the sun from fierce midday to a low shaded dusk
        dk=float(sst(.44,.76,p)); el=66-62*dk
        st.sun_elevation=math.radians(el); so.rotation_euler=(math.radians(90-el),0,SUNROT)
        sun.energy=2.6*(1-.55*dk); sun.color=(1,.97-.30*dk,.92-.55*dk); sb.inputs[1].default_value=.18-.07*dk
        bt.outputs[0].default_value=t; ht.outputs[0].default_value=t*.3
        bk.outputs[0].default_value=6+26*dk; hk.outputs[0].default_value=float(sst(.55,.8,p))*18
        # the jam creeps: every car a little, by its own rhythm
        for k,o in enumerate(traffic):
            d=1 if o.rotation_euler.z==0 else -1; o.location.y=base[k]+d*(1.8*p*(1+.6*math.sin(k))+.25*math.sin(t*.4+k))
        # filtering between the queues, then off to the left shoulder: the fish and the sea, the flowers, the long road at dusk
        a=float(sst(.13,.30,p)); v=float(sst(.33,.42,p))*(1-float(sst(.56,.64,p))); up=float(sst(.56,.70,p))
        y=-6+38*float(sst(0,.40,p))**.9+10*float(sst(.40,1,p))
        x=-3.5-5.4*a; z=1.0+.75*a*(1-float(sst(.30,.40,p)))-.55*v+.7*up
        yaw=math.radians(52*a*(1-float(sst(.30,.40,p)))+14*v-10*up)
        pitch=-.03-.16*a*(1-float(sst(.30,.40,p)))-.10*v+.02*up
        cm.location=(x,y,z)
        dirv=Vector((-math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch))); cm.rotation_euler=dirv.to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=12*(1-v)+1.1*v+30*up; c.dof.aperture_fstop=8*(1-v)+2.2*v
    at.traffic=traffic
    return s,at

def clip(s,at):
    hit=set()
    for i in range(B):
        at(i/(B-1)); c=s.camera.location
        for k,o in enumerate(at.traffic):
            if abs(c.x-o.location.x)<o['W']/2+.6 and abs(c.y-o.location.y)<o['L']/2+.8 and c.z<3.6: hit.add(k)
    return sorted(hit)

def seen(s,at,ks):
    F=[]
    for i in range(B):
        at(i/(B-1)); bpy.context.view_layer.update()
        for k in ks:
            o=at.traffic[k]; L,W=o['L'],o['W']
            for dx in (-W/2,W/2):
                for dy in (-L/2,L/2):
                    for dz in (0,3.2):
                        q=world_to_camera_view(s,s.camera,o.location+Vector((dx,dy,dz)))
                        if q.z>0 and -.1<q.x<1.1 and -.1<q.y<1.1: F.append(i); break
                    else: continue
                    break
                else: continue
                break
            if F and F[-1]==i: break
    return F

def horizon(s,at):
    """Where the far road meets the sky, per picture: the heat shimmer sits on that line."""
    H=[]
    for i in range(B):
        at(i/(B-1)); bpy.context.view_layer.update(); cmo=s.camera; c=Vector(cmo.location)
        d=cmo.matrix_world.to_quaternion()@Vector((0,0,-1)); far=c+Vector((d.x,d.y,0)).normalized()*3000; far.z=0
        H.append(1-world_to_camera_view(s,cmo,far).y)
    return H

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'p_{p}{SUF}.png'))
    elif sys.argv[1]=='clip':
        s,at=build(4); ks=[k for k in clip(s,at) if k]; print('CLIP',ks); json.dump(ks,open('clip_pantura.json.new','w')); print('SEEN',seen(s,at,ks))
    elif sys.argv[1]=='horizon':
        s,at=build(4); json.dump(horizon(s,at),open(f'hz_pantura{SUF}.json','w'))
    else:
        s,at=build(int(sys.argv[2])); D='f_pantura'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
