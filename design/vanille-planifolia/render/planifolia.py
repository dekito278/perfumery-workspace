# Vanille Planifolia (Dekito agreed, 26 Dec 2026): a green-yellow vanilla flower on its vine; the pod lengthens and
# blackens; a split pod sinks slowly into golden whisky in a glass, bubbles and vanilla seeds swirling; the liquid turns
# creamy. The cream and the bottle (cut from his photo) are added in planpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
F0=np.array([0,0,.44]); GH=.12; GR=.040; LZ=.085; PODL=.104

def tube(path,rad,nv=10):
    path=np.asarray(path,float); V=[];F=[]
    for i,c in enumerate(path):
        d=path[min(i+1,len(path)-1)]-path[max(i-1,0)]; d/=np.linalg.norm(d); a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a)
        r=rad(i/(len(path)-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    F=[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(len(path)-1) for j in range(nv)]; return V,F

def leaf(c,d,up,L,W,nu=10,nv=5):
    d=np.asarray(d,float); d/=np.linalg.norm(d); up=np.asarray(up,float); s_=np.cross(d,up); s_/=np.linalg.norm(s_); n=np.cross(s_,d); V=[]
    for i in range(nu):
        u=i/(nu-1); w=W*math.sin(math.pi*u)**.8*(1-.3*u)
        for j in range(nv):
            v=(j/(nv-1))*2-1; V.append(np.asarray(c)+d*L*u+s_*w*v+n*(.010*L*(1-v*v)-.10*L*u*u))
    return V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]

def fixn(o):
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-6); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); o.data.update(); return o

