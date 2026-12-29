# .Wayback (Dekito agreed, 29 Dec 2026, from his own photos of the post): night, an empty wet road under an overpass, sodium
# lamps, red flare smoke glowing above the bridge, a road sign whose arrow points back; the camera goes on towards the red,
# away from the arrow; a flare burning on the asphalt, overripe cherries crushed beside it, pale almond petals falling
# through red smoke; a crowd as faceless black silhouettes only, arms raised, flares held up, seen under an old wooden beam
# and a blank banner (no club name, no logo); the flares die, embers, an animal's eyes for a moment in the dark corner by
# the old wood; the crowd is gone, the road is empty, the arrow still points back; then cream (waybackpost.py).
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))

def tube(path,rad,nv=8):
    V=[]; n=len(path)
    for i,c in enumerate(path):
        c=np.asarray(c,float); d=np.asarray(path[min(i+1,n-1)],float)-np.asarray(path[max(i-1,0)],float); d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(n-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(n-1) for j in range(nv)]
def box(c,sz):
    c=np.asarray(c,float); h=np.asarray(sz,float)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
class Acc:
    def __init__(s): s.V=[]; s.F=[]
    def add(s,v,f): b=len(s.V); s.V+=list(map(tuple,np.asarray(v,float))); s.F+=[tuple(b+q for q in x) for x in f]
    def make(s,sc,name,m,smooth=True): return mesh(sc,name,s.V,s.F,m,smooth)
