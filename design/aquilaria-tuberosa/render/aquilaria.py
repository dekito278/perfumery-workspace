# Aquilaria tuberosa (Dekito agreed, 26 Dec 2026): night; a stem of white tuberose in full bloom under the moon; the camera
# goes down to the trunk of an old agarwood tree, dark with black veins of resin; thin smoke rises and wraps the flowers,
# which keep glowing in the dark. The cream and the bottle (cut from his photo) are added in aqpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
TX,TY,TRAD=.30,.10,.14

def floret(c,d,size,open_,R):
    """A tuberose floret: a short tube and six waxy pointed tepals, opened by open_ (0 = a closed bud)."""
    d=np.asarray(d,float); d/=np.linalg.norm(d); a=np.cross(d,[0,0,1.]); a/=np.linalg.norm(a); b=np.cross(d,a); V=[];F=[]
    tl=size*.6; tv,tf=lathe([(.0015,0),(.0022,tl*.5),(.0032,tl)],10); tv=np.asarray(tv); M=np.array([a,b,d]).T; V+=list((M@tv.T).T+c); F+=tf
    tip=np.asarray(c)+d*tl
    for k in range(6):
        ang=TAU*k/6+(.5 if k%2 else 0)*.2; rd=math.cos(ang)*a+math.sin(ang)*b; base=len(V); L=size*(1.0 if k%2==0 else .9)
        sp=.15+1.0*open_   # how far the tepal folds back from the axis
        for i in range(6):
            u=i/5; w=size*.55*math.sin(math.pi*min(1,u*1.02))**.55*(1-.15*u)
            dirc=d*math.cos(sp*u**.8)+rd*math.sin(sp*u**.8)
            p0=tip+dirc*L*u
            side=np.cross(dirc,rd); side/=np.linalg.norm(side)+1e-9
            for j in (-1,0,1): V.append(p0+side*w*j*(.5+.5*open_)+rd*.0006*(1-j*j))
        F+=[(base+i*3+j,base+i*3+j+1,base+(i+1)*3+j+1,base+(i+1)*3+j) for i in range(5) for j in range(2)]
    return V,F

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=1; s.cycles.volume_step_rate=2; s.cycles.volume_max_steps=200; s.view_settings.exposure=0
    R=np.random.default_rng(31); wn=s.world.node_tree.nodes; wbg=wn['Background']; wbg.inputs[0].default_value=(.004,.007,.016,1)
    # the night behind: a deep blue sky, the moon, far trees as a darker band
    bd=backdrop(s,(.007,.013,.03),(.001,.002,.006),(0,0,.5),y=4,strength=1)
    mo=principled('moon',Base_Color=(0,0,0,1),Emission_Color=(.85,.90,1,1),Emission_Strength=12)[0]; mv,mf=ico(3); mesh(s,'moon',mv*.10+[-1.2,3.8,2.2],mf,mo,True)
    ground=principled('ground',Base_Color=(.035,.03,.025,1),Roughness=.9)[0]; mesh(s,'ground',[(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],[(0,1,2,3)],ground,False)
    # grass tufts around the foot of the tree and the tuberose
    gm=principled('grass',Base_Color=(.04,.08,.03,1),Roughness=.6)[0]; GV=[];GF=[]
    for k in range(260):
        r=R.uniform(.05,1.2); a=R.uniform(0,TAU); x,y=r*math.cos(a),r*math.sin(a)+.2; hh=R.uniform(.04,.13); lean=R.normal(0,.3,2); b=len(GV)
        for i in range(4): u=i/3; ww=.004*(1-u); GV+=[(x+lean[0]*hh*u*u-ww,y+lean[1]*hh*u*u,hh*u),(x+lean[0]*hh*u*u+ww,y+lean[1]*hh*u*u,hh*u)]
        GF+=[(b+2*i,b+2*i+1,b+2*i+3,b+2*i+2) for i in range(3)]
    mesh(s,'grass',GV,GF,gm,True)
    # the agarwood trunk: grey-brown bark with black veins of resin
    tm,tp,tn,tl=principled('bark',Roughness=.75)
    tc=tn.new('ShaderNodeTexCoord'); tmp=tn.new('ShaderNodeMapping'); tmp.inputs['Scale'].default_value=(1,1,.25); tl.new(tc.outputs['Object'],tmp.inputs[0])
    tz=tn.new('ShaderNodeTexNoise'); tz.inputs['Scale'].default_value=30; tz.inputs['Detail'].default_value=10; tz.inputs['Roughness'].default_value=.6; tl.new(tmp.outputs[0],tz.inputs['Vector'])
    vz=tn.new('ShaderNodeTexWave'); vz.wave_type='BANDS'; vz.bands_direction='Z'; vz.wave_profile='SIN'; vz.inputs['Scale'].default_value=9; vz.inputs['Distortion'].default_value=22; vz.inputs['Detail'].default_value=6; tl.new(tmp.outputs[0],vz.inputs['Vector'])
    vr=tn.new('ShaderNodeMapRange'); vr.inputs[1].default_value=.86; vr.inputs[2].default_value=.97; tl.new(vz.outputs['Fac'],vr.inputs[0])
    tcr=tn.new('ShaderNodeValToRGB'); tcr.color_ramp.elements[0].color=(.06,.05,.04,1); tcr.color_ramp.elements[1].color=(.24,.20,.15,1); tl.new(tz.outputs[0],tcr.inputs[0])
    tmx=tn.new('ShaderNodeMix'); tmx.data_type='RGBA'; tl.new(vr.outputs[0],tmx.inputs[0]); tl.new(tcr.outputs[0],tmx.inputs[6]); tmx.inputs[7].default_value=(.012,.008,.005,1); tl.new(tmx.outputs[2],tp.inputs['Base Color'])
    trr=tn.new('ShaderNodeMapRange'); trr.inputs[3].default_value=.8; trr.inputs[4].default_value=.18; tl.new(vr.outputs[0],trr.inputs[0]); tl.new(trr.outputs[0],tp.inputs['Roughness'])
    tb=tn.new('ShaderNodeBump'); tb.inputs[0].default_value=1; tb.inputs[1].default_value=.02; tl.new(tz.outputs[0],tb.inputs['Height']); tl.new(tb.outputs[0],tp.inputs['Normal'])
    prof=[(TRAD*(1.6-.6*min(1,max(0,z+.1)/.4))*(1+.04*math.sin(z*7)),z) for z in np.linspace(-.1,2.2,40)]
    v_,f_=lathe(prof,48); v_=np.asarray(v_); th=np.arctan2(v_[:,1],v_[:,0]); v_[:,:2]*=(1+.08*np.sin(th*5+v_[:,2]*3)+.04*np.sin(th*11))[:,None]; mesh(s,'trunk',v_+[TX,TY,0],f_,tm,True)
    # the tuberose: a tall green stem, a few long leaves at its foot, a spike of waxy white florets and buds
    stem=principled('stem',Base_Color=(.08,.20,.05,1),Roughness=.45,Subsurface_Weight=.2,Subsurface_Scale=.01)[0]
    sp=np.array([(.004*math.sin(z*3),.003*math.sin(z*5),z) for z in np.linspace(0,.94,60)])
    def tube(path,rad,nv=8):
        V=[]
        for i,c in enumerate(path):
            r=rad(i/(len(path)-1))
            for j in range(nv): t=TAU*j/nv; V.append(c+[r*math.cos(t),r*math.sin(t),0])
        return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(len(path)-1) for j in range(nv)]
    v_,f_=tube(sp,lambda u:.0045*(1-.5*u)); mesh(s,'stem',v_,f_,stem,True)
    for k in range(6):
        a=TAU*k/6+R.normal(0,.3); L=R.uniform(.25,.42); LV=[]
        for i in range(10):
            u=i/9; ww=.008*math.sin(math.pi*min(1,u*1.1))**.5; c=np.array([math.cos(a)*L*u*.55,math.sin(a)*L*u*.55,L*u*(1-.45*u)])
            sd=np.array([-math.sin(a),math.cos(a),0]); LV+=[c-sd*ww,c+sd*ww]
        mesh(s,'leaf',LV,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(9)],stem,True)
    pm,pp,pn,pl=principled('tep',Base_Color=(.92,.90,.84,1),Roughness=.35,Subsurface_Weight=.6,Subsurface_Scale=.006,Coat_Weight=.4,Coat_Roughness=.15,Emission_Color=(1,.96,.88,1))
    PE=pp.inputs['Emission Strength']; pp.inputs['Subsurface Radius'].default_value=(1,.85,.7)
    bud=principled('bud',Base_Color=(.80,.62,.55,1),Roughness=.4,Subsurface_Weight=.5,Subsurface_Scale=.005,Emission_Color=(1,.9,.85,1))[0]
    FV=[];FF=[];BV=[];BF=[]
    for k in range(24):
        u=k/23; z=.62+.30*u; a=k*2.39996; d=np.array([math.cos(a),math.sin(a),.9-.5*u]); c=np.array([.004*math.sin(z*3),.003*math.sin(z*5),z])+np.array([math.cos(a),math.sin(a),0])*.006
        op=float(np.clip(1.25-u*1.6+R.normal(0,.08),0,1)); v_,f_=floret(c,d,R.uniform(.020,.026)*(1-.35*u),op,R)
        if op>.25: b=len(FV); FV+=v_; FF+=[tuple(b+q for q in f) for f in f_]
        else: b=len(BV); BV+=v_; BF+=[tuple(b+q for q in f) for f in f_]
    fo=mesh(s,'flowers',FV,FF,pm,True); m=fo.modifiers.new('t','SOLIDIFY'); m.thickness=.0007
    bo=mesh(s,'buds',BV,BF,bud,True); m=bo.modifiers.new('t','SOLIDIFY'); m.thickness=.0007
    # the smoke: from a wound in the bark, rising, leaning over to the tuberose and wrapping its flowers
    sm,sn,sl=mat('smoke'); sn.clear(); so=sn.new('ShaderNodeOutputMaterial'); pv=sn.new('ShaderNodeVolumePrincipled'); sl.new(pv.outputs[0],so.inputs['Volume'])
    pv.inputs['Color'].default_value=(.75,.80,.95,1); pv.inputs['Anisotropy'].default_value=.4
    geo=sn.new('ShaderNodeNewGeometry'); sep=sn.new('ShaderNodeSeparateXYZ'); sl.new(geo.outputs['Position'],sep.inputs[0]); T_=sn.new('ShaderNodeValue')
    def mathn(op,a,b=None):
        m=sn.new('ShaderNodeMath'); m.operation=op
        for k_,x in enumerate((a,b)):
            if x is None: continue
            if isinstance(x,(int,float)): m.inputs[k_].default_value=x
            else: sl.new(x,m.inputs[k_])
        return m.outputs[0]
    Z0=.18; hgt=mathn('MAXIMUM',mathn('SUBTRACT',sep.outputs[2],Z0),0); u=mathn('MINIMUM',mathn('DIVIDE',hgt,.62),1)
    us=mathn('MULTIPLY',mathn('MULTIPLY',u,u),mathn('SUBTRACT',3,mathn('MULTIPLY',u,2)))
    sx=TX-TRAD*1.05; cx=mathn('ADD',mathn('MULTIPLY',us,-sx),sx); cx=mathn('ADD',cx,mathn('MULTIPLY',mathn('SINE',mathn('ADD',mathn('MULTIPLY',hgt,11),mathn('MULTIPLY',T_.outputs[0],-.7))),mathn('MULTIPLY',hgt,.05)))
    cy=mathn('MULTIPLY',mathn('COSINE',mathn('ADD',mathn('MULTIPLY',hgt,7),mathn('MULTIPLY',T_.outputs[0],-.5))),mathn('MULTIPLY',hgt,.04))
    dx=mathn('SUBTRACT',sep.outputs[0],cx); dy=mathn('SUBTRACT',sep.outputs[1],cy); rr=mathn('SQRT',mathn('ADD',mathn('MULTIPLY',dx,dx),mathn('MULTIPLY',dy,dy)))
    wid=mathn('ADD',.005,mathn('MULTIPLY',hgt,.07)); q=mathn('DIVIDE',rr,wid); plume=mathn('EXPONENT',mathn('MULTIPLY',mathn('MULTIPLY',q,q),-1))
    cmb=sn.new('ShaderNodeCombineXYZ'); sl.new(sep.outputs[0],cmb.inputs[0]); sl.new(sep.outputs[1],cmb.inputs[1]); sl.new(mathn('ADD',sep.outputs[2],mathn('MULTIPLY',T_.outputs[0],-.03)),cmb.inputs[2])
    nz=sn.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.inputs['Scale'].default_value=30; nz.inputs['Detail'].default_value=6; nz.inputs['Distortion'].default_value=.6; sl.new(cmb.outputs[0],nz.inputs['Vector']); sl.new(mathn('MULTIPLY',T_.outputs[0],.04),nz.inputs['W'])
    wsp=sn.new('ShaderNodeMapRange'); wsp.inputs[1].default_value=.55; wsp.inputs[2].default_value=.64; sl.new(nz.outputs[0],wsp.inputs[0])
    keep=mathn('MAXIMUM',wsp.outputs[0],mathn('SUBTRACT',1,mathn('MULTIPLY',hgt,14)))
    HZ=sn.new('ShaderNodeValue')   # how high the smoke has climbed so far
    top=mathn('SUBTRACT',1,mathn('MINIMUM',mathn('MAXIMUM',mathn('DIVIDE',mathn('SUBTRACT',sep.outputs[2],HZ.outputs[0]),.08),0),1))
    above=mathn('GREATER_THAN',sep.outputs[2],Z0)
    D=sn.new('ShaderNodeValue'); dens=mathn('MULTIPLY',mathn('MULTIPLY',mathn('MULTIPLY',plume,keep),mathn('MULTIPLY',top,above)),D.outputs[0]); sl.new(dens,pv.inputs['Density'])
    mesh(s,'smokebox',[(-.22,-.20,.15),(.20,-.20,.15),(.20,.25,.15),(-.22,.25,.15),(-.22,-.20,1.05),(.20,-.20,1.05),(.20,.25,1.05),(-.22,.25,1.05)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],sm,False)
    # moonlight from the upper left, a cool rim from behind, a faint warm glow from the flowers later
    sun=bpy.data.lights.new('moon','SUN'); sun.color=(.70,.80,1); sun.angle=.02; so_=bpy.data.objects.new('moonl',sun); s.collection.objects.link(so_); so_.rotation_euler=(Vector((0,0,0))-Vector((-1.2,-1.0,2.0))).to_track_quat('-Z','Y').to_euler()
    rim=area(s,(-.3,.7,1.1),(0,0,.75),.6,25,(.6,.72,1)).data
    gl=bpy.data.lights.new('glow','POINT'); gl.color=(1,.92,.8); gl.shadow_soft_size=.08; glo=bpy.data.objects.new('glow',gl); s.collection.objects.link(glo); glo.location=(0,-.05,.78)
    cm=cam(s,(0,-1.5,.75),(0,0,.75),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.003
    WP=[(0,(-.22,-1.45,.72),(0,0,.76)),(.12,(-.07,-.42,.80),(0,0,.78)),(.24,(.02,-.25,.76),(0,0,.755)),(.34,(.12,-.42,.42),(.18,.06,.33)),
        (.44,(.10,-.24,.26),(.17,.05,.24)),(.54,(.10,-.25,.42),(.12,.03,.50)),(.66,(-.02,-.30,.73),(0,0,.77)),(.80,(-.06,-.55,.74),(0,0,.77)),(1,(-.06,-.72,.78),(0,0,.78))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=4
        sun.energy=1.6; T_.outputs[0].default_value=tt
        rise=float(sst(.40,.66,p)); HZ.outputs[0].default_value=Z0+.85*rise; D.outputs[0].default_value=(9+12*float(sst(.6,.9,p)))*float(sst(.38,.44,p))
        PE.default_value=.03+.35*float(sst(.55,.75,p)); gl.energy=.02+.30*float(sst(.55,.8,p))
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'a_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_aq'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