def shadowclear(m,tint=(1,1,1,1)):
    n=m.node_tree.nodes; l=m.node_tree.links; o=n['Material Output']; src=o.inputs['Surface'].links[0].from_socket
    lp=n.new('ShaderNodeLightPath'); tr=n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=tint; mx=n.new('ShaderNodeMixShader')
    l.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); l.new(src,mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs['Surface']); return m

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=1; s.cycles.volume_step_rate=1; s.cycles.volume_max_steps=128; s.view_settings.exposure=-.3; s.cycles.transmission_bounces=16; s.cycles.max_bounces=16
    R=np.random.default_rng(21)
    # the backdrop: a blurred garden at first, a warm room later
    bm,bn,bl=mat('bd'); bn.clear(); bo=bn.new('ShaderNodeOutputMaterial'); be=bn.new('ShaderNodeEmission'); bl.new(be.outputs[0],bo.inputs[0])
    btc=bn.new('ShaderNodeTexCoord'); bz=bn.new('ShaderNodeTexNoise'); bz.inputs['Scale'].default_value=5; bz.inputs['Detail'].default_value=2; bl.new(btc.outputs['Object'],bz.inputs['Vector'])
    bmr=bn.new('ShaderNodeMapRange'); bmr.inputs[1].default_value=.38; bmr.inputs[2].default_value=.72; bl.new(bz.outputs[0],bmr.inputs[0])
    bmx=bn.new('ShaderNodeMix'); bmx.data_type='RGBA'; bl.new(bmr.outputs[0],bmx.inputs[0]); bl.new(bmx.outputs[2],be.inputs[0])
    A_=bmx.inputs[6]; B_=bmx.inputs[7]; be.inputs[1].default_value=1
    mesh(s,'bd',[(-2,.7,-1),(2,.7,-1),(2,.7,2),(-2,.7,2)],[(0,1,2,3)],bm,False)
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.04,1)
    # the table
    tm,tp,tn,tl=principled('table',Roughness=.35,Coat_Weight=.4)
    ttc=tn.new('ShaderNodeTexCoord'); tmp=tn.new('ShaderNodeMapping'); tmp.inputs['Scale'].default_value=(3,90,1); tl.new(ttc.outputs['Object'],tmp.inputs[0])
    tw=tn.new('ShaderNodeTexNoise'); tw.inputs['Scale'].default_value=4; tw.inputs['Detail'].default_value=8; tw.inputs['Distortion'].default_value=.4; tl.new(tmp.outputs[0],tw.inputs['Vector'])
    tcr=tn.new('ShaderNodeValToRGB'); tcr.color_ramp.elements[0].color=(.045,.022,.010,1); tcr.color_ramp.elements[1].color=(.13,.065,.03,1); tl.new(tw.outputs['Fac'],tcr.inputs[0]); tl.new(tcr.outputs[0],tp.inputs['Base Color'])
    mesh(s,'table',[(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[(0,1,2,3)],tm,False)
    # the vine, its thick glossy leaves and a few aerial roots
    green=principled('vine',Base_Color=(.06,.15,.025,1),Roughness=.40,Coat_Weight=.3,Subsurface_Weight=.2,Subsurface_Scale=.01)[0]
    lg=principled('leaf',Base_Color=(.04,.13,.02,1),Roughness=.25,Coat_Weight=.6,Coat_Roughness=.1,Subsurface_Weight=.2,Subsurface_Scale=.005)[0]
    vp=PI([0,.3,.5,.7,1],np.array([(-.30,.06,.53),(-.09,.025,.455),(.0,.012,.447),(.10,.035,.47),(.30,.08,.53)]))(np.linspace(0,1,80))
    v_,f_=tube(vp,.0048,12); mesh(s,'vine',v_,f_,green,True)
    for u,dd,L in [(.18,(-.3,-.6,-.35),.10),(.35,(-.5,-.3,.6),.085),(.62,(.4,-.5,.5),.09),(.80,(.6,-.4,-.35),.10),(.10,(-.2,.5,.5),.09)]:
        c=vp[int(u*79)]; v_,f_=leaf(c,dd,(0,0,1),L,L*.36); o=mesh(s,'leaf',v_,f_,lg,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0015
    rootm=principled('root',Base_Color=(.12,.08,.04,1),Roughness=.7)[0]
    for u in (.22,.80):
        c=vp[int(u*79)]; pts=[c+np.array([.004*math.sin(k*.7),.003*k*.1,-.012*k]) for k in range(9)]; v_,f_=tube(pts[:6],.0008,6); mesh(s,'root',v_,f_,rootm,True)
    # the flower: three sepals, two petals and the trumpet lip, pale green-yellow, facing the camera
    pm,pp,pn,pl=principled('petal',Base_Color=(.45,.58,.16,1),Roughness=.45,Subsurface_Weight=.5,Subsurface_Scale=.004)
    ax=np.array([0,-1,.35]); ax/=np.linalg.norm(ax); e1=np.array([1.,0,0]); e2=np.cross(ax,e1); petals=[]
    for k,(ang,L,W) in enumerate([(90,.026,.006),(210,.025,.006),(330,.025,.006),(150,.022,.0075),(30,.022,.0075)]):
        a=math.radians(ang); rd=math.cos(a)*e1+math.sin(a)*e2; d=rd*.85+ax*.5
        v_,f_=leaf(F0+ax*.004,d,ax,L,W,8,4); o=mesh(s,'pet',v_,f_,pm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0008; petals.append((o,np.array(v_)))
    lipm=principled('lip',Base_Color=(.75,.62,.15,1),Roughness=.4,Subsurface_Weight=.5,Subsurface_Scale=.003)[0]
    prof=[(.002,0),(.0028,.005),(.0042,.009),(.0063,.013),(.0072,.0145)]; lv,lf=lathe(prof,24); lv=np.asarray(lv)
    R3=np.array([e1,e2,ax]).T; lv=(R3@lv.T).T+F0+ax*.002; lip=mesh(s,'lip',lv,lf,lipm,True); m=lip.modifiers.new('t','SOLIDIFY'); m.thickness=.0006
    petals.append((lip,lv))
    # the pod: grows from the flower, green to brown to black and glistening, split along its front
    qm,qp,qn,ql=principled('pod',Roughness=.4,Coat_Roughness=.08)
    age=qn.new('ShaderNodeValue'); qr=qn.new('ShaderNodeValToRGB'); E=qr.color_ramp.elements; E[0].color=(.08,.19,.03,1); E[1].color=(.025,.012,.006,1); k_=E.new(.5); k_.color=(.16,.10,.03,1); ql.new(age.outputs[0],qr.inputs[0])
    qa=qn.new('ShaderNodeAttribute'); qa.attribute_name='a'; slit=qn.new('ShaderNodeMapRange'); slit.inputs[1].default_value=.02; slit.inputs[2].default_value=.0; ql.new(qa.outputs['Fac'],slit.inputs[0])
    sl2=qn.new('ShaderNodeMath'); sl2.operation='MULTIPLY'; ql.new(slit.outputs[0],sl2.inputs[0]); SPL=qn.new('ShaderNodeValue'); ql.new(SPL.outputs[0],sl2.inputs[1])
    seedc=qn.new('ShaderNodeTexNoise'); seedc.inputs['Scale'].default_value=2500; mxs=qn.new('ShaderNodeMix'); mxs.data_type='RGBA'; ql.new(sl2.outputs[0],mxs.inputs[0]); ql.new(qr.outputs[0],mxs.inputs[6]); mxs.inputs[7].default_value=(.008,.005,.003,1); ql.new(mxs.outputs[2],qp.inputs['Base Color'])
    COAT=qp.inputs['Coat Weight']; qb=qn.new('ShaderNodeBump'); qb.inputs[0].default_value=.5; qb.inputs[1].default_value=.0004; qz=qn.new('ShaderNodeTexNoise'); qz.inputs['Scale'].default_value=60; ql.new(qz.outputs[0],qb.inputs['Height']); ql.new(qb.outputs[0],qp.inputs['Normal'])
    PV=[];PA=[]; nu,nv=40,16
    for i in range(nu):
        t=i/(nu-1); r=.0040*math.sin(math.pi*min(1,t*1.02))**.3+.0006
        for j in range(nv): a=TAU*j/nv; PV.append((r*math.sin(a)*1.15,-r*math.cos(a),-t)); PA.append(min(j,nv-j)/nv)
    PF=[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(nu-1) for j in range(nv)]
    pod=mesh(s,'pod',PV,PF,qm,True); pod.data.attributes.new('a','FLOAT','POINT').data.foreach_set('value',np.asarray(PA,np.float32))
    # the glass and the whisky in it
    gm,gn,gl_=mat('glass'); gn.clear(); go=gn.new('ShaderNodeOutputMaterial'); gt=gn.new('ShaderNodeBsdfTransparent'); gg=gn.new('ShaderNodeBsdfGlossy'); gg.inputs['Roughness'].default_value=.02
    gf_=gn.new('ShaderNodeLayerWeight'); gf_.inputs['Blend'].default_value=.12; gmx=gn.new('ShaderNodeMixShader'); gl_.new(gf_.outputs['Fresnel'],gmx.inputs[0]); gl_.new(gt.outputs[0],gmx.inputs[1]); gl_.new(gg.outputs[0],gmx.inputs[2]); gl_.new(gmx.outputs[0],go.inputs['Surface'])
    gm=shadowclear(gm)
    gv,gf=lathe([(0,0),(GR,0),(GR+.0005,.002),(GR+.0005,GH),(GR-.0010,GH),(GR-.0012,GH-.001),(GR-.0012,.004),(0,.004)],64); fixn(mesh(s,'glass',gv,gf,gm,True))
    wm,wn,wl=mat('whisky'); wo=wn['Material Output']; wp=wn['Principled BSDF']; wp.inputs['Transmission Weight'].default_value=1; wp.inputs['IOR'].default_value=1.0; wp.inputs['Roughness'].default_value=0
    va=wn.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=(1,.50,.12,1); va.inputs['Density'].default_value=26
    wp.inputs['Base Color'].default_value=(1,.62,.25,1); wp.inputs['Subsurface Radius'].default_value=(1,.8,.6); wp.inputs['Subsurface Scale'].default_value=.01
    vs=wn.new('ShaderNodeVolumeScatter'); vs.inputs['Color'].default_value=(1,.88,.68,1); vs.inputs['Anisotropy'].default_value=.2; vs.inputs['Density'].default_value=0
    vad=wn.new('ShaderNodeAddShader'); wl.new(va.outputs[0],vad.inputs[0]); wl.new(vs.outputs[0],vad.inputs[1]); wl.new(vad.outputs[0],wo.inputs['Volume'])
    WTR=shadowclear(wm,(1,.75,.45,1)).node_tree.nodes['Transparent BSDF']
    wv,wf=lathe([(0,.0045),(GR-.0014,.0045),(GR-.0014,LZ+.0012),(GR-.003,LZ),(0,LZ)],64); fixn(mesh(s,'whisky',wv,wf,wm,True))
    # bubbles and seeds
    bub=shadowclear(principled('bub',Base_Color=(1,1,1,1),Roughness=0,Transmission_Weight=1,IOR=.75)[0]); cv,cf=ico(2)
    NB=70; bubs=[]
    for k in range(NB): o=mesh(s,'b',cv*R.uniform(.0006,.0018),cf,bub,True); bubs.append((o,R.uniform(.44,.78),R.uniform(0,1),R.uniform(.6,1.4),R.uniform(-1,1)))
    sm=principled('seed',Base_Color=(.01,.006,.004,1),Roughness=.5)[0]; NS=900; sv,sf=ico(1)
    SD=dict(u=R.uniform(.05,.95,NS),th=R.uniform(0,TAU,NS),r=R.uniform(.004,.033,NS),z=R.uniform(.010,.080,NS),w=R.uniform(.5,1.5,NS),ps=R.uniform(.45,.62,NS),sz=R.uniform(.00025,.0006,NS))
    seeds=mesh(s,'seeds',np.zeros((NS*len(sv),3)),[tuple(i*len(sv)+q for q in f) for i in range(NS) for f in sf],sm,True)
    # light: a window to the left, a soft fill, a small hard light for the glints on the glass
    wo_=area(s,(-.6,-.2,.7),(0,0,.25),.6,60,(1,.92,.80)); win=wo_.data; wo_.visible_glossy=False; wo_.visible_transmission=False
    fo_=area(s,(.3,-.6,.3),(0,0,.2),.8,8,(1,.85,.65)); fill=fo_.data; fo_.visible_glossy=False; fo_.visible_transmission=False
    bko=area(s,(.05,.35,.12),(0,0,.05),.25,0,(1,.75,.45)); bk=bko.data; bko.visible_glossy=False; bko.visible_camera=False; bk.size=.12
    gl=area(s,(.25,.15,.35),(0,0,.06),.05,6,(1,.95,.85)).data
    glow=card(s,(0,.12,.05),.32,(1,.50,.14),(1,.68,.30),2.2)
    GS=glow.active_material.node_tree.nodes['Emission'].inputs[1]
    cm=cam(s,(0,-.3,.47),tuple(F0),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.002
    WP=[(0,(-.06,-.30,.48),(0,0,.44)),(.10,(-.01,-.105,.452),(0,0,.442)),(.20,(.015,-.15,.405),(0,0,.395)),(.29,(.02,-.16,.39),(0,0,.385)),
        (.35,(.02,-.25,.27),(0,0,.24)),(.41,(.0,-.21,.085),(0,0,.065)),(.50,(.012,-.12,.058),(0,0,.048)),(.60,(-.02,-.10,.05),(0,0,.045)),
        (.72,(-.01,-.15,.065),(0,0,.05)),(.86,(0,-.20,.09),(0,0,.065)),(1,(0,-.18,.10),(0,0,.075))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    # the pod's top point and its tilt from the vertical as it falls into the glass and comes to rest
    fall=PI([0,.30,.36,.40,.455,.54,1],np.array([[0,0,.432,0],[0,0,.432,0],[0,0,.30,.05],[.004,0,.17,.12],[.016,0,.095,.40],[.030,0,.087,.63],[.030,0,.087,.63]]))
    def podpose(p):
        q=fall(p); return q[:3],q[3]
    def podpoint(p,u):
        top,ang=podpose(p); L=PODL*float(.18+.82*sst(.04,.27,p)); return top+L*u*np.array([-math.sin(ang),0,-math.cos(ang)])
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=4.5
        g=float(sst(.30,.40,p)); A_.default_value=(*(np.array([.04,.10,.025])*(1-g)+np.array([.05,.025,.01])*g),1); B_.default_value=(*(np.array([.32,.40,.12])*(1-g)+np.array([.45,.24,.08])*g),1); bk.energy=40*g; GS.default_value=1.4*g
        wilt=float(sst(.09,.19,p))
        for o,v0 in petals:
            sc=1-.9*wilt; setv(o,F0+(v0-F0)*sc+np.array([0,0,-.004*wilt])); o.hide_render=wilt>.98
        pp.inputs['Base Color'].default_value=(*(np.array([.45,.58,.16])*(1-wilt)+np.array([.35,.25,.08])*wilt),1)
        top,ang=podpose(p); L=PODL*float(.18+.82*sst(.04,.27,p)); pod.location=tuple(top); pod.rotation_euler=(0,ang,0); pod.scale=(1,1,L)
        age.outputs[0].default_value=float(sst(.23,.32,p)); SPL.outputs[0].default_value=float(sst(.27,.33,p)); COAT.default_value=float(sst(.2,.3,p))
        # bubbles rise from the pod once it is in
        for o,pb,u,sp,dx in bubs:
            if p<pb: o.hide_render=True; continue
            st=podpoint(p,u)+np.array([.002*dx,-.003,0]); z=st[2]+(p-pb)*sp*.6; o.hide_render=z>LZ-.001 or st[2]>LZ; o.location=(st[0]+.002*math.sin(tt*3+dx*5),st[1],z)
        # the seeds leave the pod and swirl slowly through the glass
        S=SD; k=np.clip((p-S['ps'])/.20,0,1); k=k*k*(3-2*k); vis=(p>S['ps']-.001)
        src=np.array([podpoint(p,u) for u in S['u']]); th=S['th']+(p-S['ps']).clip(0)*S['w']*9
        dst=np.stack([S['r']*np.cos(th),S['r']*np.sin(th),S['z']+.004*np.sin(th*2)],1); pos=src*(1-k[:,None])+dst*k[:,None]
        sz=np.where(vis,S['sz'],0)*(1-float(sst(.70,.80,p))*.0)
        seeds.data.vertices.foreach_set('co',(sv[None]*sz[:,None,None]+pos[:,None]).astype(np.float32).ravel()); seeds.data.update()
        # the whisky turns creamy
        cr=float(sst(.60,.76,p)); wp.inputs['Transmission Weight'].default_value=1-cr; wp.inputs['Subsurface Weight'].default_value=cr; wp.inputs['Roughness'].default_value=.15*cr
        wp.inputs['Base Color'].default_value=(*(np.array([1,.62,.25])*(1-cr)+np.array([.78,.60,.36])*cr),1); va.inputs['Density'].default_value=26*(1-cr); WTR.inputs[0].default_value=(*(np.array([1,.75,.45])*(1-cr)),1)
        win.energy=60+30*float(sst(.75,1,p)); fill.energy=8+14*float(sst(.6,1,p)); be.inputs[1].default_value=.6+.8*float(sst(.8,1,p))
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'q_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_plan'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
