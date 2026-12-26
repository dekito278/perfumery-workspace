# A jasmine sambac that opens from a closed bud (b=0) to a full flower (b=1), and a cempaka built the same way.
from lib import *
TAU=2*math.pi; sst=lambda a,b,x: (lambda k:k*k*(3-2*k))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
U,V=15,29
u1=np.sin(np.linspace(-1,1,U)*1.15)/math.sin(1.15); v1=np.sin(np.linspace(0,1,V)*math.pi/2*.93)/math.sin(math.pi/2*.93); DV=np.diff(v1); UU,VV=np.meshgrid(u1,v1); FQ=[(j*U+i,j*U+i+1,(j+1)*U+i+1,(j+1)*U+i) for j in range(V-1) for i in range(U-1)]
class P:
    """One petal: a centre line bending in the r-z plane, and a cross-section that is wrapped round the bud and lets go."""
    def __init__(s,R,L,W,turn,rc,open_,tip,delay,cup,kind='sam'):
        s.L,s.W,s.turn,s.rc,s.open,s.tip,s.delay,s.cup,s.kind=L,W,turn,rc,open_,tip,delay,cup,kind; s.q=R.normal(size=6); s.ph=R.uniform(0,TAU)
    def width(s,v):
        if s.kind=='sam': return s.W*np.clip(.20+.80*np.sin(np.clip(v/.62,0,1)*math.pi/2)**1.2,0,1)*np.sqrt(np.clip(1-np.clip((v-.60)/.40,0,1)**2.3,0,1)).clip(.0)+.004
        return s.W*np.clip(.28+.72*np.sin(np.clip(v/.55,0,1)*math.pi/2),0,1)*np.clip(1-np.clip((v-.5)/.5,0,1)**1.9,0,1)**.72+.004
    def co(s,b,t):
        k=float(np.clip((b-s.delay)/.62,0,1)); k=.35*k+.65*k*k*(3-2*k); v=v1
        th_c=np.where(v<.42,.88*np.cos(v/.42*math.pi/2),-.78*np.sin((v-.42)/.58*math.pi*.62)) if s.kind=='sam' else .42*np.cos(v*math.pi*.98)*np.where(v<.5,1,.9)                       # closed: out, then back in to a point
        th_o=s.open*sst(-.05,.62,v)+s.tip*np.clip(v-.45,0,1)**1.5+.05*math.sin(t+s.ph)
        lk=sst(0,1,k*1.3-.3*(1-v)); th=th_c*(1-lk)+th_o*lk
        m=(th[1:]+th[:-1])/2; r=s.rc+np.concatenate([[0],np.cumsum(np.sin(m)*DV)])*s.L; z=np.concatenate([[0],np.cumsum(np.cos(m)*DV)])*s.L; r=np.maximum(r,.012+s.rc*.3)
        w=s.width(v)*(1-.45*(1-lk)*np.clip((v-.62)/.38,0,1)); x=UU*w[:,None]
        kc=1/np.maximum(r+.02,.05); ko=s.cup*np.where(v<.7,1,1-(v-.7)/.3*1.3)/s.W; kap=kc*(1-lk)+ko*lk; kap=np.where(np.abs(kap)<.02,.02,kap)[:,None]
        ang=np.clip(kap*x,-2.6,2.6); la=np.sin(ang)/kap; dn=(1-np.cos(ang))/kap
        c,q=np.cos(th)[:,None],np.sin(th)[:,None]; N=(-c,q)                                                # towards the axis / up
        wav=(.020*s.L*np.sin(3.1*VV+s.q[0]*2+UU*1.6)*UU**2*VV+.010*s.L*np.sin(9*VV+s.q[1]*4+UU*2.2)*np.abs(UU)**3*VV)*(lk[:,None]) - .035*UU*(1-lk[:,None])
        lift=dn+wav; rr=r[:,None]+N[0]*lift; zz=z[:,None]+N[1]*lift; la=la+.05*s.L*s.q[2]*.6*(VV**2)*lk[:,None]
        a=s.turn+(1-lk[:,None])*.55*VV                                                                     # the bud is twisted shut
        ca,sa=np.cos(a),np.sin(a); X=np.stack([rr*ca-la*sa,rr*sa+la*ca,zz],-1); s.n=np.stack([N[0]*ca,N[0]*sa,N[1]*np.ones_like(ca)],-1); return X
