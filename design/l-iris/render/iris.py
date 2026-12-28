# L'iris (Dekito agreed, 26 Dec 2026): a pale violet iris flower in cold light; down to its rhizomes drying and ageing on a
# wooden rack; fine powder drifting up from an opened lid, small violets; everything softens into warm white suede. The cream
# and the bottle (cut from his photo) are added in irispost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
FL=np.array([0,0,.44]); BOX=np.array([.78,.02,.0])

def surface(fn,nu,nv):
    V=[fn(i/(nu-1),j/(nv-1)) for i in range(nu) for j in range(nv)]
    return V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]
def tube(path,rad,nv=10):
    V=[]
    for i,c in enumerate(path):
        r=rad(i/(len(path)-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(np.asarray(c)+[r*math.cos(t),r*math.sin(t),0])
    return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(len(path)-1) for j in range(nv)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.view_settings.exposure=-.2
    R=np.random.default_rng(51); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.30,.33,.38,1)
    # the ground: a dark soil bed around the iris, then the white suede cloth the rack and the box stand on
    soil=principled('soil',Base_Color=(.06,.05,.04,1),Roughness=.95)[0]; v_,f_=lathe([(0,.0),(.16,.0),(.18,-.004)],32); mesh(s,'soil',v_,f_,soil,True)
    sm,sp_,sn,sl=principled('suede',Base_Color=(.86,.82,.76,1),Roughness=1,Sheen_Weight=1,Sheen_Roughness=.5)
    sz=sn.new('ShaderNodeTexNoise'); sz.inputs['Scale'].default_value=900; sb=sn.new('ShaderNodeBump'); sb.inputs[0].default_value=.25; sb.inputs[1].default_value=.0006; sl.new(sz.outputs[0],sb.inputs['Height']); sl.new(sb.outputs[0],sp_.inputs['Normal'])
    def cloth(u,v):
        x=-1.2+2.6*u; y=-1.0+2.0*v; z=-.006+.004*math.sin(x*17+y*5)+.003*math.sin(y*23-x*4)
        if math.hypot(x,y)<.19: z=-.02
        return (x,y,z)
    v_,f_=surface(cloth,140,100); mesh(s,'suede',v_,f_,sm,True)
    # the iris: stem, sword leaves, three standards up and three falls down, pale violet with a yellow beard
    green=principled('stem',Base_Color=(.12,.22,.14,1),Roughness=.4,Coat_Weight=.3)[0]
    v_,f_=tube([(.002*math.sin(z*8),0,z) for z in np.linspace(0,FL[2],30)],.0042); mesh(s,'stem',v_,f_,green,True)
    for a,L in ((.3,.36),(2.0,.30),(3.6,.40),(5.0,.28)):
        d=np.array([math.cos(a),math.sin(a),0]); side=np.array([-d[1],d[0],0])
        def sw(u,v,d=d,L=L,side=side): x=v*2-1; ww=.014*math.sin(math.pi*min(1,u*1.02))**.4*(1-.5*u); return d*(.05*u*u)+np.array([0,0,L*u])+side*ww*x*.2+d*ww*x
        v_,f_=surface(sw,12,5); o=mesh(s,'sword',v_,f_,green,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.001
    pm=petalmat('iris',((.42,.40,.62),(.70,.66,.86),(.82,.78,.94)),.40,.30,(.8,.7,1),.15)
    beard=principled('beard',Base_Color=(.95,.70,.15,1),Roughness=.8)[0]
    for k in range(3):
        a=TAU*k/3
        def std(u,v,a=a):   # standards: up and cupped inward
            ang=a+(v*2-1)*.55*math.sin(math.pi*min(1,u*1.1))**.5; r=.008+.022*math.sin(math.pi*u*.9)*(1-.6*u); return FL+[r*math.cos(ang),r*math.sin(ang),.012+.050*u]
        v_,f_=surface(std,14,8); o=mesh(s,'std',v_,f_,pm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0008
        o.data.attributes.new('pv','FLOAT','POINT').data.foreach_set('value',np.repeat(np.linspace(.3,1,14),8).astype(np.float32))
        o.data.attributes.new('pu','FLOAT','POINT').data.foreach_set('value',np.tile(np.linspace(-1,1,8),14).astype(np.float32))
        b=a+TAU/6
        def fal(u,v,b=b):   # falls: out and drooping down
            ang=b+(v*2-1)*.48*math.sin(math.pi*min(1,u*1.05))**.4; r=.006+.050*u; z=.010+.022*u-.060*u*u; return FL+[r*math.cos(ang),r*math.sin(ang),z]
        v_,f_=surface(fal,14,8); o=mesh(s,'fall',v_,f_,pm,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0008
        o.data.attributes.new('pv','FLOAT','POINT').data.foreach_set('value',np.repeat(np.linspace(.2,1,14),8).astype(np.float32))
        o.data.attributes.new('pu','FLOAT','POINT').data.foreach_set('value',np.tile(np.linspace(-1,1,8),14).astype(np.float32))
        bp=[FL+np.array([(.008+.026*u)*math.cos(b),(.008+.026*u)*math.sin(b),.014+.012*u-.02*u*u]) for u in np.linspace(0,1,8)]; v_,f_=tube(bp,.0016,6); mesh(s,'beard',v_,f_,beard,True)
    # its rhizome in the soil, and the wooden rack of rhizomes drying beside it
    rz=principled('rhizome',Base_Color=(.40,.30,.20,1),Roughness=.85)[0]
    rzm,rzp,rzn,rzl=principled('dried',Base_Color=(.50,.40,.28,1),Roughness=.9)
    rzz=rzn.new('ShaderNodeTexNoise'); rzz.inputs['Scale'].default_value=320; rzz.inputs['Detail'].default_value=8; rzb=rzn.new('ShaderNodeBump'); rzb.inputs[0].default_value=.7; rzb.inputs[1].default_value=.0015; rzl.new(rzz.outputs[0],rzb.inputs['Height']); rzl.new(rzb.outputs[0],rzp.inputs['Normal'])
    cv,cf=ico(3)
    def knob(c,d,L,rad,mat_,name):
        V=[];F=[]; d=np.asarray(d,float); d/=np.linalg.norm(d)
        side=np.array([-d[1],d[0],0])
        for k in range(7):
            q=np.asarray(c)+d*L*k/6+side*.004*math.sin(k*1.7)+R.normal(0,.0015,3)*[1,1,.2]; r=rad*(1-.08*k)*R.uniform(.8,1.1)
            ax=np.array([d,side,[0,0,1]]).T; b=len(V); V+=list((cv*[r*1.6,r,r*.7])@ax.T+q); F+=[tuple(b+x for x in f) for f in cf]
        o=mesh(s,name,V,F,mat_,True); return o
    knob((-.02,0,.0),(1,.2,0),.05,.010,rz,'root')
    wood=principled('rack',Base_Color=(.32,.22,.13,1),Roughness=.7)[0]
    for k in range(9): v_=[(.10,-.09+.022*k,.040),(.70,-.09+.022*k,.040),(.70,-.09+.022*k+.016,.040),(.10,-.09+.022*k+.016,.040)]; o=mesh(s,'slat',v_,[(0,1,2,3)],wood,False); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.008
    for x in (.12,.40,.68):
        for y in (-.09,.10): v_,f_=tube([(x,y,-.01),(x,y,.034)],.006,8); mesh(s,'leg',v_,f_,wood,True)
    for k in range(22):
        c=(R.uniform(.14,.64),R.uniform(-.08,.09),.050); a=R.uniform(0,TAU); knob(c,(math.cos(a),math.sin(a),0),R.uniform(.035,.06),R.uniform(.007,.011),rzm,'dried')
    # the powder box with its lid lifted, the pale powder inside, and the powder drifting up
    tin=principled('tin',Base_Color=(.80,.74,.62,1),Metallic=.8,Roughness=.35)[0]; pw=principled('powder',Base_Color=(.96,.94,.92,1),Roughness=1,Subsurface_Weight=.3,Subsurface_Scale=.002)[0]
    v_,f_=lathe([(0,0),(.042,0),(.043,.002),(.043,.022),(.040,.022),(.040,.004),(0,.004)],48); mesh(s,'box',np.asarray(v_)+BOX,f_,tin,True)
    v_,f_=lathe([(0,.016),(.0405,.016),(.0405,.0175)],48); mesh(s,'pw',np.asarray(v_)+BOX,f_,pw,True)
    lv,lf=lathe([(0,.008),(.045,.008),(.046,.006),(.046,0),(.044,0),(.044,.006),(0,.006)],48); lid=mesh(s,'lid',lv,lf,tin,True); lid.location=tuple(BOX+[.05,.035,.022]); lid.rotation_euler=(0,1.25,.6)
    NP=420; PV0=np.zeros((NP,3)); PS=dict(th=R.uniform(0,TAU,NP),r=R.uniform(0,.04,NP),sp=R.uniform(.4,1.4,NP),ph=R.uniform(0,1,NP),sz=R.uniform(.0005,.0011,NP))
    pv0,pf0=ico(1); pts=mesh(s,'puffs',np.zeros((NP*len(pv0),3)),[tuple(i*len(pv0)+q for q in f) for i in range(NP) for f in pf0],pw,True)
    # small violets beside it
    vio=principled('violet',Base_Color=(.30,.12,.55,1),Roughness=.45,Subsurface_Weight=.4,Subsurface_Scale=.003)[0]; yel=principled('vy',Base_Color=(1,.85,.2,1),Roughness=.6)[0]
    for (vx,vy,vz,ro) in ((.73,-.065,.014,.3),(.80,-.075,.018,1.4),(.86,-.045,.016,2.6),(.70,-.03,.012,4.0)):
        c=np.array([vx,vy,vz])
        for k in range(5):
            a=ro+TAU*k/5+(.2 if k>2 else 0)
            def vp(u,v,a=a,c=c): ang=a+(v*2-1)*.5; r=.0012+.009*u; return c+[r*math.cos(ang),r*math.sin(ang),.002*u-.004*u*u+(.0015 if k<2 else 0)]
            v_,f_=surface(vp,6,5); mesh(s,'vp',v_,f_,vio,True)
        mesh(s,'vc',cv*.0012+c+[0,0,.001],cf,yel,True)
        v_,f_=tube([c-[0,0,vz],c],.0008,5); mesh(s,'vs',v_,f_,green,True)
        for k in range(2):
            a=ro+k*2.5+1; d=np.array([math.cos(a),math.sin(a),0])
            def hl(u,v,d=d,c=c): side=np.array([-d[1],d[0],0]); x=v*2-1; ww=.010*math.sin(math.pi*min(1,u*1.05))**.7; return c-[0,0,vz-.003]+d*.022*u+side*ww*x+[0,0,.004*(1-x*x)]
            v_,f_=surface(hl,8,5); mesh(s,'vl',v_,f_,green,True)
    # light: a cold window at first; it warms and softens towards the suede
    win=area(s,(-.8,-.6,1.0),(.3,0,.2),1.4,60,(.80,.86,1)).data
    warm=area(s,(1.3,-.6,.6),(.8,0,0),1.0,0,(1,.82,.62)).data
    cm=cam(s,(0,-.9,.48),tuple(FL),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.003
    WP=[(0,(-.12,-.95,.50),(0,0,.44)),(.12,(-.04,-.24,.48),(0,0,.455)),(.24,(.03,-.24,.14),(.02,0,.03)),(.36,(.22,-.26,.17),(.30,0,.05)),
        (.48,(.52,-.24,.16),(.58,0,.05)),(.58,(.70,-.17,.13),(.77,.01,.04)),(.70,(.73,-.11,.09),(.78,.0,.035)),(.82,(.84,-.13,.09),(.90,-.03,-.004)),(1,(.88,-.08,.055),(.93,-.01,-.006))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=3.5
        wm=float(sst(.55,.95,p)); win.energy=60*(1-.5*wm); win.color=tuple(np.array([.80,.86,1])*(1-wm)+np.array([1,.92,.84])*wm); warm.energy=50*wm
        wbg.inputs[0].default_value=(*(np.array([.30,.33,.38])*(1-wm)+np.array([.62,.56,.50])*wm),1)
        # the powder rises from the box once the camera reaches it, drifts and spreads
        k=float(sst(.50,.60,p)); age=(p-.50)*6*PS['sp']+PS['ph']; age=np.mod(age,1.0)
        pos=np.stack([BOX[0]+(PS['r']+.03*age)*np.cos(PS['th']+age*2),BOX[1]+(PS['r']+.03*age)*np.sin(PS['th']+age*2),.018+.09*age],1)
        sz=PS['sz']*k*np.sin(np.pi*age)**.5*(p>.50)
        pts.data.vertices.foreach_set('co',(pv0[None]*sz[:,None,None]+pos[:,None]).astype(np.float32).ravel()); pts.data.update()
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'i_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_iris'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
