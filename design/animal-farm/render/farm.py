# Animal Farm (Dekito agreed, 26 Dec 2026): a misty morning, the camera low over muddy ground and wet grass, a wooden
# fence, heaps of hay, the pens; chickens and the shadows of livestock passing briefly, feathers and straw in the air; then
# warm light on an old leather saddle on the stable wall. The cream and the bottle (cut from his photo) are added in farmpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
WALLX=3.0; SADDLE=np.array([WALLX-.25,.15,.62])

def tube(path,rad,nv=8):
    V=[]
    for i,c in enumerate(path):
        c=np.asarray(c,float); d=np.asarray(path[min(i+1,len(path)-1)],float)-np.asarray(path[max(i-1,0)],float); d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(len(path)-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(len(path)-1) for j in range(nv)]
def box(c,sz):
    c=np.asarray(c); h=np.asarray(sz)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=4; s.cycles.volume_max_steps=64; s.view_settings.exposure=-.1
    R=np.random.default_rng(61); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.55,.57,.56,1)
    # the ground: mud with wet glossy puddles, grass in tufts
    gm,gp,gn,gl=principled('mud',Roughness=.8)
    gz=gn.new('ShaderNodeTexNoise'); gz.inputs['Scale'].default_value=3; gz.inputs['Detail'].default_value=6; gr=gn.new('ShaderNodeMapRange'); gr.inputs[1].default_value=.60; gr.inputs[2].default_value=.63; gl.new(gz.outputs[0],gr.inputs[0])
    gc=gn.new('ShaderNodeMix'); gc.data_type='RGBA'; gl.new(gr.outputs[0],gc.inputs[0]); gc.inputs[6].default_value=(.10,.075,.05,1); gc.inputs[7].default_value=(.05,.04,.03,1); gl.new(gc.outputs[2],gp.inputs['Base Color'])
    grr=gn.new('ShaderNodeMapRange'); grr.inputs[3].default_value=.85; grr.inputs[4].default_value=.18; gl.new(gr.outputs[0],grr.inputs[0]); gl.new(grr.outputs[0],gp.inputs['Roughness'])
    gb=gn.new('ShaderNodeBump'); gb.inputs[0].default_value=.6; gz2=gn.new('ShaderNodeTexNoise'); gz2.inputs['Scale'].default_value=40; gz2.inputs['Detail'].default_value=8; gl.new(gz2.outputs[0],gb.inputs['Height']); gl.new(gb.outputs[0],gp.inputs['Normal'])
    gp.inputs['Specular IOR Level'].default_value=.12
    mesh(s,'ground',[(-4,-4,0),(8,-4,0),(8,4,0),(-4,4,0)],[(0,1,2,3)],gm,False)
    grass=principled('grass',Base_Color=(.12,.20,.06,1),Roughness=.5,Subsurface_Weight=.2,Subsurface_Scale=.01)[0]; GV=[];GF=[]
    for k in range(2600):
        x=R.uniform(-1,3.0); y=R.uniform(-.8,1.2)
        if abs(y-.05)<.12 and R.random()<.8: continue           # a muddy path down the middle
        hh=R.uniform(.03,.12); lean=R.normal(0,.35,2); ww=.0025; b=len(GV)
        for i in range(4): u=i/3; GV+=[(x+lean[0]*hh*u*u-ww*(1-u),y+lean[1]*hh*u*u,hh*u),(x+lean[0]*hh*u*u+ww*(1-u),y+lean[1]*hh*u*u,hh*u)]
        GF+=[(b+2*i,b+2*i+1,b+2*i+3,b+2*i+2) for i in range(3)]
    mesh(s,'grass',GV,GF,grass,True)
    # dew on the grass: a few bright glints
    dew=dewmat(); cv,cf=ico(1); DV=[];DF=[]
    for k in range(250):
        c=(R.uniform(-.5,1.5),R.uniform(-.4,.6),R.uniform(.02,.08)); b=len(DV); DV+=list(cv*R.uniform(.002,.004)+c); DF+=[tuple(b+q for q in f) for f in cf]
    mesh(s,'dew',DV,DF,dew,True)
    # the old wooden fence along the path, then the pens
    wm_,wp,wn,wl=principled('wood',Roughness=.75)
    wz=wn.new('ShaderNodeTexNoise'); wz.inputs['Scale'].default_value=6; wz.inputs['Detail'].default_value=8; wmp=wn.new('ShaderNodeMapping'); wmp.inputs['Scale'].default_value=(1,1,12); wtc=wn.new('ShaderNodeTexCoord'); wl.new(wtc.outputs['Object'],wmp.inputs[0]); wl.new(wmp.outputs[0],wz.inputs['Vector'])
    wcr=wn.new('ShaderNodeValToRGB'); wcr.color_ramp.elements[0].color=(.08,.06,.045,1); wcr.color_ramp.elements[1].color=(.30,.25,.19,1); wl.new(wz.outputs[0],wcr.inputs[0]); wl.new(wcr.outputs[0],wp.inputs['Base Color'])
    V=[];F=[]
    def add(vf):
        v_,f_=vf; b=len(V); V.extend(v_); F.extend([tuple(b+q for q in f) for f in f_])
    for x in np.arange(-.6,2.4,.55):
        add(box((x,.45+R.normal(0,.01),.30),(.05,.05,.6)))
        for z in (.22,.46): add(box((x+.275,.45,z+R.normal(0,.01)),(.55,.02,.07)))
    for x in np.arange(1.4,2.8,.6):                      # the pens on the other side: low plank walls
        add(box((x,-.55,.35),(.06,.06,.7)))
        for z in (.12,.26,.40,.54): add(box((x+.3,-.55,z),(.6,.025,.12)))
    add(box((2.6,-.85,.35),(.06,.6,.7)))
    mesh(s,'fence',V,F,wm_,True)
    # heaps of hay
    hay=principled('hay',Base_Color=(.55,.42,.18,1),Roughness=.8)[0]; HV=[];HF=[]
    for (hx,hy,hr) in ((1.0,.85,.30),(1.35,.75,.22),(1.8,-.95,.26)):
        for k in range(700):
            th=R.uniform(0,TAU); rr=hr*math.sqrt(R.uniform(0,1)); z=hr*.8*(1-(rr/hr)**2)**.8*R.uniform(.7,1); a=R.uniform(0,TAU); L=R.uniform(.05,.12); e=R.uniform(-.4,.4)
            c=np.array([hx+rr*math.cos(th),hy+rr*math.sin(th),z]); d=np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)])
            v_,f_=tube([c-d*L/2,c+d*L/2],.0018,3); b=len(HV); HV+=v_; HF+=[tuple(b+q for q in f) for f in f_]
    mesh(s,'hay',HV,HF,hay,True)
    # chickens: simple dark-feathered shapes pecking about, crossing the path for a moment
    hen=principled('hen',Base_Color=(.35,.22,.12,1),Roughness=.7,Sheen_Weight=.4)[0]; comb=principled('comb',Base_Color=(.55,.05,.03,1),Roughness=.5)[0]; beak=principled('beak',Base_Color=(.7,.55,.2,1),Roughness=.5)[0]
    sv,sf=ico(2); hens=[]
    for k,(hx,hy,hd) in enumerate(((2.5,.35,1.2),(2.65,.15,-2.0),(2.4,.55,.4),(2.72,.45,2.6))):
        root=bpy.data.objects.new('hen',None); s.collection.objects.link(root)
        for nm,v,m_,off in (('body',sv*[.11,.07,.08],hen,(0,0,.11)),('head',sv*.035,hen,(.09,0,.20)),('comb',sv*[.02,.006,.02],comb,(.09,0,.24)),('beak',sv*[.02,.008,.008],beak,(.13,0,.20)),('tail',sv*[.04,.02,.06],hen,(-.10,0,.17))):
            o=mesh(s,nm,v,sf,m_,True); o.parent=root; o.location=off
        for lx in (-.02,.02):
            v_,f_=tube([(lx*.2,lx,.06),(lx*.2,lx,0)],.004,5); o=mesh(s,'leg',v_,f_,beak,True); o.parent=root
        hens.append((root,hx,hy,hd,R.uniform(0,6)))
    # the shadow of a cow passing: a flat shape between a low sun and the pen wall, seen only as its shadow
    cow=[(0,0),(.25,.02),(.55,0),(.9,.05),(1.2,.02),(1.35,.08),(1.45,.25),(1.38,.42),(1.30,.50),(1.10,.55),(.8,.62),(.5,.62),(.2,.58),(.08,.75),(-.08,.80),(-.20,.70),(-.18,.58),(-.05,.48),(.02,.30)]
    legs=[(.1,0,-.55),(.25,0,-.55),(1.05,0,-.55),(1.2,0,-.55)]
    CV=[(x*.7,0,z*.7+.40) for x,z in cow]; CF=[tuple(range(len(CV)))]
    cowo=mesh(s,'cow',CV,CF,hen,False); cowo.visible_camera=False; cowo.visible_glossy=False; cowo.visible_diffuse=False
    for lx,_,lz in legs:
        o=mesh(s,'cl',[(lx*.7-.03,0,0),(lx*.7+.03,0,0),(lx*.7+.03,0,.42),(lx*.7-.03,0,.42)],[(0,1,2,3)],hen,False); o.parent=cowo; o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False
    # feathers and straw drifting in the air
    fm=principled('feather',Base_Color=(.75,.68,.58,1),Roughness=.7,Transmission_Weight=.0,Subsurface_Weight=.3,Subsurface_Scale=.003)[0]; NF=160
    FS=dict(x=R.uniform(.8,2.8,NF),y=R.uniform(-.5,.6,NF),z=R.uniform(.05,.7,NF),sp=R.uniform(.5,1.5,NF),a=R.uniform(0,TAU,NF),sz=R.uniform(.008,.022,NF))
    qv=np.array([(-1,-.25,0),(1,-.25,0),(1,.25,0),(-1,.25,0)],float); feathers=mesh(s,'feathers',np.zeros((NF*4,3)),[(4*i,4*i+1,4*i+2,4*i+3) for i in range(NF)],fm,False)
    # the stable: a plank wall, a peg, an old leather saddle in warm light
    V=[];F=[]
    for k in range(18): add(box((WALLX,-1.2+.15*k,.9),(.04,.14,1.8)))
    stab=mesh(s,'stable',V,F,wm_,True)
    lm,lp,ln,ll=principled('leather',Base_Color=(.24,.11,.05,1),Roughness=.5,Coat_Weight=.15,Coat_Roughness=.3,Sheen_Weight=.2)
    lz=ln.new('ShaderNodeTexNoise'); lz.inputs['Scale'].default_value=180; lz.inputs['Detail'].default_value=8; lb=ln.new('ShaderNodeBump'); lb.inputs[0].default_value=.35; lb.inputs[1].default_value=.002; ll.new(lz.outputs[0],lb.inputs['Height']); ll.new(lb.outputs[0],lp.inputs['Normal'])
    lcr=ln.new('ShaderNodeValToRGB'); lcr.color_ramp.elements[0].color=(.035,.018,.009,1); lcr.color_ramp.elements[1].color=(.11,.055,.025,1); lz2=ln.new('ShaderNodeTexNoise'); lz2.inputs['Scale'].default_value=6; ll.new(lz2.outputs[0],lcr.inputs[0]); ll.new(lcr.outputs[0],lp.inputs['Base Color'])
    def seat(u,v):   # the saddle over a rack, its length along x away from the wall, draped across y
        a=(v*2-1)*1.25; h=.07*math.exp(-((u-.04)/.13)**2)+.06*math.exp(-((u-.93)/.07)**2)+.015*(2*u-1)**2
        return np.array([WALLX-.04-.44*u, SADDLE[1]+.17*math.sin(a)/math.sin(1.25), SADDLE[2]+h-.11*(1-math.cos(a))/(1-math.cos(1.25))])
    V2=[seat(i/31,j/19) for i in range(32) for j in range(20)]; F2=[(i*20+j,i*20+j+1,(i+1)*20+j+1,(i+1)*20+j) for i in range(31) for j in range(19)]
    sd=mesh(s,'saddle',V2,F2,lm,True); m=sd.modifiers.new('t','SOLIDIFY'); m.thickness=.012
    for side in (-1,1):
        def fen(u,v,side=side): x=WALLX-.10-.26*u+.04*v; return np.array([x, SADDLE[1]+side*(.175+.01*v), SADDLE[2]-.09-.34*v+.02*math.sin(u*3)])
        V3=[fen(i/7,j/9) for i in range(8) for j in range(10)]; o=mesh(s,'fender',V3,[(i*10+j,i*10+j+1,(i+1)*10+j+1,(i+1)*10+j) for i in range(7) for j in range(9)],lm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.008
        sx=WALLX-.30; v_,f_=tube([(sx,SADDLE[1]+side*.19,SADDLE[2]-.10),(sx,SADDLE[1]+side*.19,SADDLE[2]-.50)],.006,6); mesh(s,'strap',v_,f_,lm,True)
        ring=[(sx+.05*math.sin(t),SADDLE[1]+side*.19,SADDLE[2]-.55+.05*math.cos(t)) for t in np.linspace(0,TAU,25)]; v_,f_=tube(ring,.006,6); mesh(s,'stirrup',v_,f_,principled('irn',Base_Color=(.25,.22,.2,1),Metallic=1,Roughness=.45)[0],True)
    iron=principled('iron',Base_Color=(.3,.28,.25,1),Metallic=1,Roughness=.4)[0]; v_,f_=tube([(WALLX-.02,.15,.60),(WALLX-.46,.15,.60)],.014,8); mesh(s,'peg',v_,f_,iron,True)
    # mist: a low thin volume over the yard
    mm,mn,ml=mat('mist'); mn.clear(); mo_=mn.new('ShaderNodeOutputMaterial'); ms=mn.new('ShaderNodeVolumeScatter'); ms.inputs['Density'].default_value=.25; ms.inputs['Color'].default_value=(.9,.92,.95,1); ml.new(ms.outputs[0],mo_.inputs['Volume'])
    MD=ms.inputs['Density']; v_,f_=box((1.2,0,.55),(6,4,1.3)); mesh(s,'mist',v_,f_,mm,False)
    # light: an overcast morning, a low sun breaking through, and the warm beam on the saddle
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.03; sun.color=(1,.90,.75); so_=bpy.data.objects.new('sun',sun); s.collection.objects.link(so_); so_.rotation_euler=(Vector((-1,-.6,-.12))).to_track_quat('-Z','Y').to_euler()
    so_.rotation_euler=(Vector((.05,-1,-.10))).to_track_quat('-Z','Y').to_euler()
    beam=bpy.data.lights.new('beam','SPOT'); beam.spot_size=.45; beam.spot_blend=.6; beam.color=(1,.78,.52); bo=bpy.data.objects.new('beam',beam); s.collection.objects.link(bo); bo.location=(WALLX-1.0,-.6,1.4); bo.rotation_euler=(Vector(SADDLE)-Vector(bo.location)).to_track_quat('-Z','Y').to_euler()
    cm=cam(s,(0,0,.25),(1,0,.2),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.01
    WP=[(0,(-.6,.05,.18),(.4,.02,.10)),(.14,(.0,.02,.14),(1.0,.08,.12)),(.28,(.55,-.05,.20),(1.2,.5,.20)),(.40,(.95,-.10,.22),(1.6,-.35,.25)),
        (.52,(1.35,.05,.18),(1.9,-.05,.12)),(.62,(1.80,.10,.30),(2.4,-.30,.35)),(.72,(2.25,-.30,.50),(WALLX,.10,.50)),(.82,(2.40,-.50,.62),(SADDLE[0],SADDLE[1],SADDLE[2]-.14)),(1,(2.50,-.36,.66),(SADDLE[0]+.02,SADDLE[1],SADDLE[2]-.10))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=4
        sun.energy=1.0+2.0*float(sst(.2,.6,p)); MD.default_value=.25-.20*float(sst(.4,.8,p)); beam.energy=float(sst(.62,.80,p))*220
        wbg.inputs[0].default_value=(*(np.array([.55,.57,.56])*(1-.4*float(sst(.6,.9,p)))),1)
        for root,hx,hy,hd,ph in hens:      # pecking, and walking a few steps
            stp=(p-.40)*1.2; root.location=(hx+math.cos(hd)*stp*.6,hy+math.sin(hd)*stp*.6,0); root.rotation_euler=(0,.35*max(0,math.sin(tt*2+ph))**4,hd)
        k=float(sst(.42,.62,p)); cowo.location=(.8+1.8*k,.95,0); cowo.hide_render=not (.40<p<.66)
        a=(p*3*FS['sp']+FS['a'])
        pos=np.stack([FS['x']+.15*np.sin(a*2),FS['y']+.1*np.cos(a*1.3),FS['z']+.08*np.sin(a)],1)
        ang=a*3; rot=np.stack([np.cos(ang),np.sin(ang)],1); sz=FS['sz']*float(sst(.38,.48,p))*(1-float(sst(.70,.78,p)))
        v=np.zeros((NF,4,3)); v[:,:,0]=qv[None,:,0]*rot[:,None,0]-qv[None,:,1]*rot[:,None,1]; v[:,:,1]=qv[None,:,0]*rot[:,None,1]+qv[None,:,1]*rot[:,None,0]; v[:,:,2]=qv[None,:,1]*.5
        feathers.data.vertices.foreach_set('co',(v*sz[:,None,None]+pos[:,None]).astype(np.float32).ravel()); feathers.data.update()
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'af_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_farm'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