def petalmat(name,c,rgh,tr_,sssr,bump,scale=.10):
    m,p,n,l=principled(name,Roughness=rgh,Subsurface_Weight=.5,Subsurface_Scale=scale,Coat_Weight=.25,Coat_Roughness=.22,Specular_IOR_Level=.4); p.inputs['Subsurface Radius'].default_value=sssr
    at=n.new('ShaderNodeAttribute'); at.attribute_name='pv'; r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=(*c[0],1); e[1].color=(*c[2],1); k=e.new(.30); k.color=(*c[1],1); l.new(at.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    pu=n.new('ShaderNodeAttribute'); pu.attribute_name='pu'; cb=n.new('ShaderNodeCombineXYZ'); l.new(pu.outputs['Fac'],cb.inputs[0]); l.new(at.outputs['Fac'],cb.inputs[1]); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,.9,1); l.new(cb.outputs[0],mp.inputs[0]); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.6; ns.inputs['Detail'].default_value=3; l.new(mp.outputs[0],ns.inputs['Vector'])
    b=n.new('ShaderNodeBump'); b.inputs[0].default_value=bump; b.inputs[1].default_value=.03; l.new(ns.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    t=n.new('ShaderNodeBsdfTranslucent'); l.new(r.outputs[0],t.inputs[0]); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=tr_; l.new(p.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],n['Material Output'].inputs[0]); return m
def dewmat():
    # water on a pale petal: you see the petal through it, a dark lower rim, a bright one opposite the light, and a spark
    m,n,l=mat('dew'); n.clear(); o=n.new('ShaderNodeOutputMaterial'); t=n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(1,.99,.97,1); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.03; lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.38; r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.07,.07,.07,1); r.color_ramp.elements[1].color=(.85,.85,.85,1); r.color_ramp.elements[1].position=.95
    l.new(lw.outputs['Facing'],r.inputs[0]); mx=n.new('ShaderNodeMixShader'); l.new(r.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(g.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0]); return m
def lathe(prof,nu=20):
    v=[(r*math.cos(TAU*i/nu),r*math.sin(TAU*i/nu),z) for r,z in prof for i in range(nu)]; f=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(len(prof)-1) for i in range(nu)]; return v,f
