# Chypre Oud (Dekito agreed, 26 Dec 2026): a moss forest after rain. Thick moss on the ground and up the trunks, wild
# roses wet with rain, late-afternoon light falling in shafts through the trees and catching the drops, then the light
# goes and a cool darkness comes; the cream is added in chypost.py. There is no bottle photo of Chypre Oud in
# /brand/products yet, so no bottle is shown.
from sambac import *
B=int(os.environ.get('B',200)); VOL=1

def world(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); g=n.new('ShaderNodeTexCoord')
    sep=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.45
    l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); l.new(b.outputs[0],o.inputs[0]); return b,r

def moss_nodes(n,l,tc,lift=1.):
    """Moss as small cushions: each cushion its own green, darker in the cracks between, fuzzy on top, wetter patches."""
    vc=n.new('ShaderNodeTexVoronoi'); vc.inputs['Scale'].default_value=26; vc.inputs['Randomness'].default_value=.9
    vs=n.new('ShaderNodeTexVoronoi'); vs.feature='SMOOTH_F1'; vs.inputs['Scale'].default_value=26; vs.inputs['Smoothness'].default_value=.6
    big=n.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value=1.2; big.inputs['Detail'].default_value=5
    fz=n.new('ShaderNodeTexNoise'); fz.inputs['Scale'].default_value=260; fz.inputs['Detail'].default_value=6; fz.inputs['Roughness'].default_value=.75
    wp=n.new('ShaderNodeTexNoise'); wp.inputs['Scale'].default_value=9; wp.inputs['Detail'].default_value=3
    for t in (vc,vs,big,fz): l.new(tc.outputs['Object'],t.inputs['Vector'])
    l.new(tc.outputs['Object'],wp.inputs['Vector']); l.new(wp.outputs[1],vc.inputs['Vector']); l.new(wp.outputs[1],vs.inputs['Vector'])
    sc=n.new('ShaderNodeSeparateColor'); l.new(vc.outputs['Color'],sc.inputs[0])
    mx=n.new('ShaderNodeMix'); mx.data_type='FLOAT'; mx.inputs[0].default_value=.5; l.new(sc.outputs[0],mx.inputs[2]); l.new(big.outputs[0],mx.inputs[3])
    cr=n.new('ShaderNodeValToRGB'); E=cr.color_ramp.elements; E[0].position=.25; E[1].position=.8
    E[0].color=(.012,.034,.006,1); E[1].color=(.10*lift,.24*lift,.03,1); k=E.new(.55); k.color=(.045*lift,.13*lift,.014,1)
    l.new(mx.outputs[0],cr.inputs[0])
    h=n.new('ShaderNodeMath'); h.operation='SUBTRACT'; h.inputs[0].default_value=1; l.new(vs.outputs['Distance'],h.inputs[1])     # 1 at a cushion's top
    ao=n.new('ShaderNodeMapRange'); ao.inputs[1].default_value=.3; ao.inputs[2].default_value=.85; ao.inputs[3].default_value=.25; l.new(h.outputs[0],ao.inputs[0])
    tip=n.new('ShaderNodeMapRange'); tip.inputs[1].default_value=.55; tip.inputs[2].default_value=.85; tip.inputs[3].default_value=1; tip.inputs[4].default_value=1.25; l.new(fz.outputs[0],tip.inputs[0])
    c1=n.new('ShaderNodeMix'); c1.data_type='RGBA'; c1.blend_type='MULTIPLY'; c1.inputs[0].default_value=1; l.new(cr.outputs[0],c1.inputs[6]); l.new(ao.outputs[0],c1.inputs[7])
    c2=n.new('ShaderNodeMix'); c2.data_type='RGBA'; c2.blend_type='MULTIPLY'; c2.inputs[0].default_value=1; l.new(c1.outputs[2],c2.inputs[6]); l.new(tip.outputs[0],c2.inputs[7])
    b1=n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value=.6; b1.inputs['Distance'].default_value=.02; l.new(h.outputs[0],b1.inputs['Height'])
    b2=n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.85; b2.inputs['Distance'].default_value=.003; l.new(fz.outputs[0],b2.inputs['Height']); l.new(b1.outputs[0],b2.inputs['Normal'])
    return c2.outputs[2],b2.outputs[0],h.outputs[0],fz.outputs[0]