def emis(name,col,strength):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); e.inputs['Color'].default_value=(*col,1); e.inputs['Strength'].default_value=strength; l.new(e.outputs[0],o.inputs['Surface']); return m,e.inputs['Strength']
def point(s,name,loc,col,energy,rad=.1):
    L=bpy.data.lights.new(name,'POINT'); L.color=col; L.energy=energy; L.shadow_soft_size=rad; o=bpy.data.objects.new(name,L); s.collection.objects.link(o); o.location=loc; return L

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=3; s.cycles.volume_max_steps=72; s.view_settings.exposure=-.2
    R=np.random.default_rng(29); s.world.node_tree.nodes['Background'].inputs[0].default_value=(.006,.007,.014,1)
    # the road: wet asphalt (puddles shine), lane dashes, a zebra crossing, kerbs and pavements
    am,ap,an,al=principled('asphalt',Base_Color=(.022,.022,.025,1))
    nz=an.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.9; nz.inputs['Detail'].default_value=8; rr_=an.new('ShaderNodeMapRange'); rr_.inputs[1].default_value=.42; rr_.inputs[2].default_value=.62; rr_.inputs[3].default_value=.05; rr_.inputs[4].default_value=.55
    al.new(nz.outputs[0],rr_.inputs[0]); al.new(rr_.outputs[0],ap.inputs['Roughness'])
    gz=an.new('ShaderNodeTexNoise'); gz.inputs['Scale'].default_value=60; gz.inputs['Detail'].default_value=4; bm=an.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.12; al.new(gz.outputs[0],bm.inputs['Height']); al.new(bm.outputs[0],ap.inputs['Normal'])
    mesh(s,'road',[(-40,-30,0),(40,-30,0),(40,60,0),(-40,60,0)],[(0,1,2,3)],am,False)
    paint=principled('paint',Base_Color=(.42,.42,.38,1),Roughness=.5)[0]; P_=Acc()
    for y in np.arange(-12,40,3.2): P_.add(*box((0,y,.004),(.12,1.6,.008)))
    for x in np.arange(-3.6,3.7,.8): P_.add(*box((x,-4.6,.004),(.42,2.2,.008)))
    P_.make(s,'paint',paint,False)
    conc=principled('concrete',Base_Color=(.05,.05,.052,1),Roughness=.85)[0]; C_=Acc()
    for sx in (-1,1): C_.add(*box((sx*6.5,15,.08),(4.4,90,.16)))
    # the overpass: deck, pillars, a railing; small warm lamps along it
    for x in (-5.6,5.6,-15,15): C_.add(*box((x,9.2,2.3),(.9,1.4,4.6)))
    C_.add(*box((0,9.2,5.0),(70,2.8,.8))); C_.add(*box((0,8.0,5.62),(70,.12,.45))); C_.add(*box((0,10.4,5.62),(70,.12,.45)))
    C_.add(*box((0,27.5,3.0),(24,1.0,6.0)))                              # houses closing the far end of the lot
    C_.make(s,'concrete',conc,False)
    bulb,_=emis('bulb',(1,.62,.3),18); BU=Acc(); bv,bf=ico(2)
    for x in np.arange(-12,13,3): BU.add(bv*.07+[x,8.05,5.9],bf)
    # sodium street lamps
    pole=principled('pole',Base_Color=(.03,.03,.03,1),Metallic=.6,Roughness=.4)[0]; PO=Acc(); lamps=[]
    for (x,y) in ((-4.7,-9),(4.7,-2),(-4.7,4),(4.7,15),(-4.7,23)):
        sx=1 if x>0 else -1; PO.add(*tube([(x,y,0),(x,y,6.2),(x-sx*1.2,y,6.5)],.06,8)); BU.add(bv*[.22,.12,.07]+[x-sx*1.3,y,6.42],bf)
        lamps.append(point(s,'sodium',(x-sx*1.3,y,6.2),(1,.55,.22),260,.15))
    # the sign: a blue disc on a pole, its white arrow pointing back; a second one at the far end
    blue=principled('sign',Base_Color=(.02,.09,.42,1),Roughness=.35,Emission_Color=(.02,.09,.42,1),Emission_Strength=.15)[0]; white=principled('arrow',Base_Color=(.8,.8,.78,1),Roughness=.4,Emission_Color=(.8,.8,.78,1),Emission_Strength=.08)[0]
    SB=Acc(); SW=Acc()
    for (x,y) in ((-3.0,1.5),(-3.9,22.0)):
        PO.add(*tube([(x,y,0),(x,y,2.5)],.035,8)); dv,df=lathe([(0,0),(.34,0),(.34,.015),(0,.015)],32); dv=np.asarray(dv)[:,[0,2,1]]; SB.add(dv+[x,y-.06,2.5],df)
        av=[(-.22,0,0),(-.04,0,.15),(-.04,0,.06),(.2,0,.06),(.2,0,-.06),(-.04,0,-.06),(-.04,0,-.15)]; SW.add(np.asarray(av)+[x,y-.075,2.5],[(0,1,2,5,6),(2,3,4,5)])
    SB.make(s,'sign',blue,True); SW.make(s,'arrow',white,False); PO.make(s,'poles',pole,True); BU.make(s,'bulbs',bulb,True)
    # wires across the road, a string of bulbs over the lot
    wire=principled('wire',Base_Color=(.01,.01,.01,1))[0]; WI=Acc(); SL=Acc()
    for y,z in ((2.0,7.2),(18.0,6.8)): WI.add(*tube([(x,y,z-.6*math.cos(x/10)) for x in np.linspace(-14,14,30)],.012,5))
    pts=[(x,12.4,3.7-.5*math.cos(x/4.5)) for x in np.linspace(-6,6,30)]; WI.add(*tube(pts,.008,5))
    for x in np.linspace(-5.5,5.5,9): SL.add(bv*[.045,.045,.06]+[x,12.4,3.7-.5*math.cos(x/4.5)-.12],bf)
    WI.make(s,'wires',wire,True); sl,SLS=emis('stringbulbs',(1,.7,.35),14); SL.make(s,'stringbulbs',sl,True)
    # trees at the sides, dark
    leaf=principled('leaves',Base_Color=(.008,.014,.008,1),Roughness=.8)[0]; TR=Acc(); tv,tf=ico(2)
    for k in range(26):
        sx=R.choice([-1,1]); x=sx*R.uniform(7.5,11); y=R.uniform(-14,30); z=R.uniform(2.5,4.5)
        for j in range(5): TR.add(tv*R.uniform(.8,1.6)+[x+R.normal(0,.8),y+R.normal(0,.8),z+R.normal(0,.6)],tf)
    TR.make(s,'trees',leaf,True)
    # under the bridge: a flare dropped on the asphalt, still burning; overripe cherries crushed beside it, dark juice
    fl,FLE=emis('flare',(1,.42,.2),60); FLm=Acc(); FLm.add(*tube([(1.55,10.05,.03),(1.85,10.35,.03)],.025,10));
    tip=Acc(); tip.add(bv*.035+[1.55,10.05,.035],bf)
    case=principled('case',Base_Color=(.25,.02,.02,1),Roughness=.5)[0]; FLm.make(s,'flarecase',case,True); tip.make(s,'flaretip',fl,True)
    ground_flare=point(s,'groundflare',(1.5,10.0,.12),(1,.13,.06),90,.05)
    ch=principled('cherry',Base_Color=(.16,.005,.012,1),Roughness=.12,Coat_Weight=.8,Coat_Roughness=.05)[0]; CH=Acc(); ST=Acc(); cv,cf=ico(3)
    for k in range(26):
        x=R.uniform(.55,1.35); y=R.uniform(9.35,9.95); r=R.uniform(.026,.034); squash=1 if R.random()>.3 else .35
        CH.add(cv*[r*(1+.3*(1-squash)),r*(1+.3*(1-squash)),r*squash]+[x,y,r*squash],cf)
        if squash==1 and R.random()>.4: a=R.uniform(0,TAU); ST.add(*tube([(x,y,2*r),(x+.012*math.cos(a),y+.012*math.sin(a),2*r+.025),(x+.03*math.cos(a),y+.03*math.sin(a),2*r+.04)],.0025,5))
    CH.make(s,'cherries',ch,True); ST.make(s,'stems',principled('stem',Base_Color=(.05,.03,.01,1))[0],True)
    juice=principled('juice',Base_Color=(.05,.0,.005,1),Roughness=.02,Coat_Weight=1)[0]; JU=Acc()
    for k in range(6): jv,jf=lathe([(0,.0012),(R.uniform(.05,.12),.0012),(0,.0014)],24); JU.add(np.asarray(jv)*[1,R.uniform(.6,1),1]+[R.uniform(.6,1.3),R.uniform(9.4,9.9),0],jf)
    JU.make(s,'juice',juice,True)
    # pale almond petals falling through the red smoke (moved each frame)
    pm=principled('petal',Base_Color=(.95,.86,.86,1),Roughness=.5,Subsurface_Weight=.2,Emission_Color=(1,.9,.9,1),Emission_Strength=.04)[0]
    NP=340; pv0=(np.array([(0,0,0),(.012,.004,0),(.02,.0,0),(.026,-.006,0),(.02,-.012,0),(.01,-.012,0)])-[.013,-.004,0])*2.2; pf0=[(0,1,2,3,4,5)]
    PA=Acc()
    for k in range(NP): PA.add(pv0,pf0)
    petals=PA.make(s,'petals',pm,False)
    PP=np.c_[R.uniform(-.3,2.0,NP),R.uniform(10.0,12.4,NP),R.uniform(.4,4.2,NP)]; PR=R.uniform(0,TAU,(NP,3)); PSP=R.uniform(.6,1.3,NP)
    # the old wooden frame of a stall: two posts and a beam; a blank pale banner hanging from it (no words, no logo)
    wood=principled('oldwood',Base_Color=(.035,.02,.012,1),Roughness=.75)[0]; WO=Acc()
    for x in (-3.3,3.3): WO.add(*box((x,11.6,1.45),(.16,.16,2.9)))
    WO.add(*box((0,11.6,2.95),(7.2,.2,.22))); WO.add(*box((-2.2,11.6,2.72),(2.4,.12,.1)))
    WO.make(s,'oldwood',wood,False)
    ban=principled('banner',Base_Color=(.16,.24,.42,1),Roughness=.9,Sheen_Weight=.3)[0]; BA=Acc(); bvv=[];bff=[]
    nx,nz_=24,10
    for j in range(nz_+1):
        for i in range(nx+1): u=i/nx; v=j/nz_; bvv.append((.5+2.6*u,11.68+.04*math.sin(u*9+v*2),2.82-1.5*v+.05*math.sin(u*5)*v))
    bff=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(nz_) for i in range(nx)]
    mesh(s,'banner',bvv,bff,ban,True)
    # the crowd: faceless black silhouettes only, backs to us, some arms raised; four hold flares up
    fig,_fp,fgn,fgl=principled('figure',Base_Color=(.0015,.0015,.002,1),Roughness=1,Specular_IOR_Level=0); FG=Acc(); hv,hf=ico(2)
    fgo=fgn['Material Output']; fgm=fgn.new('ShaderNodeMixShader'); fgt=fgn.new('ShaderNodeBsdfTransparent'); fgl.new(fgt.outputs[0],fgm.inputs[1]); fgl.new(_fp.outputs[0],fgm.inputs[2]); fgl.new(fgm.outputs[0],fgo.inputs['Surface']); CA=fgm.inputs[0]
    flares=[]; spots=[]
    while len(spots)<74:
        x=R.uniform(-5.8,5.8); y=R.uniform(13.0,20.5)
        if all((x-a)**2+(y-b)**2>.36 for a,b in spots): spots.append((x,y))
    holders={3,11,22,37}
    for k,(x,y) in enumerate(spots):
        h=R.uniform(1.6,1.82); c=np.array([x,y,0]); sw=R.uniform(.9,1.1)
        v_,f_=lathe([(0,0),(.17,0),(.16,.45*h),(.19*sw,.72*h),(.21*sw,.8*h),(.1,.84*h),(.06,.86*h),(0,.86*h)],18); FG.add(np.asarray(v_)*[1,.62,1]+c,f_)
        FG.add(hv*[.1,.11,.125]+c+[0,0,.93*h],hf)
        if k in holders or R.random()<.3:
            sd=R.choice([-1,1]); top=c+[sd*R.uniform(.12,.3),R.uniform(-.1,.1),h*R.uniform(1.12,1.25)]
            FG.add(*tube([c+[sd*.19,0,.8*h],c+[sd*.24,0,.98*h],top],.045,7))
            if k in holders: flares.append(top)
    FG.make(s,'crowd',fig,True); crowd=bpy.data.objects['crowd']
    HF=Acc(); flight=[]
    for t in flares: HF.add(*tube([t,t+[0,0,.22]],.02,8)); flight.append((point(s,'flare',tuple(t+[0,0,.3]),(1,.11,.05),520,.08),R.uniform(0,6)))
    hfo=HF.make(s,'heldflares',fl,True)
    deck=[(point(s,'deckflare',(x,9.6,6.1),(1,.12,.06),700,.2),R.uniform(0,6)) for x in (-7,-1.5,4.5,10)]
    # embers rising once the flares die (moved each frame)
    em,EME=emis('ember',(1,.38,.1),16); NE=120; EA=Acc(); ev,ef=ico(1)
    for k in range(NE): EA.add(ev*.012,ef)
    embers=EA.make(s,'embers',em,True); EP=np.c_[R.uniform(-4,4,NE),R.uniform(11.8,17,NE),R.uniform(0,1.4,NE)]; ES=R.uniform(.5,1.4,NE); EV=np.asarray(ev)*.012
    # an animal's eyes in the dark corner behind the old post, for a moment (no animal is drawn)
    ey,EYE=emis('eyes',(.85,1,.35),0); EY=Acc()
    for dx in (-.045,.045): EY.add(hv*[.012,.008,.009]+[-3.85+dx,12.95,.52],hf)
    EY.make(s,'eyes',ey,True)
    # the red smoke: a big billowing volume over the bridge and the lot, lit by the flares
    km,kn,kl=mat('smoke'); kn.clear(); ko=kn.new('ShaderNodeOutputMaterial'); kv=kn.new('ShaderNodeVolumePrincipled'); kv.inputs['Color'].default_value=(.95,.88,.86,1); kl.new(kv.outputs[0],ko.inputs['Volume'])
    ktc=kn.new('ShaderNodeTexCoord'); kmp=kn.new('ShaderNodeMapping'); KOFF=kmp.inputs['Location']; kl.new(ktc.outputs['Object'],kmp.inputs[0]); knz=kn.new('ShaderNodeTexNoise'); knz.inputs['Scale'].default_value=.22; knz.inputs['Detail'].default_value=5; knz.inputs['Distortion'].default_value=.6; kl.new(kmp.outputs[0],knz.inputs['Vector'])
    kgr=kn.new('ShaderNodeMapRange'); kgr.inputs[1].default_value=.38; kgr.inputs[2].default_value=.72; kl.new(knz.outputs[0],kgr.inputs[0])
    ksp=kn.new('ShaderNodeSeparateXYZ'); kl.new(ktc.outputs['Object'],ksp.inputs[0]); kz=kn.new('ShaderNodeMapRange'); kz.inputs[1].default_value=-7; kz.inputs[2].default_value=7; kz.inputs[3].default_value=1; kz.inputs[4].default_value=.35; kl.new(ksp.outputs[2],kz.inputs[0])
    km1=kn.new('ShaderNodeMath'); km1.operation='MULTIPLY'; kl.new(kgr.outputs[0],km1.inputs[0]); kl.new(kz.outputs[0],km1.inputs[1]); kdm=kn.new('ShaderNodeMath'); kdm.operation='MULTIPLY'; KD=kdm.inputs[1]; kl.new(km1.outputs[0],kdm.inputs[0]); kl.new(kdm.outputs[0],kv.inputs['Density'])
    v_,f_=box((0,17,7),(34,21,14)); mesh(s,'smoke',v_,f_,km,False)
    moon=bpy.data.lights.new('moon','SUN'); moon.angle=.03; moon.color=(.55,.65,1); moon.energy=.12; mo=bpy.data.objects.new('moon',moon); s.collection.objects.link(mo); mo.rotation_euler=Vector((.3,.5,-1)).to_track_quat('-Z','Y').to_euler()
    cm=cam(s,(0,-7,1),(0,8,3.5),40 if WIDE else 30,4,1); c=cm.data; c.clip_start=.01; c.clip_end=120
    WP=[(0,(0,-7.5,1.0),(-1.5,8,3.4)),(.12,(-.8,-4.4,1.1),(-2.9,1.5,2.1)),(.20,(-1.5,-1.4,1.25),(-2.7,1.6,2.25)),(.28,(.2,4.2,.85),(1.1,10,.9)),
        (.35,(.82,8.95,.2),(1.02,9.68,.0)),(.41,(.88,9.25,.32),(1.25,10.25,.18)),(.48,(.6,9.85,.95),(.9,12.5,1.5)),(.56,(.2,10.4,1.5),(.5,16,2.0)),
        (.63,(0,11.0,2.0),(.3,17,2.2)),(.70,(-1.6,11.3,1.15),(-3.4,12.7,.65)),(.77,(-2.4,11.9,.8),(-3.8,12.9,.52)),(.84,(-1.2,12.6,1.25),(-2.6,22,1.6)),(1,(-.9,14.2,1.2),(-3.0,22.5,1.7))]
    T=[w_[0] for w_ in WP]; fL=PI(T,np.array([w_[1] for w_ in WP])); fK=PI(T,np.array([w_[2] for w_ in WP]))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i
        lo=fL(p); look=fK(p); cm.location=tuple(lo); d=look-lo; cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=float(np.linalg.norm(d)); c.dof.aperture_fstop=2.2 if .3<p<.45 else 4
        die=1-float(sst(.64,.78,p)); fk=lambda ph: .8+.2*math.sin(i*2.3+ph)+.08*math.sin(i*5.1+ph*2)
        for L_,ph in flight: L_.energy=520*die*fk(ph)
        for L_,ph in deck: L_.energy=700*(1-.85*float(sst(.62,.8,p)))*fk(ph)
        ground_flare.energy=90*fk(1)*(1-float(sst(.5,.66,p))); FLE.default_value=60*(1-float(sst(.5,.66,p)))+.5
        hfo.hide_render=die<.05 or p<.1; ca=float(sst(.1,.26,p))*(1-float(sst(.72,.8,p))); CA.default_value=ca; crowd.hide_render= ca<=0
        KD.default_value=.05+.13*float(sst(.0,.5,p))-.12*float(sst(.7,.9,p)); KOFF.default_value=(.0,-.2*p,-1.4*p)
        SLS.default_value=14*(1-.7*float(sst(.66,.8,p)))
        # petals
        vis=float(sst(.36,.40,p))*(1-float(sst(.56,.6,p))); petals.hide_render=vis<=0
        if vis>0:
            q=(p-.36)*B; pos=PP.copy(); pos[:,2]=(PP[:,2]-.018*q*PSP)%4.2+.05; pos[:,0]+=.25*np.sin(q*.05*PSP+PR[:,0]); ang=PR+q*.06*PSP[:,None]
            V=[]
            for k in range(NP):
                a,b,g=ang[k]; Rm=np.array(Euler((a,b,g)).to_matrix()); V.append(pv0@Rm.T+pos[k])
            setv(petals,np.concatenate(V))
        # embers
        ev_=float(sst(.6,.66,p))*(1-float(sst(.84,.9,p))); embers.hide_render=ev_<=0
        if ev_>0:
            q=(p-.6)*B; pos=EP.copy(); pos[:,2]=(EP[:,2]+.03*q*ES)%3.2; pos[:,0]+=.2*np.sin(q*.08*ES+EP[:,1]); EME.default_value=16*ev_
            setv(embers,(EV[None]+pos[:,None]).reshape(-1,3))
        # the eyes: open for a moment, one blink
        e=float(sst(.70,.72,p))*(1-float(sst(.775,.79,p))); EYE.default_value=7*e*(0 if .742<p<.748 else 1)
    return s,at

from mathutils import Euler
if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'wb_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_wayback'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
