# Ambar Sagara (Dekito agreed, 26 Dec 2026; the Prive line, "make it more special than the others"): the camera sinks
# slowly from the glittering sea surface into deepening blue; one lump of ambergris drifts on the currents while seasons pass
# above it (light shifting, time running fast) until it glows gold on the sandy floor; threads of saffron float by; the gold
# light becomes cream. The cream and the bottle (cut from his photo) are added in ambarpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
FLOOR=-6.0; REST=np.array([0,2.2,FLOOR+.09])

def shadowclear(m):
    n=m.node_tree.nodes; l=m.node_tree.links; o=n['Material Output']; src=o.inputs['Surface'].links[0].from_socket
    lp=n.new('ShaderNodeLightPath'); tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    l.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); l.new(src,mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs['Surface']); return m
def box(c,sz):
    c=np.asarray(c); h=np.asarray(sz)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); c_=s.cycles; c_.volume_bounces=0; c_.volume_step_rate=3; c_.volume_max_steps=96; c_.transmission_bounces=6; s.view_settings.exposure=-.2
    R=np.random.default_rng(81)
    wt=s.world.node_tree; wbg=wt.nodes['Background']; wbg.inputs[0].default_value=(.62,.74,.88,1); wbg.inputs[1].default_value=.9
    # the sea surface: a real ocean, glassy water; shadows pass through it so the light reaches below
    sea=bpy.data.objects.new('sea',bpy.data.meshes.new('sea')); s.collection.objects.link(sea)
    om=sea.modifiers.new('o','OCEAN'); om.geometry_mode='GENERATE'; om.resolution=14; om.spatial_size=24; om.size=1; om.wave_scale=.45; om.choppiness=.9; om.wind_velocity=9; om.repeat_x=1; om.repeat_y=1; om.random_seed=3
    wm_,wp,wn,wl=principled('water',Base_Color=(1,1,1,1),Roughness=.02,IOR=1.33,Transmission_Weight=1)
    sea.data.materials.append(shadowclear(wm_)); sea.location=(0,6,0)
    for poly in []: pass
    # the water below: absorption deepening to blue, a little scatter for the light shafts
    vm,vn,vl=mat('deep'); vn.clear(); vo=vn.new('ShaderNodeOutputMaterial'); vab=vn.new('ShaderNodeVolumeAbsorption'); vsc=vn.new('ShaderNodeVolumeScatter'); vad=vn.new('ShaderNodeAddShader')
    vab.inputs['Color'].default_value=(.35,.72,.80,1); vab.inputs['Density'].default_value=.30; vsc.inputs['Color'].default_value=(.30,.60,.80,1); vsc.inputs['Anisotropy'].default_value=.65; VS=vsc.inputs['Density']
    vl.new(vab.outputs[0],vad.inputs[0]); vl.new(vsc.outputs[0],vad.inputs[1]); vl.new(vad.outputs[0],vo.inputs['Volume'])
    v_,f_=box((0,6,(FLOOR-.3-.22)/2),(26,26,-(FLOOR-.3)-.22)); mesh(s,'deep',v_,f_,vm,False)
    # the sandy floor with ripples, a few stones and shells
    sm,sp_,sn,sl=principled('sand',Base_Color=(.78,.70,.55,1),Roughness=.95)
    sw=sn.new('ShaderNodeTexWave'); sw.inputs['Scale'].default_value=2.2; sw.inputs['Distortion'].default_value=6; sw.inputs['Detail'].default_value=3; sz=sn.new('ShaderNodeTexNoise'); sz.inputs['Scale'].default_value=300
    sb=sn.new('ShaderNodeBump'); sb.inputs[0].default_value=.5; sb.inputs[1].default_value=.02; sadd=sn.new('ShaderNodeMath'); sadd.operation='MULTIPLY_ADD'; sadd.inputs[1].default_value=.15
    sl.new(sz.outputs[0],sadd.inputs[0]); sl.new(sw.outputs[0],sadd.inputs[2]); sl.new(sadd.outputs[0],sb.inputs['Height']); sl.new(sb.outputs[0],sp_.inputs['Normal'])
    mesh(s,'floor',[(-14,-8,FLOOR),(14,-8,FLOOR),(14,20,FLOOR),(-14,20,FLOOR)],[(0,1,2,3)],sm,False)
    stone=principled('stone',Base_Color=(.62,.58,.50,1),Roughness=.7)[0]; cv,cf=ico(2); SV=[];SF=[]
    for k in range(18):
        c=np.array([R.uniform(-1.2,1.2),R.uniform(1.4,3.4),FLOOR]); r=R.uniform(.012,.035); b=len(SV); SV+=list(cv*[r*R.uniform(1,1.6),r,r*.6]+c); SF+=[tuple(b+q for q in f) for f in cf]
    mesh(s,'stones',SV,SF,stone,True)
    # the ambergris: a waxy grey-gold lump, glowing gold from within when it has become itself
    am,ap,an,al=principled('amber',Roughness=.55,Subsurface_Weight=.6,Subsurface_Radius=(.04,.03,.02),Subsurface_Scale=.05,Coat_Weight=.3,Coat_Roughness=.4)
    az=an.new('ShaderNodeTexNoise'); az.inputs['Scale'].default_value=18; az.inputs['Detail'].default_value=8; acr=an.new('ShaderNodeValToRGB'); acr.color_ramp.elements[0].color=(.16,.15,.13,1); acr.color_ramp.elements[1].color=(.66,.60,.48,1); az.inputs['Scale'].default_value=7
    al.new(az.outputs[0],acr.inputs[0]); GOLD=an.new('ShaderNodeMix'); GOLD.data_type='RGBA'; al.new(acr.outputs[0],GOLD.inputs[6]); GOLD.inputs[7].default_value=(.85,.58,.18,1); al.new(GOLD.outputs[2],ap.inputs['Base Color'])
    ab=an.new('ShaderNodeBump'); ab.inputs[0].default_value=.5; al.new(az.outputs[0],ab.inputs['Height']); al.new(ab.outputs[0],ap.inputs['Normal'])
    ap.inputs['Emission Color'].default_value=(1,.62,.20,1)
    avo=an.new('ShaderNodeTexNoise'); avo.inputs['Scale'].default_value=4.5; avo.inputs['Detail'].default_value=10; avo.inputs['Distortion'].default_value=2.5; avr=an.new('ShaderNodeMapRange'); avr.inputs[1].default_value=.56; avr.inputs[2].default_value=.64; avr.inputs[3].default_value=.08; avr.inputs[4].default_value=1
    al.new(avo.outputs[0],avr.inputs[0]); aem=an.new('ShaderNodeMath'); aem.operation='MULTIPLY'; AE=aem.inputs[1]; al.new(avr.outputs[0],aem.inputs[0]); al.new(aem.outputs[0],ap.inputs['Emission Strength'])
    lv,lf=ico(4); lv=np.asarray(lv); DIRS=R.normal(size=(9,3)); DIRS/=np.linalg.norm(DIRS,axis=1)[:,None]; FR=R.uniform(1.5,7,9); PH=R.uniform(0,TAU,9); AM=.16/FR**.6
    nn=sum(AM[k]*np.sin(FR[k]*(lv@DIRS[k])+PH[k]) for k in range(9)); lv=lv*(1+nn[:,None]+R.normal(0,.006,(len(lv),1)))*[.11,.085,.06]
    lump=mesh(s,'lump',lv,lf,am,True); lump.data.polygons.foreach_set('use_smooth',[True]*len(lump.data.polygons))
    glow=bpy.data.lights.new('glow','POINT'); glow.color=(1,.62,.25); glow.shadow_soft_size=.08; go=bpy.data.objects.new('glow',glow); s.collection.objects.link(go)
    # saffron threads floating by
    saf=principled('saffron',Base_Color=(.70,.08,.02,1),Roughness=.5,Subsurface_Weight=.5,Subsurface_Scale=.004,Emission_Color=(1,.3,.05,1),Emission_Strength=.15)[0]
    NS=36; SS=dict(c=np.stack([R.uniform(-.6,.6,NS),REST[1]+R.uniform(-.7,.5,NS),FLOOR+R.uniform(.05,.6,NS)],1),a=R.uniform(0,TAU,NS),b=R.uniform(-.6,.6,NS),sp=R.uniform(.5,1.4,NS),L=R.uniform(.025,.04,NS))
    NSEG=7; NV=6; threads=mesh(s,'saffron',np.zeros((NS*NSEG*NV,3)),[(k*NSEG*NV+i*NV+j,k*NSEG*NV+i*NV+(j+1)%NV,k*NSEG*NV+(i+1)*NV+(j+1)%NV,k*NSEG*NV+(i+1)*NV+j) for k in range(NS) for i in range(NSEG-1) for j in range(NV)],saf,True)
    ring=np.array([(math.cos(TAU*j/NV),math.sin(TAU*j/NV)) for j in range(NV)])
    # marine snow for depth
    snow=principled('snow',Base_Color=(.8,.85,.9,1),Roughness=1,Emission_Color=(.7,.85,1,1),Emission_Strength=.3)[0]; NN=700; sv,sf=ico(0)
    SN=np.stack([R.uniform(-1.5,1.5,NN),R.uniform(-.5,5,NN),R.uniform(FLOOR,-.25,NN)],1); NN=NN; SNs=R.uniform(.002,.005,NN)
    flakes=mesh(s,'flakes',np.zeros((NN*len(sv),3)),[tuple(i*len(sv)+q for q in f) for i in range(NN) for f in sf],snow,True)
    # light shafts from the surface: soft glowing volumes, fading with depth
    gm,gn,gl=mat('shaft'); gn.clear(); go_=gn.new('ShaderNodeOutputMaterial'); ge=gn.new('ShaderNodeEmission'); gtc=gn.new('ShaderNodeTexCoord'); gsep=gn.new('ShaderNodeSeparateXYZ'); gl.new(gtc.outputs['Generated'],gsep.inputs[0])
    gpw=gn.new('ShaderNodeMath'); gpw.operation='POWER'; gpw.inputs[1].default_value=2.2; gl.new(gsep.outputs[2],gpw.inputs[0]); gmul=gn.new('ShaderNodeMath'); gmul.operation='MULTIPLY'; SH=gmul.inputs[1]; gl.new(gpw.outputs[0],gmul.inputs[0])
    gl.new(gmul.outputs[0],ge.inputs['Strength']); SHC=ge.inputs['Color']; SHC.default_value=(.75,.92,1,1); gl.new(ge.outputs[0],go_.inputs['Volume'])
    shafts=[]
    for k in range(9):
        x0=R.uniform(-2.2,2.2); y0=R.uniform(1,6.5); r=R.uniform(.06,.22); v_,f_=lathe([(0,0),(r*1.6,0),(r,1),(0,1)],12)
        o=mesh(s,'shaft',np.asarray(v_)*[1,1,-FLOOR-.25]+[0,0,FLOOR],f_,gm,True); o.location=(x0,y0,0); o.rotation_euler=(.22,.10,0); shafts.append(o)
    # the sun, which turns through the seasons while the lump drifts
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.02; so_=bpy.data.objects.new('sun',sun); s.collection.objects.link(so_)
    cm=cam(s,(0,-1,.6),(0,4,0),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.01; c.clip_end=120
    # the lump: falls in the first part, drifts on the currents while time runs, settles on the sand
    LT=[.0,.18,.30,.42,.52,.62,1]; LP=np.array([(0,1.6,-.5),(.10,1.7,-1.2),(-.15,1.85,-2.3),(.25,2.0,-3.5),(-.10,2.10,-4.8),(REST[0],REST[1],REST[2]),(REST[0],REST[1],REST[2])])
    fLP=PI(LT,LP)
    def lumpat(p): return fLP(min(p,1.0))
    WPT=[0,.10,.18,.26,.38,.50,.62,.74,.86,1]
    def campos(p):
        L=lumpat(p)
        if p<.10: return np.array([0,-.6+2.4*p,.55-3.5*p]),np.array([0,4,-.2])
        if p<.18: u=(p-.10)/.08; return np.array([0,-.36+.5*u,.20-.55*u]),np.array([0,3,-.2-.6*u])
        return None,None
    WP=[(0,(0,-.8,.50),(0,5,-.55)),(.10,(0,-.25,.12),(0,4,-.25)),(.16,(0,.05,-.30),(0,2.5,-.80)),(.26,(.35,.85,-1.45),None),(.38,(-.45,1.15,-2.65),None),(.50,(.40,1.45,-4.05),None),
        (.62,(-.25,1.62,-5.55),None),(.74,(.18,1.72,-5.78),None),(.86,(-.12,1.80,-5.84),None),(1,(-.05,1.76,-5.80),None)]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); fP=PI(T,P_)
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i/(B-1)
        om.time=2+tt*20
        L=lumpat(p); lump.location=tuple(L); lump.rotation_euler=(p*2.2,p*1.3,p*3.1) if p<.62 else (.62*2.2,.62*1.3,.62*3.1)
        lo=fP(p); look=None
        for (t0,_,lk),(t1,_,lk2) in zip(WP[:-1],WP[1:]):
            if t0<=p<=t1:
                a=lk if lk is not None else L; b=lk2 if lk2 is not None else L; u=(p-t0)/(t1-t0); u=u*u*(3-2*u); look=np.array(a)*(1-u)+np.array(b)*u
        if look is None: look=L
        if p>.62: look=look+np.array([0,0,.015*float(sst(.62,1,p))])
        cm.location=tuple(lo); d=look-lo; cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=float(np.linalg.norm(d)); c.dof.aperture_fstop=2.8 if p>.25 else 6
        # the seasons: while the lump drifts (.26-.58) the sun swings and the light runs through many days
        ru=float(sst(.26,.58,p)); days=ru*14
        el=math.radians(22+22*math.sin(days*TAU*.5)*ru); az=math.radians(8+40*math.sin(days*TAU*.25)*ru)
        so_.rotation_euler=Vector((-math.cos(el)*math.sin(az),-math.cos(el)*math.cos(az),-math.sin(el))).to_track_quat('-Z','Y').to_euler()
        day=1-.55*ru*(1-ru)*4*(.5+.5*math.cos(days*TAU)); sun.energy=6.0*day; season=.5+.5*math.sin(days*TAU/3.5)
        sun.color=tuple(np.array([1,.96,.88])*(1-season*ru*.6)+np.array([.85,.92,1])*season*ru*.6)
        g=float(sst(.58,.74,p)); AE.default_value=1.6*g; GOLD.inputs[0].default_value=.6*g; go.location=tuple(L+[0,-.10,.16]); glow.energy=4*g
        SH.default_value=.16*(1-.6*g); SHC.default_value=(*(np.array([.75,.92,1])*(1-g)+np.array([1,.80,.45])*g),1); VS.default_value=.035+.03*g
        wbg.inputs[0].default_value=(*(np.array([.55,.70,.90])*(1-g)+np.array([.95,.78,.50])*g),1)
        for k,o in enumerate(shafts): o.location.x+= 0; o.rotation_euler=(.22+.04*math.sin(tt*3+k),.10+.05*math.cos(tt*2+k),0)
        # saffron: drifting slowly round the resting lump
        sa=float(sst(.62,.72,p)); V=np.zeros((NS,NSEG,NV,3))
        for k in range(NS):
            ph=SS['a'][k]+tt*SS['sp'][k]*2; cc=SS['c'][k]+np.array([.15*math.sin(ph),.12*math.cos(ph*.8),.05*math.sin(ph*1.3)-.05*tt])
            d=np.array([math.cos(ph),math.sin(ph),.3*math.sin(ph*2)]); d/=np.linalg.norm(d); bend=np.cross(d,[0,0,1]); bend/=np.linalg.norm(bend)+1e-9
            for i_ in range(NSEG):
                u=i_/(NSEG-1)-.5; q=cc+d*u*SS['L'][k]+bend*.006*math.sin(u*3+ph); r=.0009*(1+.8*(u+.5))*sa
                a_=np.cross(d,bend); V[k,i_]=q+r*(ring[:,0:1]*bend+ring[:,1:2]*a_)
        threads.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); threads.data.update()
        pos=SN+np.array([0,0,1])*(-.25*tt)+np.stack([.05*np.sin(tt*3+SN[:,1]),.05*np.cos(tt*2+SN[:,0]),np.zeros(NN)],1)
        flakes.data.vertices.foreach_set('co',(sv[None]*SNs[:,None,None]+pos[:,None]).astype(np.float32).ravel()); flakes.data.update()
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'am_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_ambar'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