def moss_mat(name,lift=1.):
    m,p,n,l=principled(name,Roughness=.8,Sheen_Weight=.8,Sheen_Roughness=.35,Subsurface_Weight=.06,Coat_Weight=.12,Coat_Roughness=.3)
    p.inputs['Sheen Tint'].default_value=(.7,.95,.4,1)
    tc=n.new('ShaderNodeTexCoord'); col,nrm,_,_=moss_nodes(n,l,tc,lift); l.new(col,p.inputs['Base Color']); l.new(nrm,p.inputs['Normal']); return m

def trunk_mat(name):
    """Wet dark bark above, moss climbing up from the ground in a ragged edge."""
    m,p,n,l=principled(name,Roughness=.8,Sheen_Weight=.8,Sheen_Roughness=.35)
    p.inputs['Sheen Tint'].default_value=(.7,.95,.4,1)
    tc=n.new('ShaderNodeTexCoord'); sep=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sep.inputs[0])
    ed=n.new('ShaderNodeTexNoise'); ed.inputs['Scale'].default_value=1.6; ed.inputs['Detail'].default_value=8; l.new(tc.outputs['Object'],ed.inputs['Vector'])
    hh=n.new('ShaderNodeMath'); hh.operation='MULTIPLY_ADD'; hh.inputs[1].default_value=3.0; l.new(ed.outputs[0],hh.inputs[0]); l.new(sep.outputs[2],hh.inputs[2])
    k=n.new('ShaderNodeMapRange'); k.inputs[1].default_value=5.2; k.inputs[2].default_value=4.4; l.new(hh.outputs[0],k.inputs[0])            # 1 = moss, 0 = bark
    col,nrm,h,fz=moss_nodes(n,l,tc)
    bk=n.new('ShaderNodeMix'); bk.data_type='RGBA'; bk.inputs[6].default_value=(.022,.018,.015,1); l.new(k.outputs[0],bk.inputs[0]); l.new(col,bk.inputs[7]); l.new(bk.outputs[2],p.inputs['Base Color'])
    co=n.new('ShaderNodeMapRange'); co.inputs[3].default_value=.6; co.inputs[4].default_value=0; l.new(k.outputs[0],co.inputs[0]); l.new(co.outputs[0],p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value=.12
    sh=n.new('ShaderNodeMapRange'); sh.inputs[3].default_value=0; sh.inputs[4].default_value=.8; l.new(k.outputs[0],sh.inputs[0]); l.new(sh.outputs[0],p.inputs['Sheen Weight'])
    gr=n.new('ShaderNodeTexWave'); gr.wave_type='BANDS'; gr.bands_direction='Z'; gr.inputs['Scale'].default_value=3; gr.inputs['Distortion'].default_value=12; l.new(tc.outputs['Object'],gr.inputs['Vector'])
    bb=n.new('ShaderNodeBump'); bb.inputs['Strength'].default_value=.5; bb.inputs['Distance'].default_value=.03; l.new(gr.outputs[1],bb.inputs['Height'])
    nm=n.new('ShaderNodeMix'); nm.data_type='VECTOR'; l.new(k.outputs[0],nm.inputs[0]); l.new(bb.outputs[0],nm.inputs[4]); l.new(nrm,nm.inputs[5]); l.new(nm.outputs[1],p.inputs['Normal'])
    return m

def shaft_mat(name):
    """A shaft of late sun through the trees: soft at both edges and both ends, a little uneven."""
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); ad=n.new('ShaderNodeAddShader')
    g=n.new('ShaderNodeTexCoord'); sep=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['UV'],sep.inputs[0])
    a=n.new('ShaderNodeMath'); a.operation='PINGPONG'; a.inputs[1].default_value=.5; l.new(sep.outputs[0],a.inputs[0])
    a2=n.new('ShaderNodeMath'); a2.operation='POWER'; a2.inputs[1].default_value=1.6; l.new(a.outputs[0],a2.inputs[0])
    b=n.new('ShaderNodeMath'); b.operation='PINGPONG'; b.inputs[1].default_value=.5; l.new(sep.outputs[1],b.inputs[0])
    b2=n.new('ShaderNodeMapRange'); b2.inputs[2].default_value=.22; l.new(b.outputs[0],b2.inputs[0])
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=2.5; ns.inputs['Detail'].default_value=3; l.new(g.outputs['UV'],ns.inputs['Vector'])
    m1=n.new('ShaderNodeMath'); m1.operation='MULTIPLY'; m2=n.new('ShaderNodeMath'); m2.operation='MULTIPLY'; m3=n.new('ShaderNodeMath'); m3.operation='MULTIPLY'; k=n.new('ShaderNodeValue')
    l.new(a2.outputs[0],m1.inputs[0]); l.new(b2.outputs[0],m1.inputs[1]); l.new(m1.outputs[0],m2.inputs[0]); l.new(ns.outputs[0],m2.inputs[1]); l.new(m2.outputs[0],m3.inputs[0]); l.new(k.outputs[0],m3.inputs[1])
    e.inputs[0].default_value=(1,.78,.48,1); l.new(m3.outputs[0],e.inputs[1]); l.new(e.outputs[0],ad.inputs[0]); l.new(t.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],o.inputs[0])
    return m,k

