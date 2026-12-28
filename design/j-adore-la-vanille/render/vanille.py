# J'adore la Vanille (Dekito agreed, 26 Dec 2026): a dark, closed wooden room; one ember of benzoin in a censer, its smoke
# rising slowly and curling around an old black, glistening vanilla pod hung on twine; a thin light through a crack in the
# planks; the smoke grows thicker and warmer. The cream and the bottle (cut from his photo) are added in vanpost.py.
from sambac import *
B=int(os.environ.get('B',200))
POD_Z=.165

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=1; s.cycles.volume_step_rate=2; s.cycles.volume_max_steps=256; s.view_settings.exposure=.6
    wn=s.world.node_tree.nodes; bg=wn['Background']; bg.inputs[0].default_value=(.004,.0025,.0015,1); bg.inputs[1].default_value=1
    R=np.random.default_rng(13)
    # the room: old dark planks, floor, back and side walls; a crack in the right wall
    pm,pp,pn,pl=principled('planks',Roughness=.6)
    ptc=pn.new('ShaderNodeTexCoord'); pmap=pn.new('ShaderNodeMapping'); pmap.inputs['Scale'].default_value=(1,1,1); pl.new(ptc.outputs['Object'],pmap.inputs[0])
    pw=pn.new('ShaderNodeTexWave'); pw.wave_type='BANDS'; pw.bands_direction='Z'; pw.inputs['Scale'].default_value=9; pw.inputs['Distortion'].default_value=1.5; pw.inputs['Detail'].default_value=5; pl.new(pmap.outputs[0],pw.inputs['Vector'])
    pz=pn.new('ShaderNodeTexNoise'); pz.inputs['Scale'].default_value=60; pz.inputs['Detail'].default_value=8; pl.new(pmap.outputs[0],pz.inputs['Vector'])
    pmx=pn.new('ShaderNodeMath'); pmx.operation='MULTIPLY_ADD'; pmx.inputs[1].default_value=.5; pl.new(pz.outputs[0],pmx.inputs[0]); pl.new(pw.outputs['Fac'],pmx.inputs[2])
    pcr=pn.new('ShaderNodeValToRGB'); pcr.color_ramp.elements[0].color=(.02,.010,.005,1); pcr.color_ramp.elements[1].color=(.10,.055,.028,1); pl.new(pmx.outputs[0],pcr.inputs[0]); pl.new(pcr.outputs[0],pp.inputs['Base Color'])
    pb=pn.new('ShaderNodeBump'); pb.inputs[0].default_value=.6; pb.inputs[1].default_value=.004; pl.new(pmx.outputs[0],pb.inputs['Height']); pl.new(pb.outputs[0],pp.inputs['Normal'])
    mesh(s,'floor',[(-2,-2,-.45),(2,-2,-.45),(2,2,-.45),(-2,2,-.45)],[(0,1,2,3)],pm,False)
    mesh(s,'back',[(-2,.75,-.45),(2,.75,-.45),(2,.75,1.6),(-2,.75,1.6)],[(0,1,2,3)],pm,False)
    mesh(s,'left',[(-.9,-2,-.45),(-.9,2,-.45),(-.9,2,1.6),(-.9,-2,1.6)],[(0,1,2,3)],pm,False)
    mesh(s,'ceil',[(-2,-2,1.6),(-2,2,1.6),(2,2,1.6),(2,-2,1.6)],[(0,1,2,3)],pm,False)
    # the right wall in two parts with a thin vertical gap between them
    gy=.30
    mesh(s,'rightA',[(.9,-2,-.45),(.9,gy-.006,-.45),(.9,gy-.006,1.6),(.9,-2,1.6)],[(0,1,2,3)],pm,False)
    mesh(s,'rightB',[(.9,gy+.006,-.45),(.9,2,-.45),(.9,2,1.6),(.9,gy+.006,1.6)],[(0,1,2,3)],pm,False)
    # a low table
    tm=principled('table',Base_Color=(.05,.025,.012,1),Roughness=.35,Coat_Weight=.3)[0]
    v_,f_=lathe([(0,-.03),(.36,-.03),(.37,-.015),(.37,0),(0,0)],48); mesh(s,'table',v_,f_,tm,True)
    # the censer: a brass bowl on three feet, ash, and one ember
    brass=principled('brass',Base_Color=(.55,.36,.14,1),Metallic=1,Roughness=.35)[0]
    v_,f_=lathe([(0,.012),(.040,.014),(.058,.030),(.062,.050),(.056,.052),(.052,.034),(.036,.020),(0,.018)],40); mesh(s,'bowl',v_,f_,brass,True)
    for k in range(3):
        a=TAU*k/3; lv,lf=lathe([(.006,0),(.005,.006),(.004,.014),(0,.016)],10); mesh(s,'foot',np.asarray(lv)+[.035*math.cos(a),.035*math.sin(a),0],lf,brass,True)
    ash=principled('ash',Base_Color=(.20,.19,.18,1),Roughness=.95)[0]
    v_,f_=lathe([(0,.040),(.050,.038),(.052,.040)],32); v_=np.asarray(v_); v_[:,2]+=R.normal(0,.0008,len(v_)); mesh(s,'ash',v_,f_,ash,True)
    em,ep,en,el=principled('ember',Base_Color=(.08,.03,.01,1),Roughness=.8,Emission_Color=(1,.32,.06,1))
    ez=en.new('ShaderNodeTexNoise'); ez.inputs['Scale'].default_value=900; ez.inputs['Detail'].default_value=4; er=en.new('ShaderNodeMapRange'); er.inputs[1].default_value=.35; er.inputs[2].default_value=.7; er.inputs[4].default_value=1
    el.new(ez.outputs[0],er.inputs[0]); emul=en.new('ShaderNodeMath'); emul.operation='MULTIPLY'; el.new(er.outputs[0],emul.inputs[0]); el.new(emul.outputs[0],ep.inputs['Emission Strength'])
    v_,f_=ico(3); v_=np.asarray(v_)*[.009,.007,.005]; mesh(s,'ember',v_+[0,0,.041],f_,em,True)
    eml=bpy.data.lights.new('emberlight','POINT'); eml.shadow_soft_size=.008; eml.color=(1,.42,.12); elo=bpy.data.objects.new('emberlight',eml); s.collection.objects.link(elo); elo.location=(0,0,.050)
    # the pod: old, black, glistening, wrinkled along its length, hung on twine
    vm,vp,vn,vl=principled('pod',Base_Color=(.018,.009,.004,1),Roughness=.25,Coat_Weight=1,Coat_Roughness=.05,Subsurface_Weight=.1)
    va=vn.new('ShaderNodeAttribute'); va.attribute_name='a'; vmul=vn.new('ShaderNodeMath'); vmul.operation='MULTIPLY'; vmul.inputs[1].default_value=TAU*7; vl.new(va.outputs['Fac'],vmul.inputs[0])
    vs=vn.new('ShaderNodeMath'); vs.operation='SINE'; vl.new(vmul.outputs[0],vs.inputs[0]); vnz=vn.new('ShaderNodeTexNoise'); vnz.inputs['Scale'].default_value=500; vnz.inputs['Detail'].default_value=6
    vb=vn.new('ShaderNodeBump'); vb.inputs[0].default_value=.6; vb.inputs[1].default_value=.0005; vl.new(vs.outputs[0],vb.inputs['Height'])
    vb2=vn.new('ShaderNodeBump'); vb2.inputs[0].default_value=.4; vb2.inputs[1].default_value=.0002; vl.new(vnz.outputs[0],vb2.inputs['Height']); vl.new(vb.outputs[0],vb2.inputs['Normal']); vl.new(vb2.outputs[0],vp.inputs['Normal'])
    PV=[];PF=[];PA=[]; nu,nv=60,16; Lp=.17; Z0=.13; PX=.012
    def podc(t): return np.array([PX+.006*math.sin(t*math.pi)+.0012*math.sin(t*9),.0015*math.sin(t*5),Z0+t*Lp])
    for i in range(nu):
        t=i/(nu-1); r=.0042*math.sin(math.pi*min(1,t))**.35*(1-.2*t)+.0005; c0=podc(t)
        for j in range(nv):
            a=TAU*j/nv; PV.append(tuple(c0+[r*math.cos(a)*1.2,r*.85*math.sin(a),0])); PA.append(j/nv)
    PF=[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(nu-1) for j in range(nv)]
    po=mesh(s,'pod',PV,PF,vm,True); po.data.attributes.new('a','FLOAT','POINT').data.foreach_set('value',np.asarray(PA,np.float32))
    oil=principled('oil',Base_Color=(.4,.25,.1,1),Roughness=.02,Transmission_Weight=.9,IOR=1.47)[0]; OV=[];OF=[]; cv,cf=ico(2)
    for k in range(22):
        t=R.uniform(.1,.92); a=R.uniform(-2.2,-.9); r=.0042*math.sin(math.pi*t)**.35+.0005
        b=len(OV); OV+=(cv*R.uniform(.0005,.0012)*[1,.7,1.2]+podc(t)+[r*math.cos(a)*1.2,r*.85*math.sin(a),0]).tolist(); OF+=[tuple(b+q for q in f) for f in cf]
    mesh(s,'oil',OV,OF,oil,True)
    tw=principled('twine',Base_Color=(.35,.25,.15,1),Roughness=.9)[0]
    tv,tf=lathe([(.0006,0),(.0006,1.4)],6); mesh(s,'twine',np.asarray(tv)+podc(1)-[0,0,.004],tf,tw,False)
    # the smoke: a volume whose density is a rising, twisting thread that opens out, parts round the pod and drifts
    sm,sn,sl=mat('smoke'); sn.clear(); so=sn.new('ShaderNodeOutputMaterial'); pv=sn.new('ShaderNodeVolumePrincipled'); sl.new(pv.outputs[0],so.inputs['Volume'])
    pv.inputs['Color'].default_value=(.75,.70,.65,1); pv.inputs['Anisotropy'].default_value=.35; pv.inputs['Absorption Color'].default_value=(.2,.15,.1,1)
    geo=sn.new('ShaderNodeNewGeometry'); sep=sn.new('ShaderNodeSeparateXYZ'); sl.new(geo.outputs['Position'],sep.inputs[0])
    # height h above the ember, and how wide the plume is there
    hz=sn.new('ShaderNodeMath'); hz.operation='SUBTRACT'; hz.inputs[1].default_value=.045; sl.new(sep.outputs[2],hz.inputs[0])
    hcl=sn.new('ShaderNodeClamp'); hcl.inputs[1].default_value=0; hcl.inputs[2].default_value=2; sl.new(hz.outputs[0],hcl.inputs[0])
    # sway: the thread's centre drifts with height and time
    T_=sn.new('ShaderNodeValue'); T_.outputs[0].default_value=0
    def mathn(op,a,b=None,v=None):
        m=sn.new('ShaderNodeMath'); m.operation=op
        for k_,x in enumerate((a,b)):
            if x is None: continue
            if isinstance(x,(int,float)): m.inputs[k_].default_value=x
            else: sl.new(x,m.inputs[k_])
        return m.outputs[0]
    ph=mathn('ADD',mathn('MULTIPLY',hcl.outputs[0],9.0),mathn('MULTIPLY',T_.outputs[0],-.9))
    cx=mathn('MULTIPLY',mathn('SINE',ph),mathn('MULTIPLY',hcl.outputs[0],.10))
    cy=mathn('MULTIPLY',mathn('COSINE',mathn('MULTIPLY',ph,.7)),mathn('MULTIPLY',hcl.outputs[0],.06))
    dx=mathn('SUBTRACT',sep.outputs[0],cx); dy=mathn('SUBTRACT',sep.outputs[1],cy)
    rr=mathn('SQRT',mathn('ADD',mathn('MULTIPLY',dx,dx),mathn('MULTIPLY',dy,dy)))
    above=mathn('GREATER_THAN',sep.outputs[2],.13)
    wid=mathn('ADD',mathn('ADD',.0025,mathn('MULTIPLY',hcl.outputs[0],.05)),mathn('MULTIPLY',above,.010))
    q=mathn('DIVIDE',rr,wid); plume=mathn('EXPONENT',mathn('MULTIPLY',mathn('MULTIPLY',q,q),-1))
    # wisps: noise moving upward
    cm_=sn.new('ShaderNodeCombineXYZ'); sl.new(sep.outputs[0],cm_.inputs[0]); sl.new(sep.outputs[1],cm_.inputs[1]); sl.new(mathn('ADD',sep.outputs[2],mathn('MULTIPLY',T_.outputs[0],-.035)),cm_.inputs[2])
    nz=sn.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=60; nz.inputs['Detail'].default_value=6; nz.inputs['Roughness'].default_value=.55; nz.inputs['Distortion'].default_value=.6
    sl.new(cm_.outputs[0],nz.inputs['Vector']); sl.new(mathn('MULTIPLY',T_.outputs[0],.05),nz.inputs['W'])
    wsp=sn.new('ShaderNodeMapRange'); wsp.inputs[1].default_value=.50; wsp.inputs[2].default_value=.58; sl.new(nz.outputs[0],wsp.inputs[0])
    # near the ember the thread is whole; higher it breaks into wisps
    keep=mathn('MAXIMUM',wsp.outputs[0],mathn('SUBTRACT',1,mathn('MULTIPLY',hcl.outputs[0],12)))
    # it parts round the pod
    pdx=mathn('SUBTRACT',sep.outputs[0],.016); pdist=mathn('SQRT',mathn('ADD',mathn('MULTIPLY',pdx,pdx),mathn('MULTIPLY',sep.outputs[1],sep.outputs[1])))
    inpod=mathn('MULTIPLY',mathn('GREATER_THAN',sep.outputs[2],.13),mathn('LESS_THAN',sep.outputs[2],.30)); pod_hole=mathn('SUBTRACT',1,mathn('MULTIPLY',inpod,mathn('EXPONENT',mathn('MULTIPLY',mathn('MULTIPLY',pdist,pdist),-1/(.0065**2)))))
    fade=mathn('SUBTRACT',1,mathn('MULTIPLY',hcl.outputs[0],1.6))
    D=sn.new('ShaderNodeValue'); D.outputs[0].default_value=60
    dens=mathn('MULTIPLY',mathn('MULTIPLY',mathn('MULTIPLY',plume,keep),mathn('MULTIPLY',pod_hole,mathn('MAXIMUM',fade,0))),D.outputs[0])
    sl.new(dens,pv.inputs['Density'])
    v_,f_=lathe([(0,.043),(.14,.043),(.30,.60),(.30,.75),(0,.75)],32); smo=mesh(s,'smokebox',v_,f_,sm,False)
    # a thin haze in the room so the light from the crack shows, only where the beam goes
    hm,hn,hl=mat('haze'); hn.clear(); ho=hn.new('ShaderNodeOutputMaterial'); hs=hn.new('ShaderNodeVolumeScatter'); hs.inputs['Density'].default_value=0; hs.inputs['Anisotropy'].default_value=.5; hs.inputs['Color'].default_value=(1,.82,.62,1); hl.new(hs.outputs[0],ho.inputs['Volume'])
    hv=[(-.35,-.35,-.05),(.88,-.35,-.05),(.88,.6,-.05),(-.35,.6,-.05),(-.35,-.35,.75),(.88,-.35,.75),(.88,.6,.75),(-.35,.6,.75)]
    mesh(s,'haze',hv,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],hm,False)
    crack=bpy.data.lights.new('crack','SPOT'); crack.spot_size=.05; crack.spot_blend=.2; crack.shadow_soft_size=.002; crack.color=(1,.86,.66); co=bpy.data.objects.new('crack',crack); s.collection.objects.link(co)
    co.location=(1.26,gy+.12,.58); co.rotation_euler=(Vector((0,0,.30))-Vector(co.location)).to_track_quat('-Z','Y').to_euler()
    fill=area(s,(-.5,-.7,.9),(0,0,.1),1.2,0,(1,.75,.5)).data
    rim=bpy.data.lights.new('rim','POINT'); rim.shadow_soft_size=.02; rim.color=(1,.7,.4); ro_=bpy.data.objects.new('rim',rim); s.collection.objects.link(ro_); ro_.location=(.05,.12,.24)
    cm=cam(s,(0,-.9,.25),(0,0,.1),35 if WIDE else 26,2.8,1); c=cm.data; c.clip_start=.003
    WP=[(0,(-.10,-1.15,.32),(0,0,.08)),(.14,(-.05,-.55,.16),(0,0,.06)),(.26,(.03,-.22,.075),(0,0,.05)),(.36,(.03,-.20,.16),(.01,0,.14)),
        (.46,(.045,-.07,.205),(.016,0,.21)),(.56,(-.025,-.065,.25),(.016,0,.245)),(.66,(-.05,-.42,.24),(.05,.05,.22)),(.78,(-.08,-.62,.32),(.12,.1,.28)),
        (.90,(-.02,-.50,.42),(.05,.1,.50)),(1,(0,-.40,.52),(.0,.1,.66))]
    from scipy.interpolate import PchipInterpolator as PI
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def path(p): lo=fP(p); d=fD(p); d/=np.linalg.norm(d); return lo,lo+d*float(np.exp(fL(p))),float(np.exp(fL(p)))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo,ai,fd=path(p); cm.location=tuple(lo); cm.rotation_euler=(Vector(ai)-Vector(lo)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=fd; c.dof.aperture_fstop=5.0
        fl=1+.12*math.sin(tt*2.3)+.07*math.sin(tt*5.1+1)                            # the ember breathes
        emul.inputs[1].default_value=6*fl; eml.energy=.35*fl+.25*float(sst(.55,1,p))
        T_.outputs[0].default_value=tt; fill.energy=2.5+6*float(sst(.6,1,p)); rim.energy=.25
        thick=float(sst(.55,.95,p)); D.outputs[0].default_value=22+55*thick
        warm=np.array([.75,.70,.65])*(1-thick)+np.array([.95,.72,.45])*thick; pv.inputs['Color'].default_value=(*warm,1)
        crack.energy=float(sst(.58,.70,p))*900+float(sst(.85,1,p))*900; hs.inputs['Density'].default_value=float(sst(.58,.72,p))*2.5+float(sst(.85,1,p))*2
        bg.inputs[0].default_value=(*(np.array([.004,.0025,.0015])+np.array([.10,.06,.03])*float(sst(.86,1,p))),1)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'n_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_van'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