class Flower:
    def __init__(s,sc,mats,kind,scale,loc,rot,seed,dew=70,sub=2):
        R=np.random.default_rng(seed); s.k=scale; s.loc=Vector(loc); s.rot=rot; s.R=R; s.p=[]
        if kind=='sam': rings=[(7,1.04,.31,.07,1.50,.38,.00,.26),(6,.93,.30,.055,1.22,.30,.12,.36),(5,.70,.25,.04,.82,.05,.24,.60),(3,.46,.20,.025,.38,-.2,.36,1.0)]
        else: rings=[(4,1.45,.21,.06,1.45,.35,.0,.55),(4,1.38,.20,.05,1.12,.30,.10,.6),(4,1.2,.17,.04,.75,.15,.2,.75),(4,.95,.13,.03,.42,.0,.3,.9)]
        for ri,(n,L,W,rc,op,tip,de,cup) in enumerate(rings):
            for i in range(n): s.p.append(P(R,L*(1+.05*R.normal()),W*(1+.05*R.normal()),TAU*(i/n)+ri*.62+.10*R.normal(),rc,op*(1+.07*R.normal()),tip+.12*R.normal(),de+.03*R.random(),cup,kind))
        nv=U*V; F=[tuple(a+i*nv for a in q) for i in range(len(s.p)) for q in FQ]; root=bpy.data.objects.new('fl',None); sc.collection.objects.link(root); s.root=root; root.scale=(scale,)*3
        s.o=mesh(sc,'pet',s.co(0,0),F,mats['pet']); s.o.parent=root
        for nm,d in (('pv',VV),('pu',UU)): s.o.data.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.tile(d.ravel(),len(s.p)).astype(np.float32))
        so=s.o.modifiers.new('t','SOLIDIFY'); so.thickness=.012; so.offset=0; sb=s.o.modifiers.new('s','SUBSURF'); sb.levels=sb.render_levels=sub
        if kind=='sam':
            v,f=lathe([(.022,-1.02),(.034,-.95),(.05,-.72),(.062,-.45),(.075,-.2),(.10,0.),(.085,.05)]); o=mesh(sc,'tube',v,f,mats['tube']); o.parent=root
            v,f=lathe([(.03,-1.30),(.055,-1.16),(.095,-1.02),(.10,-.86),(.075,-.80)]); o=mesh(sc,'cal',v,f,mats['green']); o.parent=root
            for i in range(8):                                                                              # the thin green sepals that say "melati"
                a=TAU*i/8+.2*R.normal(); L=.42*(1+.15*R.normal()); q=[]
                for j in range(9):
                    h=j/8; rr=.085+.10*h+.13*h*h*(1+.3*R.normal()*0); zz=-.86+L*h*.86; w=.017*(1-h)**.7+.001
                    for d in (-1,0,1): q.append((rr*math.cos(a)-d*w*math.sin(a)+(.01 if d==0 else 0)*math.cos(a),rr*math.sin(a)+d*w*math.cos(a),zz))
                o=mesh(sc,'sep',q,[(j*3+i_,j*3+i_+1,j*3+i_+4,j*3+i_+3) for j in range(8) for i_ in range(2)],mats['green']); o.parent=root; m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.012; m=o.modifiers.new('s','SUBSURF'); m.render_levels=2
            v,f=ico(3); 
            for a in (0,math.pi): o=mesh(sc,'an',v*np.array([.018,.018,.05]),f,mats['yel']); o.parent=root; o.location=(.026*math.cos(a),.026*math.sin(a),.07)
        else:
            v,f=ico(3)
            for i in range(46):
                a=i*2.39996; h=i/46; rr=.085*(1-.75*h); o=mesh(sc,'pis',v*np.array([.018,.018,.032]),f,mats['green'] if i>16 else mats['yel']); o.parent=root; o.location=(rr*math.cos(a),rr*math.sin(a),.03+.42*h); o.rotation_euler=(-.7*math.sin(a),.7*math.cos(a),0)
            v,f=lathe([(.03,-1.0),(.035,-.5),(.05,-.15),(.075,0),(.06,.05)]); o=mesh(sc,'st',v,f,mats['green']); o.parent=root
        v,f=ico(3); dv=v.copy(); s.dew=[]
        for i in range(dew):
            pi=int(R.integers(0,len(s.p))) if i%2 else int(R.integers(0,rings[0][0])); vi=int(R.integers(5,V-3)),int(R.integers(2,U-2)); r=float(R.choice([.012,.017,.024,.036],p=[.4,.3,.2,.1]))*R.uniform(.8,1.2); o=mesh(sc,'d',dv*np.array([1,1,.72])*r,f,mats['dew']); o.parent=root; s.dew.append((o,pi,vi,1 if i%2 else -1,r))
    def co(s,b,t): s.X=[p.co(b,t) for p in s.p]; return np.concatenate([x.reshape(-1,3) for x in s.X])
    def set(s,b,t,spin=0,shift=(0,0,0)):
        setv(s.o,s.co(b,t))
        for o,pi,(j,i),side,r in s.dew:
            n=Vector(s.p[pi].n[j,i])*side; o.location=Vector(s.X[pi][j,i])+n*(.007+r*.22); o.rotation_euler=n.to_track_quat('Z','Y').to_euler(); g=float(sst(.25,.8,b)) if side>0 else 1; o.scale=(max(g,.001),)*3
        s.root.rotation_euler=(s.rot[0]+.03*math.sin(t),s.rot[1]+.03*math.cos(t),s.rot[2]+spin); s.root.location=s.loc+Vector(shift)
def mats():
    return dict(pet=petalmat('jas',((.74,.80,.46),(.95,.94,.84),(.97,.95,.91)),.42,.34,(1,.8,.6),.22),
        cem=petalmat('cem',((.80,.40,.05),(.95,.46,.05),(1.,.56,.10)),.38,.34,(1,.45,.12),.3), dew=dewmat(),
        green=principled('gr',Base_Color=(.20,.34,.06,1),Roughness=.42,Subsurface_Weight=.3,Subsurface_Scale=.05)[0], tube=principled('tb',Base_Color=(.62,.72,.36,1),Roughness=.45,Subsurface_Weight=.5,Subsurface_Scale=.08)[0], yel=principled('ye',Base_Color=(.95,.66,.18,1),Roughness=.5)[0])
if __name__=='__main__':
    # a look at the opening: python sambac.py <spp> <b> <out>
    b=float(sys.argv[2]); s=reset(500,520,int(sys.argv[1])); cam(s,(0,-9,3.2),(0,0,0),70,2.2); backdrop(s,(.006,.0006,.0004),(.17,.014,.007),(0,0,0),6)
    area(s,(-3.5,1.2,4.5),(0,0,0),2.2,900,(1,.93,.84)); area(s,(3.5,3,1),(0,0,0),2.5,900,(1,.42,.2)); area(s,(-2,-6,3),(0,0,0),3,190,(1,.86,.76)); area(s,(3,-5,-3),(0,0,0),4,90,(1,.4,.25))
    M=mats(); kind=sys.argv[4] if len(sys.argv)>4 else 'sam'
    if kind=='cem': M=dict(M,pet=M['cem'])
    f=Flower(s,M,kind,1.45,(0,0,.1),(.62,.18,.3),3); f.set(b,.5); out(s,os.path.abspath(sys.argv[3]))
