# Jason Voorhees (Dekito agreed, 26 Dec 2026): dusk on a misty lake ringed by pine forest, an old wooden jetty; darkness
# falls, thin gunpowder smoke, something dark red dripping and spreading in the water, a rusted chain, charred wood in a dead
# campfire; no person, no character or mask, no violence shown; then ash. The cream and the bottle (cut from his photo) are
# added in jasonpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
END=np.array([1.05,0,.0]); FIRE=np.array([-2.25,.05,0])

def tube(path,rad,nv=8,closed=False):
    V=[]; n=len(path)
    for i,c in enumerate(path):
        c=np.asarray(c,float); d=np.asarray(path[(i+1)%n if closed else min(i+1,n-1)],float)-np.asarray(path[(i-1)%n if closed else max(i-1,0)],float); d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(n-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    m=n if closed else n-1
    return V,[(i*nv+j,i*nv+(j+1)%nv,((i+1)%n)*nv+(j+1)%nv,((i+1)%n)*nv+j) for i in range(m) for j in range(nv)]
def box(c,sz):
    c=np.asarray(c); h=np.asarray(sz)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=4; s.cycles.volume_max_steps=64; s.view_settings.exposure=-.2
    R=np.random.default_rng(71)
    # the sky: a dusk gradient that darkens to night
    wt=s.world.node_tree; wn=wt.nodes; wl=wt.links; wbg=wn['Background']
    tc=wn.new('ShaderNodeTexCoord'); sep=wn.new('ShaderNodeSeparateXYZ'); wl.new(tc.outputs['Generated'],sep.inputs[0])
    ramp=wn.new('ShaderNodeValToRGB'); wl.new(sep.outputs[2],ramp.inputs[0]); wl.new(ramp.outputs[0],wbg.inputs[0])
    e0,e1=ramp.color_ramp.elements; e0.position=.5; e1.position=.68; wbg.inputs[1].default_value=1
    # the lake: dark still water, a faint ripple; where the red spreads it loses its shine
    wm_,wp,wnn,wll=principled('lake',Base_Color=(.004,.006,.008,1),Roughness=.04,IOR=1.33)
    nz=wnn.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=60; nz.inputs['Detail'].default_value=4; bp=wnn.new('ShaderNodeBump'); bp.inputs[0].default_value=.05; wll.new(nz.outputs[0],bp.inputs['Height']); wll.new(bp.outputs[0],wp.inputs['Normal'])
    gpos=wnn.new('ShaderNodeNewGeometry'); dist=wnn.new('ShaderNodeVectorMath'); dist.operation='DISTANCE'; dist.inputs[1].default_value=tuple(END+[.0,.05,0]); wll.new(gpos.outputs['Position'],dist.inputs[0])
    wob=wnn.new('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value=7; wob.inputs['Detail'].default_value=6; wad=wnn.new('ShaderNodeMath'); wad.operation='MULTIPLY_ADD'; wad.inputs[1].default_value=.12; wll.new(wob.outputs[0],wad.inputs[0]); wll.new(dist.outputs['Value'],wad.inputs[2])
    rr=wnn.new('ShaderNodeMapRange'); RAD=rr.inputs[1]; RAD2=rr.inputs[2]; rr.inputs[3].default_value=1; rr.inputs[4].default_value=0; wll.new(wad.outputs[0],rr.inputs[0])
    mix=wnn.new('ShaderNodeMix'); mix.data_type='RGBA'; wll.new(rr.outputs[0],mix.inputs[0]); mix.inputs[6].default_value=(.004,.006,.008,1); mix.inputs[7].default_value=(.07,.002,.002,1); wll.new(mix.outputs[2],wp.inputs['Base Color'])
    sp=wnn.new('ShaderNodeMapRange'); sp.inputs[3].default_value=.5; sp.inputs[4].default_value=.32; wll.new(rr.outputs[0],sp.inputs[0]); wll.new(sp.outputs[0],wp.inputs['Specular IOR Level'])
    mesh(s,'lake',[(-1.4,-30,0),(40,-30,0),(40,30,0),(-1.4,30,0)],[(0,1,2,3)],wm_,False)
    # the shore: wet soil and moss, and the forest of pines round the lake
    sm,spp_,sn,sl=principled('shore',Roughness=.9)
    sz=sn.new('ShaderNodeTexNoise'); sz.inputs['Scale'].default_value=9; sz.inputs['Detail'].default_value=8; scr=sn.new('ShaderNodeValToRGB'); scr.color_ramp.elements[0].color=(.03,.025,.018,1); scr.color_ramp.elements[1].color=(.05,.07,.025,1); scr.color_ramp.elements[0].position=.45; scr.color_ramp.elements[1].position=.6
    sl.new(sz.outputs[0],scr.inputs[0]); sl.new(scr.outputs[0],spp_.inputs['Base Color']); sbp=sn.new('ShaderNodeBump'); sbp.inputs[0].default_value=.8; sz2=sn.new('ShaderNodeTexNoise'); sz2.inputs['Scale'].default_value=70; sz2.inputs['Detail'].default_value=8; sl.new(sz2.outputs[0],sbp.inputs['Height']); sl.new(sbp.outputs[0],spp_.inputs['Normal'])
    mesh(s,'shore',[(-16,-30,-.02),(-1.3,-30,-.02),(-1.3,30,-.02),(-16,30,-.02)],[(0,1,2,3)],sm,False)
    pine=principled('pine',Base_Color=(.008,.014,.010,1),Roughness=.9)[0]; PV=[];PF=[]
    prof=[(0,0),(.04,0),(.04,.12)]
    for t in range(8): z=.10+t*.11; w_=.50*(1-t/8.5); prof+=[(w_,z),(w_*.55,z+.05)]
    prof+=[(0,1.08)]; cv,cf=lathe(prof,9); cv=np.asarray(cv)
    for k in range(420):
        if R.random()<.55: c=np.array([R.uniform(-14,-4.5),R.uniform(-12,12),0])
        else: sd=R.choice([-1,1]); c=np.array([R.uniform(-4.5,12),sd*R.uniform(7,13),0])
        hh=R.uniform(3,6.5); b=len(PV); PV+=list(cv*[hh*R.uniform(.30,.40),hh*R.uniform(.30,.40),hh]+c); PF+=[tuple(b+q for q in f) for f in cf]
    mesh(s,'pines',PV,PF,pine,True)
    # the old jetty: posts and planks from the shore out over the water
    wd,wdp,wdn,wdl=principled('wood',Roughness=.8)
    wz=wdn.new('ShaderNodeTexNoise'); wz.inputs['Scale'].default_value=5; wz.inputs['Detail'].default_value=8; wmp=wdn.new('ShaderNodeMapping'); wmp.inputs['Scale'].default_value=(1,14,1); wtc=wdn.new('ShaderNodeTexCoord'); wdl.new(wtc.outputs['Object'],wmp.inputs[0]); wdl.new(wmp.outputs[0],wz.inputs['Vector'])
    wcr=wdn.new('ShaderNodeValToRGB'); wcr.color_ramp.elements[0].color=(.03,.025,.02,1); wcr.color_ramp.elements[1].color=(.16,.13,.10,1); wdl.new(wz.outputs[0],wcr.inputs[0]); wdl.new(wcr.outputs[0],wdp.inputs['Base Color'])
    V=[];F=[]
    def add(vf):
        v_,f_=vf; b=len(V); V.extend(v_); F.extend([tuple(b+q for q in f) for f in f_])
    for x in np.arange(-1.6,END[0]+.01,.075):
        if R.random()<.06: continue                     # a missing plank here and there
        add(box((x,R.normal(0,.005),.25+R.normal(0,.004)),(.065,.42,.02)))
    for x in np.arange(-1.2,END[0]+.01,.55):
        for y in (-.2,.2): add(box((x,y,.05),(.06,.06,.45+R.uniform(0,.08))))
    mesh(s,'jetty',V,F,wd,True)
    # the rusted chain hanging from the last post into the water
    rust,rp_,rn,rl=principled('rust',Metallic=.6,Roughness=.75)
    rz=rn.new('ShaderNodeTexNoise'); rz.inputs['Scale'].default_value=200; rz.inputs['Detail'].default_value=6; rcr=rn.new('ShaderNodeValToRGB'); rcr.color_ramp.elements[0].color=(.06,.03,.015,1); rcr.color_ramp.elements[1].color=(.30,.10,.03,1); rl.new(rz.outputs[0],rcr.inputs[0]); rl.new(rcr.outputs[0],rp_.inputs['Base Color'])
    CV=[];CF=[]; top=np.array([END[0]+.04,.2,.30]); bot=np.array([END[0]+.10,.10,-.05]); NL=20
    for k in range(NL):
        u=k/(NL-1); c=top*(1-u)+bot*u+np.array([.05*math.sin(math.pi*u),0,0]); d=(bot-top)/np.linalg.norm(bot-top)
        a=np.cross(d,[0,0,1.]) if k%2 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a)
        ring=[c+d*.012*math.cos(t)+a*.007*math.sin(t) for t in np.linspace(0,TAU,13)[:-1]]; v_,f_=tube(ring,.0022,6,True); b=len(CV); CV+=v_; CF+=[tuple(b+q for q in f) for f in f_]
    mesh(s,'chain',CV,CF,rust,True)
    # the drops falling from the chain's end into the water
    red=principled('drop',Base_Color=(.20,.005,.005,1),Roughness=.08,Coat_Weight=1,Coat_Roughness=.05)[0]; ev,ef=ico(2); ND=6
    drops=mesh(s,'drops',np.zeros((ND*len(ev),3)),[tuple(i*len(ev)+q for q in f) for i in range(ND) for f in ef],red,True)
    # the dead campfire on the shore: a ring of stones, charred logs, a last ember
    stone=principled('stone',Base_Color=(.07,.07,.065,1),Roughness=.85)[0]; sv,sf=ico(2); SV=[];SF=[]
    for k in range(11):
        a=TAU*k/11; c=FIRE+[.17*math.cos(a),.17*math.sin(a),.02]; b=len(SV); SV+=list(sv*[R.uniform(.035,.05),R.uniform(.03,.045),R.uniform(.025,.035)]+c); SF+=[tuple(b+q for q in f) for f in sf]
    mesh(s,'stones',SV,SF,stone,True)
    ch,chp,chn,chl=principled('char',Base_Color=(.012,.010,.009,1),Roughness=.7)
    chv=chn.new('ShaderNodeTexVoronoi'); chv.inputs['Scale'].default_value=60; chr_=chn.new('ShaderNodeMapRange'); chr_.inputs[1].default_value=.0; chr_.inputs[2].default_value=.06; chr_.inputs[3].default_value=1; chr_.inputs[4].default_value=0
    chn_=chn.new('ShaderNodeTexNoise'); chn_.inputs['Scale'].default_value=4; chm=chn.new('ShaderNodeMath'); chm.operation='MULTIPLY'; EMB=chm.inputs[1]
    chl.new(chv.outputs['Distance'],chr_.inputs[0]); chl.new(chr_.outputs[0],chm.inputs[0]); chl.new(chm.outputs[0],chp.inputs['Emission Strength']); chp.inputs['Emission Color'].default_value=(1,.25,.05,1)
    cbp=chn.new('ShaderNodeBump'); cbp.inputs[0].default_value=.6; chl.new(chv.outputs['Distance'],cbp.inputs['Height']); chl.new(cbp.outputs[0],chp.inputs['Normal'])
    for k in range(6):
        a=TAU*k/6+R.uniform(-.2,.2); d=np.array([math.cos(a),math.sin(a),0]); p0=FIRE+d*.15+[0,0,.02]; p1=FIRE+d*.01+[0,0,.10]
        v_,f_=tube([p0*(1-u)+p1*u for u in np.linspace(0,1,8)],lambda u:.018*(1-.4*u),10); mesh(s,'log',v_,f_,ch,True)
    ashm=principled('ashbed',Base_Color=(.35,.34,.32,1),Roughness=1)[0]; v_,f_=lathe([(0,.012),(.12,.006),(.15,.0)],24); mesh(s,'ashbed',np.asarray(v_)+FIRE,f_,ashm,True)
    # ash falling at the end: pale flakes in the air
    fl=principled('ash',Base_Color=(.85,.83,.80,1),Roughness=1,Emission_Color=(.6,.62,.7,1),Emission_Strength=.4)[0]; NA=360
    AS=dict(x=R.uniform(-2.9,-1.5,NA),y=R.uniform(-.7,.6,NA),z0=R.uniform(0,1,NA),sp=R.uniform(.5,1.2,NA),ph=R.uniform(0,TAU,NA),sz=R.uniform(.004,.010,NA))
    qv=np.array([(-1,-.6,0),(1,-.6,0),(1,.6,0),(-1,.6,0)],float); ash=mesh(s,'ashes',np.zeros((NA*4,3)),[(4*i,4*i+1,4*i+2,4*i+3) for i in range(NA)],fl,False)
    # mist over the water and a thin drift of gunpowder smoke along the jetty
    mm,mn,ml=mat('mist'); mn.clear(); mo_=mn.new('ShaderNodeOutputMaterial'); ms=mn.new('ShaderNodeVolumeScatter'); ms.inputs['Color'].default_value=(.8,.82,.88,1); ml.new(ms.outputs[0],mo_.inputs['Volume'])
    mtc=mn.new('ShaderNodeTexCoord'); mnz=mn.new('ShaderNodeTexNoise'); mnz.inputs['Scale'].default_value=1.2; mnz.inputs['Detail'].default_value=3; ml.new(mtc.outputs['Object'],mnz.inputs['Vector'])
    mgr=mn.new('ShaderNodeMapRange'); mgr.inputs[1].default_value=.42; mgr.inputs[2].default_value=.7; mdm=mn.new('ShaderNodeMath'); mdm.operation='MULTIPLY'; MD=mdm.inputs[1]; ml.new(mnz.outputs[0],mgr.inputs[0]); ml.new(mgr.outputs[0],mdm.inputs[0]); ml.new(mdm.outputs[0],ms.inputs['Density'])
    v_,f_=box((4,0,.35),(16,14,.8)); mesh(s,'mist',v_,f_,mm,False)
    km,kn,kl=mat('smoke'); kn.clear(); ko=kn.new('ShaderNodeOutputMaterial'); kv=kn.new('ShaderNodeVolumePrincipled'); kv.inputs['Color'].default_value=(.75,.75,.76,1); kl.new(kv.outputs[0],ko.inputs['Volume'])
    ktc=kn.new('ShaderNodeTexCoord'); kmp=kn.new('ShaderNodeMapping'); KOFF=kmp.inputs['Location']; kl.new(ktc.outputs['Object'],kmp.inputs[0]); knz=kn.new('ShaderNodeTexNoise'); knz.inputs['Scale'].default_value=5; knz.inputs['Detail'].default_value=6; knz.inputs['Distortion'].default_value=1.2; kl.new(kmp.outputs[0],knz.inputs['Vector'])
    kgr=kn.new('ShaderNodeMapRange'); kgr.inputs[1].default_value=.56; kgr.inputs[2].default_value=.72; kdm=kn.new('ShaderNodeMath'); kdm.operation='MULTIPLY'; KD=kdm.inputs[1]; kl.new(knz.outputs[0],kgr.inputs[0]); kl.new(kgr.outputs[0],kdm.inputs[0]); kl.new(kdm.outputs[0],kv.inputs['Density'])
    v_,f_=box((.2,0,.55),(2.6,1.4,.6)); mesh(s,'smoke',v_,f_,km,False)
    # light: the last of the sun behind the trees, then a cold moon
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.05; so_=bpy.data.objects.new('sun',sun); s.collection.objects.link(so_); so_.rotation_euler=Vector((-1,.25,-.08)).to_track_quat('-Z','Y').to_euler()
    moon=bpy.data.lights.new('moon','SUN'); moon.angle=.02; moon.color=(.62,.72,1); mo=bpy.data.objects.new('moon',moon); s.collection.objects.link(mo); mo.rotation_euler=Vector((.5,-.6,-.6)).to_track_quat('-Z','Y').to_euler()
    glow=bpy.data.lights.new('glow','POINT'); glow.color=(1,.35,.1); glow.shadow_soft_size=.1; go=bpy.data.objects.new('glow',glow); s.collection.objects.link(go); go.location=tuple(FIRE+[0,0,.06])
    cm=cam(s,(3,-1.8,.6),(0,0,.3),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.005; c.clip_end=200
    WP=[(0,(3.6,-1.3,.55),(-1.0,.3,.70)),(.15,(2.0,-.75,.50),(.4,.1,.35)),(.28,(1.55,-.45,.42),(.9,.05,.18)),(.40,(1.30,-.30,.16),(1.12,.05,.0)),
        (.52,(1.20,-.22,.30),(1.11,.12,.14)),(.62,(.2,-.55,.55),(-1.6,.0,.20)),(.74,(-1.55,-.55,.40),(-2.2,.05,.06)),(.86,(-1.90,-.30,.20),(-2.24,.05,.05)),(1,(-1.95,-.30,.34),(-2.3,.08,.40))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=3.5
        dk=float(sst(.10,.55,p))                                             # dusk to night
        e0.color=(*(np.array([.75,.38,.22])*(1-dk)+np.array([.07,.09,.17])*dk),1); e1.color=(*(np.array([.20,.24,.40])*(1-dk)+np.array([.012,.018,.04])*dk),1)
        sun.energy=2.2*(1-dk); sun.color=(1,.55,.30); moon.energy=.3+1.8*dk
        MD.default_value=1.5*(1-.4*dk)
        KD.default_value=10*float(sst(.12,.24,p))*(1-float(sst(.40,.52,p))); KOFF.default_value=(-p*1.5,0,-p*.6)
        g=float(sst(.28,.62,p)); RAD.default_value=.02+.34*g; RAD2.default_value=.05+.46*g
        # drops: one at a time from the chain's end, while the red spreads
        V=np.zeros((ND,len(ev),3))
        for k in range(ND):
            ph=(p*30+k/ND)%1; on=.26<p<.62; z=.0-.3*ph**2+.30*(1-ph)*0
            c0=np.array([END[0]+.10,.10,.30-.32*ph*ph]); V[k]=ev*(.0035*(1 if on and ph<.98 else 0))*[1,1,1.4]+c0
        drops.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); drops.data.update()
        EMB.default_value=4*float(sst(.62,.75,p))*(1-.7*float(sst(.85,1,p))); glow.energy=EMB.default_value*.15
        a=float(sst(.78,.90,p)); age=np.mod(AS['z0']-p*2.2*AS['sp'],1); ph=AS['ph']+p*8
        pos=np.stack([AS['x']+.05*np.sin(ph),AS['y']+.05*np.cos(ph*1.3),.02+.9*age],1); rot=np.stack([np.cos(ph*2),np.sin(ph*2)],1)
        v=np.zeros((NA,4,3)); v[:,:,0]=qv[None,:,0]*rot[:,None,0]; v[:,:,1]=qv[None,:,1]; v[:,:,2]=qv[None,:,0]*rot[:,None,1]
        ash.data.vertices.foreach_set('co',(v*(AS['sz']*a)[:,None,None]+pos[:,None]).astype(np.float32).ravel()); ash.data.update()
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'jv_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_jason'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