def haze_mat(name,c):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.4; ns.inputs['Detail'].default_value=4
    sep=n.new('ShaderNodeSeparateXYZ'); band=n.new('ShaderNodeMath'); band.operation='PINGPONG'; band.inputs[1].default_value=.5; sx=n.new('ShaderNodeMath'); sx.operation='PINGPONG'; sx.inputs[1].default_value=.5
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.8; r.inputs[4].default_value=.5
    m1=n.new('ShaderNodeMath'); m1.operation='MULTIPLY'; m2=n.new('ShaderNodeMath'); m2.operation='MULTIPLY'
    l.new(g.outputs['UV'],mp.inputs[0]); l.new(mp.outputs[0],ns.inputs['Vector']); l.new(ns.outputs[0],r.inputs[0]); l.new(g.outputs['UV'],sep.inputs[0]); l.new(sep.outputs[1],band.inputs[0]); l.new(sep.outputs[0],sx.inputs[0])
    l.new(r.outputs[0],m1.inputs[0]); l.new(band.outputs[0],m1.inputs[1]); l.new(m1.outputs[0],m2.inputs[0]); l.new(sx.outputs[0],m2.inputs[1])
    l.new(m2.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0]); e.inputs[0].default_value=(*c,1); return m,mp,e

def card_mesh(s,name,c,w,h,m,rot=(math.pi/2,0,0)):
    o=mesh(s,name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m,False); o.data.uv_layers.new(); o.location=c; o.rotation_euler=rot; o.visible_shadow=False
    o.visible_diffuse=False; o.visible_glossy=False; return o

def uvmesh(s,name,V,F,UV,m):
    o=mesh(s,name,V,F,m,False); uv=o.data.uv_layers.new()
    for poly in o.data.polygons:
        for li in poly.loop_indices: uv.data[li].uv=UV[o.data.loops[li].vertex_index]
    return o

def leaf(length,width,n=7,curl=.25):
    V=[];F=[]
    for j in range(n):
        u=j/(n-1); w=width*math.sin(math.pi*min(1,u*1.05))**.8; z=-curl*u*u*length; y=length*u
        V+=[(-w,y,z+abs(w)*.15),(0,y,z),(w,y,z+abs(w)*.15)]
    for j in range(n-1):
        a=j*3; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return V,F

def rot_to(v,nrm):
    """Turn points so their local +Z faces nrm."""
    z=Vector(nrm).normalized(); q=Vector((0,0,1)).rotation_difference(z); M=np.array(q.to_matrix()); return v@M.T

