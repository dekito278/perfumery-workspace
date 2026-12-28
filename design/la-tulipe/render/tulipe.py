# La tulipe (Dekito agreed, 26 Dec 2026): a cold, silent morning; one pale tulip standing in an empty space, small
# lily-of-the-valley glinting below it; the camera circles slowly; nothing moves but light and dew; then cream (no bottle
# photo of it exists yet; added in tulpost.py once he sends one).
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
CUP=np.array([0,0,.32])

def surface(fn,nu,nv):
    V=[fn(i/(nu-1),j/(nv-1)) for i in range(nu) for j in range(nv)]
    return V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.view_settings.exposure=-.1
    R=np.random.default_rng(41); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.55,.60,.66,1); wbg.inputs[1].default_value=1
    # an empty pale space: a curved floor rising into a wall, no horizon
    cy=principled('cyc',Base_Color=(.62,.66,.70,1),Roughness=.9)[0]
    mesh(s,'floor',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],cy,False)
    # the tulip: a green stem, two broad leaves, a cup of six pale petals
    green=principled('stem',Base_Color=(.20,.32,.16,1),Roughness=.35,Subsurface_Weight=.3,Subsurface_Scale=.01,Coat_Weight=.3)[0]
    leafm=principled('leaf',Base_Color=(.24,.34,.22,1),Roughness=.30,Coat_Weight=.4,Coat_Roughness=.15)[0]
    sp=[(0,0,z) for z in np.linspace(0,CUP[2]+.005,40)]
    def tube(path,rad,nv=10):
        V=[]
        for i,c in enumerate(path):
            r=rad(i/(len(path)-1))
            for j in range(nv): t=TAU*j/nv; V.append(np.asarray(c)+[r*math.cos(t),r*math.sin(t),0])
        return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(len(path)-1) for j in range(nv)]
    v_,f_=tube([(.003*math.sin(z*6),.0,z) for z in np.linspace(0,CUP[2]+.005,40)],lambda u:.0045*(1-.25*u)); mesh(s,'stem',v_,f_,green,True)
    for a,L,Wd in ((.4,.24,.045),(3.5,.20,.040)):
        d=np.array([math.cos(a),math.sin(a),0])
        def lf(u,v,d=d,L=L,Wd=Wd):
            ww=Wd*math.sin(math.pi*min(1,u*1.05))**.6*(1-.4*u); side=np.array([-d[1],d[0],0]); x=(v*2-1)
            return d*(.03*u+.10*u*u)*L*4+np.array([0,0,L*u*(1-.35*u)])+side*ww*x+d*.012*(1-x*x)
        v_,f_=surface(lf,14,7); o=mesh(s,'leaf',v_,f_,leafm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0015
    pm=petalmat('tul',((.78,.85,.70),(.96,.92,.91),(.98,.84,.86)),.38,.30,(1,.85,.85),.12)
    for k in range(6):
        a0=TAU*k/6+(TAU/12 if k>=3 else 0); r0=.020 if k<3 else .023; hh=.068 if k<3 else .064
        def pf(u,v,a0=a0,r0=r0,hh=hh):
            ang=a0+(v*2-1)*.62; r=r0*(.30+1.0*math.sin(math.pi*min(1,u*.82))**.9)*(1+.06*u**3)+.0015*(k>=3)
            r*=1-.10*(v*2-1)**2*u
            return CUP+np.array([r*math.cos(ang),r*math.sin(ang),hh*u])
        v_,f_=surface(pf,16,9); o=mesh(s,'petal',v_,f_,pm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0012
        o.data.attributes.new('pv','FLOAT','POINT').data.foreach_set('value',np.repeat(np.linspace(0,1,16),9).astype(np.float32))
        o.data.attributes.new('pu','FLOAT','POINT').data.foreach_set('value',np.tile(np.linspace(-1,1,9),16).astype(np.float32))
    # lily-of-the-valley below: arching stems hung with small white bells
    bell=principled('bell',Base_Color=(.95,.95,.92,1),Roughness=.35,Subsurface_Weight=.6,Subsurface_Scale=.004)[0]
    bv0,bf0=lathe([(0,0),(.0030,-.0005),(.0042,-.003),(.0046,-.006),(.0052,-.0075),(.0060,-.0080)],16); bv0=np.asarray(bv0)
    BV=[];BF=[]
    for st,(sx,sy,ang) in enumerate([(-.07,.03,.3),(-.05,-.04,2.4),(.06,.05,4.2),(-.10,-.01,1.2)]):
        d=np.array([math.cos(ang),math.sin(ang),0]); pts=[np.array([sx,sy,0])+d*.05*u*u+np.array([0,0,.12*u*(1-.3*u*u)]) for u in np.linspace(0,1,24)]
        v_,f_=tube(pts,lambda u:.0016,6); mesh(s,'mstem',v_,f_,green,True)
        for kb in range(7):
            u=.45+.55*kb/6; c=np.array([sx,sy,0])+d*.05*u*u+np.array([0,0,.12*u*(1-.3*u*u)]); c=c+np.array([0,0,-.010])+np.cross(d,[0,0,1])*.004*(1 if kb%2 else -1)
            sc=.75+.35*(1-kb/6); b=len(BV); BV+=list(bv0*sc+c); BF+=[tuple(b+q for q in f) for f in bf0]
        for k2 in range(1):
            a=ang+.6; dd=np.array([math.cos(a),math.sin(a),0])
            def lf2(u,v,dd=dd,sx=sx,sy=sy):
                side=np.array([-dd[1],dd[0],0]); x=v*2-1; ww=.030*math.sin(math.pi*min(1,u*1.0))**.8
                return np.array([sx,sy,0])+dd*.03*u*u+np.array([0,0,.13*u*(1-.3*u)])+side*ww*x+dd*.006*(1-x*x)
            v_,f_=surface(lf2,10,5); o=mesh(s,'mleaf',v_,f_,leafm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.001
    mesh(s,'bells',BV,BF,bell,True)
    # dew: small drops on the petals, the leaves and the bells
    dew=dewmat(); cv,cf=ico(2); DV=[];DF=[]
    for k in range(90):
        kind=R.random()
        if kind<.5: a=R.uniform(0,TAU); u=R.uniform(.3,.95); r=.023*(.30+1.0*math.sin(math.pi*u*.82)**.9)*(1-.18*u**3)+.0012; c=CUP+[r*math.cos(a),r*math.sin(a),.064*u]
        elif kind<.8: a=R.choice([.4,3.5]); u=R.uniform(.2,.8); d=np.array([math.cos(a),math.sin(a),0]); c=d*(.03*u+.10*u*u)*.9+[0,0,.22*u*(1-.35*u)+.004]
        else: c=np.array([R.uniform(-.11,.07),R.uniform(-.05,.06),R.uniform(.05,.12)])
        b=len(DV); DV+=list(cv*R.uniform(.0008,.0022)*[1,1,.8]+c); DF+=[tuple(b+q for q in f) for f in cf]
    mesh(s,'dew',DV,DF,dew,True)
    # light: a big cold soft window, and a low morning sun that warms a little as it climbs
    key=area(s,(-1.2,-1.0,1.4),(0,0,.25),2.0,140,(.82,.88,1)).data
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.04; so_=bpy.data.objects.new('sun',sun); s.collection.objects.link(so_)
    cm=cam(s,(0,-1,.3),tuple(CUP),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.003
    # the camera circles: angle around the tulip, distance, height, and where it looks
    K=[(0,-95,.95,.26,.24),(.14,-70,.55,.22,.22),(.28,-40,.32,.12,.10),(.40,-5,.22,.06,.07),(.52,30,.24,.10,.11),(.64,70,.20,.30,.33),(.76,105,.17,.40,.35),(.88,130,.30,.38,.34),(1,150,.45,.36,.33)]
    T=[k[0] for k in K]; fa=PI(T,[k[1] for k in K]); fr=PI(T,[k[2] for k in K]); fz=PI(T,[k[3] for k in K]); fl=PI(T,[k[4] for k in K])
    def at(p,i=None):
        a=math.radians(float(fa(p))); r=float(fr(p)); lo=np.array([r*math.sin(a),-r*math.cos(a),float(fz(p))]); look=np.array([0,0,float(fl(p))])
        cm.location=tuple(lo); cm.rotation_euler=Vector(look-lo).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=float(np.linalg.norm(look-lo)); c.dof.aperture_fstop=3.2
        e=math.radians(4+16*p); az=math.radians(-60+50*p); so_.rotation_euler=Vector((-math.cos(e)*math.sin(az),math.cos(e)*math.cos(az),-math.sin(e))).to_track_quat('-Z','Y').to_euler()
        wm=float(sst(.3,1,p)); sun.energy=1.2+2.0*wm; sun.color=tuple(np.array([.80,.86,1])*(1-wm)+np.array([1,.90,.78])*wm); key.energy=140-40*wm
        wbg.inputs[0].default_value=(*(np.array([.55,.60,.66])*(1-wm)+np.array([.70,.66,.62])*wm),1)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f't_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_tul'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