def wild_rose(R,size):
    """Five broad petals with a notch at each tip, gently cupped, around a yellow heart."""
    PV=[];PF=[]; nu,nv=6,5
    for k in range(5):
        a=TAU*k/5+R.normal(0,.08); b=len(PV)
        for i in range(nu):
            u=i/(nu-1)
            for j in range(nv):
                v=j/(nv-1)*2-1; w=.62*math.sin(math.pi*min(1,.15+u*.9))**.55
                r=size*(.12+.88*u)*(1-.16*(1-abs(v))**3*u**5); th=a+v*w*(.5+.5*u)
                PV.append((r*math.cos(th),r*math.sin(th),size*(.55*u*u-.12*abs(v)*u+R.normal(0,.01))))
        for i in range(nu-1):
            for j in range(nv-1): q=b+i*nv+j; PF.append((q,q+nv,q+nv+1,q+1))
    return PV,PF

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=24; s.cycles.volume_bounces=1; s.view_settings.exposure=.1
    bg,sky=world(s)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.03; so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    L=Vector((-.30,-.75,-.58)).normalized(); so.rotation_euler=L.to_track_quat('-Z','Y').to_euler()
    R=np.random.default_rng(11)
    mo=bpy.data.lights.new('moon','SUN'); mo.angle=.3; mo.color=(.55,.7,1); moon=mo; mob=bpy.data.objects.new('moon',mo); s.collection.objects.link(mob); mob.rotation_euler=Vector((.4,.5,-.75)).to_track_quat('-Z','Y').to_euler()
    moss=moss_mat('moss'); moss2=moss_mat('moss2',1.35); tm=trunk_mat('trunk')
    # the forest floor: soft mounds of moss
    nu,nv=150,160; V=[];F=[]
    for j in range(nv):
        for i in range(nu):
            x=(i/(nu-1)-.5)*160; y=-8+j/(nv-1)*160
            z=(.25*math.sin(x*.9+y*.4)+.18*math.sin(x*.37-y*.8)+.35*math.sin(x*.12+y*.21))*(.35+.65*min(1,abs(x)/4))+R.normal(0,.02)
            V.append((x,y,z-.15))
    for j in range(nv-1):
        for i in range(nu-1): a=j*nu+i; F.append((a,a+1,a+nu+1,a+nu))
    mesh(s,'floor',V,F,moss,True)
    for k in range(70):                                                              # mossy stones and mounds
        v,f=ico(2); sc=R.uniform(.25,1.0); o=mesh(s,'mound',v*[sc*1.5,sc*1.2,sc*.55]+R.normal(0,.05,v.shape)*sc,f,moss2 if k%3 else moss)
        x=R.uniform(-20,20); y=R.uniform(-2,45)
        if (abs(x)<1.6 and y<20) or (-1.5<x<5 and 7<y<17) or (-4<x<1 and 15<y<21): continue
        o.location=(x,y,-.1)
    # trunks: wet bark, moss up from the ground; flared feet
    TR=[(-2.35,19.4,.82)]
    while len(TR)<70:
        x=R.uniform(-28,28); y=R.uniform(-1,70)
        if abs(x)<2.6 and y<24: continue
        if 1.4<x<4.2 and 11<y<17: continue
        if any((x-a)**2+(y-b)**2<(2.0)**2 for a,b,_ in TR): continue
        TR.append((x,y,R.uniform(.3,.75)))
    for k in range(90): TR.append((R.uniform(-60,60),R.uniform(70,150),R.uniform(.5,1.1)))
    for x,y,r in TR:
        hh=R.uniform(24,34); prof=[(r*2.0,-.4),(r*1.55,.1),(r*1.2,.6),(r*1.05,1.4),(r,3),(r*.9,hh*.5),(r*.6,hh)]
        v,f=lathe(prof,22); v=np.array(v); v[:,0]*=1+R.normal(0,.04,len(v)); v[:,1]*=1+R.normal(0,.04,len(v))
        o=mesh(s,'trunk',v,f,tm); o.location=(x,y,-.1); o.rotation_euler=(R.uniform(-.04,.04),R.uniform(-.04,.04),R.uniform(0,TAU))
    stalk=principled('stalk',Base_Color=(.35,.12,.03,1),Roughness=.5,Subsurface_Weight=.3)[0]; caps=principled('capsule',Base_Color=(.45,.30,.06,1),Roughness=.3,Coat_Weight=.6)[0]
    SV=[];SF=[];CV=[];CF=[]; cv_,cf_=ico(1); x0,y0,r0=TR[0]
    for k in range(2600):
        a=-math.radians(48)+R.normal(0,.55); z=R.uniform(.25,1.9); lz=z+.1
        rz=np.interp(lz,[-.4,.1,.6,1.4,3],[r0*2,r0*1.55,r0*1.2,r0*1.05,r0])+.015
        nrm=np.array([math.cos(a),math.sin(a),0]); b0=np.array([x0,y0,0])+nrm*rz+[0,0,z]; ht=R.uniform(.018,.04); d=nrm*.45+np.array([R.normal(0,.15),R.normal(0,.15),.9]); d/=np.linalg.norm(d)
        tip=b0+d*ht; side=np.cross(d,[0,0,1]); side=side/(np.linalg.norm(side)+1e-6)*.0008; bb=len(SV); SV+=[b0-side,b0+side,tip+side,tip-side]; SF.append((bb,bb+1,bb+2,bb+3))
        bb=len(CV); CV+=(cv_*[.0022,.0022,.0045]+tip).tolist(); CF+=[[bb+q for q in p] for p in cf_]
    mesh(s,'stalks',SV,SF,stalk,False); mesh(s,'capsules',CV,CF,caps,True)
    # a fallen log on the left, thick with moss
    v,f=lathe([(.0,-3.6),(.42,-3.5),(.46,-2),(.44,0),(.40,2.5),(.36,3.4),(0,3.5)],20); o=mesh(s,'log',v,f,moss2); o.location=(-3.1,9.2,.15); o.rotation_euler=(math.pi/2,0,.18)
    # canopy high up, with gaps for the sun
    canopy,cp_,cn_,cl_=principled('canopy',Base_Color=(.04,.10,.022,1),Roughness=.7,Subsurface_Weight=.25)
    cz=cn_.new('ShaderNodeTexNoise'); cz.inputs['Scale'].default_value=5; cz.inputs['Detail'].default_value=8; ctc=cn_.new('ShaderNodeTexCoord'); cl_.new(ctc.outputs['Object'],cz.inputs['Vector'])
    cb=cn_.new('ShaderNodeBump'); cb.inputs['Strength'].default_value=1; cl_.new(cz.outputs[0],cb.inputs['Height']); cl_.new(cb.outputs[0],cp_.inputs['Normal'])
    tv,tf=ico(3)
    for x,y,r in TR[:70]:
        for q in range(3):
            sc=R.uniform(1.8,3.6); c=mesh(s,'crown',tv*[sc,sc,sc*.6]+R.normal(0,.18,tv.shape)*sc,tf,canopy); c.location=(x+R.uniform(-4,4),y+R.uniform(-4,4),R.uniform(19,29))
    # ferns and small leaves on the floor
    green=[principled(f'lf{i}',Base_Color=(*c,1),Roughness=.35,Coat_Weight=.5,Coat_Roughness=.08,Subsurface_Weight=.2)[0] for i,c in enumerate(((.03,.14,.02),(.05,.19,.03),(.02,.10,.02)))]
    LV=[[] for _ in green]; LF=[[] for _ in green]
    def scatter(k,x,y,z,ln,w,tilt=None):
        v,f=leaf(ln,w,6,.3); v=np.array(v); a=R.uniform(0,TAU); t=R.uniform(.3,1.2) if tilt is None else tilt
        v=v@np.array([[1,0,0],[0,math.cos(t),math.sin(t)],[0,-math.sin(t),math.cos(t)]]); ca,sa=math.cos(a),math.sin(a)
        v=np.stack([v[:,0]*ca-v[:,1]*sa,v[:,0]*sa+v[:,1]*ca,v[:,2]],1)+[x,y,z]
        g=k%3; b=len(LV[g]); LV[g]+=v.tolist(); LF[g]+=[[b+q for q in p] for p in f]
    for k in range(900):
        x=R.uniform(-18,18); y=R.uniform(-2,40)
        if abs(x)<1.4 and y<18: continue
        ln=R.uniform(.3,.9); scatter(k,x,y,R.uniform(0,.2),ln,ln*.16)
    # wild roses: two bushes, the near one on the right
    petal,pp,pn,pl=principled('petal',Base_Color=(.96,.66,.74,1),Roughness=.38,Subsurface_Weight=.45,Subsurface_Radius=(.9,.3,.3),Sheen_Weight=.3)
    heart=principled('heart',Base_Color=(.95,.72,.12,1),Roughness=.5,Subsurface_Weight=.3)[0]
    dew=principled('dew',Base_Color=(1,1,1,1),Roughness=0,Transmission_Weight=1,IOR=1.33)[0]
    leafr=principled('rleaf',Base_Color=(.03,.11,.025,1),Roughness=.3,Coat_Weight=.7,Coat_Roughness=.04)[0]
    FV=[];FF=[];HV=[];HF=[];DV=[];DF=[];RV=[];RF=[]
    sv,sf=ico(1); dv_,df_=ico(1)
    def add(VV,FF_,v,f): b=len(VV); VV+=np.asarray(v).tolist(); FF_+=[[b+q for q in p] for p in f]
    for (bx,by,bz,brx,bry,brz,nf) in ((2.75,14.2,.35,.9,.8,.75,60),(-2.4,27,.3,1.2,1,.8,30),(4.5,22,.3,1,1,.7,22)):
        for k in range(2200 if bx>0 and by<16 else 900):                              # leaves: small, glossy, wet
            u=R.normal(size=3); u/=np.linalg.norm(u); u[2]=abs(u[2])*.9+.1
            rr_=R.uniform(.35,1)**.5; x,y,z=bx+u[0]*brx*rr_,by+u[1]*bry*rr_,bz+u[2]*brz*rr_
            v,f=leaf(R.uniform(.05,.08),.022,5,.15); v=rot_to(np.array(v),u+R.normal(0,.4,3))+[x,y,z]; add(RV,RF,v,f)
        for k in range(nf):                                                          # the flowers face outward and up
            u=R.normal(size=3); u/=np.linalg.norm(u); u[2]=abs(u[2])+.25; u/=np.linalg.norm(u)
            if bx>0 and by<16: u[0]-=.6; u[1]-=.5; u/=np.linalg.norm(u)              # the near bush turns its roses towards the path
            c=np.array([bx+u[0]*brx*1.02,by+u[1]*bry*1.02,bz+u[2]*brz*1.02]); sz=R.uniform(.04,.055); nrm=u+R.normal(0,.25,3)
            v,f=wild_rose(R,sz); add(FV,FF,rot_to(np.array(v),nrm)+c,f)
            add(HV,HF,rot_to(sv*[sz*.28,sz*.28,sz*.12],nrm)+c+np.array(nrm)/np.linalg.norm(nrm)*sz*.08,sf)
            for q in range(int(R.integers(1,4))):                                    # rain drops on the petals
                a=R.uniform(0,TAU); rr=R.uniform(.4,.85)*sz; d=rot_to(np.array([[rr*math.cos(a),rr*math.sin(a),sz*.55*(rr/sz)**2+.002]]),nrm)[0]
                add(DV,DF,dv_*R.uniform(.0025,.005)+c+d,df_)
    patch=area(s,(4.6,17.5,3.2),(2.6,14.0,.5),1.6,0,(1,.78,.5)); PL=patch.data
    for nm,VV,FF_,m in (('petals',FV,FF,petal),('hearts',HV,HF,heart),('dew',DV,DF,dew),('rleaves',RV,RF,leafr)): mesh(s,nm,VV,FF_,m,True)
    for g,m_ in enumerate(green): mesh(s,f'ferns{g}',LV[g],LF[g],m_,True)
    # shafts of the low sun through the trees, and a warm haze between the trunks
    SH=[]; side=Vector((1,0,0)).cross(L).normalized() if False else L.cross(Vector((0,1,0))).normalized()
    for k in range(14):
        base=Vector((R.uniform(-9,9),R.uniform(6,34),-.2)); ln=34; wd=R.uniform(.5,1.8)
        top=base-L*ln; sd=side*wd/2
        m_,kv=shaft_mat(f'shaft{k}'); o=uvmesh(s,'shaft',[tuple(base-sd),tuple(base+sd),tuple(top+sd),tuple(top-sd)],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)],m_)
        o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False; SH.append((kv,R.uniform(.5,1.2)))
    vm,vn,vl=mat('air'); vn.clear(); vo=vn.new('ShaderNodeOutputMaterial'); vs_=vn.new('ShaderNodeVolumeScatter'); vs_.inputs['Density'].default_value=.026; vs_.inputs['Anisotropy'].default_value=.65
    vs_.inputs['Color'].default_value=(1,.9,.75,1); vl.new(vs_.outputs[0],vo.inputs['Volume']); air=vs_
    v,f=ico(1); box=mesh(s,'air',[(-90,-12,-1),(90,-12,-1),(90,160,-1),(-90,160,-1),(-90,-12,40),(90,-12,40),(90,160,40),(-90,160,40)],[(3,2,1,0),(5,6,7,4),(1,5,4,0),(2,6,5,1),(3,7,6,2),(0,4,7,3)],vm,False)
    HZ=[]
    for k,(y,z,wd,hh,st) in enumerate(()):
        m_,mp_,e_=haze_mat(f'haze{k}',(1,.85,.62)); card_mesh(s,'haze',(0,y,z),wd,hh,m_); HZ.append((mp_,e_,st))
    # rain still falling from the leaves: drops that glint where the sun catches them
    rain=principled('rain',Base_Color=(1,1,1,1),Roughness=0,Transmission_Weight=.8,IOR=1.33,Emission_Color=(1,.85,.6,1),Emission_Strength=.6)[0]
    DR=[]
    for k in range(140):
        d=mesh(s,'drop',dv_*[.006,.006,.02],df_,rain); d.visible_shadow=False
        DR.append((d,R.uniform(-3,3.5),R.uniform(1,16),R.uniform(0,1),R.uniform(1.6,3)))
    cm=cam(s,(0,-4,.55),(0,30,2.5),34 if WIDE else 26,2.8,6); c=cm.data
    # the walk: in over the moss, up into the light, to the roses, to the moss on the big trunk, back and up into the dark
    WP=[(0,(0,-4,.55),(0,30,2.2)),(.14,(0,-.5,.7),(.3,30,3.5)),(.28,(.2,5,1.1),(0,30,8)),(.40,(1.25,12.2,.95),(2.3,13.55,.8)),
        (.50,(1.72,12.85,.88),(2.35,13.6,.74)),(.60,(-1.25,18.15,.72),(-.97,26.15,1.68),.8),(.68,(-1.38,18.3,.74),(-1.25,26.3,1.9),.6),(.84,(0,15.2,2.0),(0,40,9)),(1,(0,14.4,2.6),(0,40,13))]
    from scipy.interpolate import PchipInterpolator as PI
    T=[w[0] for w in WP]; P=np.array([w[1] for w in WP]); D=np.array([w[2] for w in WP])-P; DL=np.linalg.norm(D,axis=1)
    fP=PI(T,P); fD=PI(T,D/DL[:,None]); fL=PI(T,np.log(DL)); fF=PI(T,np.log([w[3] if len(w)>3 else d for w,d in zip(WP,DL)]))
    def path(p): lo=fP(p); d=fD(p); d/=np.linalg.norm(d); return lo,lo+d*float(np.exp(fL(p))),float(np.exp(fF(p)))

    def at(p):
        lo,ai,fd=path(p); cm.location=tuple(lo); cm.rotation_euler=(Vector(ai)-Vector(lo)).to_track_quat('-Z','Y').to_euler()
        close=float(sst(.32,.42,p)-sst(.70,.80,p)); c.dof.focus_distance=fd; c.dof.aperture_fstop=3.2-1.5*close
        # the light: late gold, then gone; the sky from warm haze to a cool blue dark
        dark=float(sst(.60,.86,p)); sun.energy=7*(1-dark)**3; sun.color=(1,.80-.06*dark,.55-.05*dark)
        warm=np.array([.85,.72,.52]); cool=np.array([.05,.09,.13])
        sky.color_ramp.elements[0].color=(*(warm*.35*(1-dark)+cool*.5*dark),1); sky.color_ramp.elements[1].color=(*(warm*(1-dark)+cool*dark),1); bg.inputs[1].default_value=.5*(1-dark)+.4*dark; moon.energy=.5*dark; air.inputs['Color'].default_value=(*(np.array([1,.9,.75])*(1-dark)+np.array([.55,.7,.9])*dark),1); PL.energy=260*float(sst(.28,.40,p))*(1-dark)**3
        for kv,st in SH: kv.outputs[0].default_value=1.5*st*float(sst(.02,.16,p))*(1-float(sst(.46,.74,p)))
        for k,(mp_,e_,st) in enumerate(HZ):
            mp_.inputs['Location'].default_value=(p*(.3+.1*k),0,0); e_.inputs[0].default_value=(*(np.array([1,.85,.62])*(1-dark)+np.array([.25,.34,.42])*dark),1); e_.inputs[1].default_value=st*(1-.7*dark)
        for d,x,y,ph,sp in DR:
            q=(ph+p*sp*3)%1; d.location=(x+.3*math.sin(ph*40),y,7-8*q); g=1-float(sst(.5,.8,p))*.7; d.scale=(g,g,g)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'c_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_chypre'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
