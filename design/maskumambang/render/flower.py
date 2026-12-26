from lib import *
N=int(os.environ.get('N',150)); TAU=2*math.pi; PX,PW=(3.,1.35) if WIDE else (0,1)
R=np.random.default_rng(11)
def grid(U,V):
    u,v=np.meshgrid(np.linspace(-1,1,U),np.linspace(0,1,V)); return u.ravel(),v.ravel(),[(j*U+i,j*U+i+1,(j+1)*U+i+1,(j+1)*U+i) for j in range(V-1) for i in range(U-1)]
class Petal:
    def __init__(s,L,W,shape,close,open_,turn,cup,curl,ph): s.__dict__.update(locals()); s.r=R.normal(size=4)
    def verts(s,u,v,b,t):
        a=s.shape; w=s.W*(v**a[0])*((1-v**a[1]).clip(0)**a[2])*a[3]+.02*(1-v)
        b=b+.025*math.sin(t+s.ph); tilt=s.close+(s.open_-s.close)*b
        x=u*w; bend=tilt*(.45+.75*v)+s.curl*b*v**2.2
        ds=s.L*np.gradient(np.unique(v))[0]; vv=np.unique(v); bb=tilt*(.45+.75*vv)+s.curl*b*vv**2.2
        ry=np.concatenate([[0],np.cumsum(np.sin((bb[1:]+bb[:-1])/2)*np.diff(vv))])*s.L; rz=np.concatenate([[0],np.cumsum(np.cos((bb[1:]+bb[:-1])/2)*np.diff(vv))])*s.L
        U=len(u)//len(vv); r=np.repeat(ry,U); z=np.repeat(rz,U); ang=np.repeat(bb,U)
        cup=s.cup*(1-.35*b)*u*u*w; r=r-cup*np.cos(ang); z=z+cup*np.sin(ang)
        z=z+.03*s.L*np.sin(u*2.6+s.r[0]*3+v*3)*v**2*(np.abs(u)**1.5)+.012*np.sin(7*v+s.r[1]*4+t); x=x+.05*s.r[2]*v**2*s.L
        c,q=math.cos(s.turn),math.sin(s.turn); return np.stack([r*c-x*q,r*q+x*c,z],1)
def petalmat(name,base,tip,sss,vein):
    m,p,n,l=principled(name,Roughness=.38,Subsurface_Weight=.55,Subsurface_Scale=.09,Coat_Weight=.35,Coat_Roughness=.12); p.inputs['Subsurface Radius'].default_value=sss
    at=n.new('ShaderNodeAttribute'); at.attribute_name='pv'; r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*base,1); r.color_ramp.elements[1].color=(*tip,1); r.color_ramp.elements[1].position=.28; l.new(at.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    b=n.new('ShaderNodeBump'); b.inputs[0].default_value=vein; b.inputs[1].default_value=.02; a2=n.new('ShaderNodeAttribute'); a2.attribute_name='pw'; l.new(a2.outputs['Fac'],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    tr=n.new('ShaderNodeBsdfTranslucent'); l.new(r.outputs[0],tr.inputs[0]); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.38; l.new(p.outputs[0],mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],n['Material Output'].inputs[0]); return m
class Flower:
    def __init__(s,sc,rings,m,scale,loc,rot,heart,U=9,V=15):
        s.u,s.v,f=grid(U,V); s.p=[]; s.k=scale; F=[]
        for ri,(n,L,W,shape,cl,op,cup,curl) in enumerate(rings):
            for i in range(n):
                s.p.append(Petal(L*(1+.05*R.normal()),W*(1+.06*R.normal()),shape,cl,op*(1+.05*R.normal()),TAU*(i+.5*(ri%2)+.13*ri)/n+.07*R.normal(),cup,curl,R.uniform(0,TAU)))
        nv=len(s.u)
        for i in range(len(s.p)): F+=[tuple(a+i*nv for a in q) for q in f]
        s.o=mesh(sc,'fl',s.co(0,0),F,m); s.o.location=loc; s.o.rotation_euler=rot; s.rot=rot; s.loc=loc
        for nm,d in (('pv',np.tile(s.v,len(s.p))),('pw',np.tile(.5+.5*np.sin(s.u*22*(1-.5*s.v)),len(s.p)))): s.o.data.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',d.astype(np.float32))
        sb=s.o.modifiers.new('s','SUBSURF'); sb.levels=sb.render_levels=1; so=s.o.modifiers.new('t','SOLIDIFY'); so.thickness=.005*scale
        s.h=[]; sv,sf=ico(3)
        for i in range(heart[1]):
            a=i*2.39996; r=heart[2]*math.sqrt(i/heart[1]); q=mesh(sc,'h',sv*np.array(heart[3])*scale,sf,heart[0]); q.parent=s.o; q.location=Vector((r*math.cos(a),r*math.sin(a),heart[4]+.12*(1-i/heart[1])))*scale
        s.dew=[]
        dm=principled('dew',Base_Color=(1,1,1,1),Transmission_Weight=1.,IOR=1.33,Roughness=0.)[0]
        for i in range(heart[5]):
            pi=int(R.integers(0,rings[0][0]+rings[1][0])); vi=int(R.integers(5,12)*U+R.integers(2,U-2)); q=mesh(sc,'d',sv*R.uniform(.012,.03)*scale*np.array([1,1,.8]),sf,dm); q.parent=s.o; s.dew.append((q,pi*nv+vi))
    def co(s,b,t): return np.concatenate([p.verts(s.u,s.v,b,t) for p in s.p])*s.k
    def set(s,b,t,k):
        c=s.co(b,t); setv(s.o,c)
        for q,i in s.dew: q.location=Vector(c[i])+Vector((0,0,.02*s.k))
        s.o.rotation_euler=(s.rot[0]+.06*math.sin(t+k),s.rot[1]+.05*math.cos(t+k),s.rot[2]+.10*math.sin(t+k+1)); s.o.location=Vector(s.loc)+Vector((.05*math.sin(t+k),0,.07*math.sin(t+k*2)))
RS=(.55,3.2,.6,1.45); LS=(.5,1.5,.85,1.5)
SAM=[(8,1.0,.33,RS,.25,1.46,.16,.12),(8,.86,.31,RS,.2,1.2,.2,.05),(7,.64,.25,RS,.14,.86,.3,-.05),(5,.42,.18,RS,.08,.46,.5,-.1)]
CEM=[(6,1.35,.20,LS,.18,1.28,.35,.35),(6,1.18,.18,LS,.14,.95,.45,.25),(5,.86,.13,LS,.09,.45,.7,.15)]
def build(spp=40,w=RW,h=RH):
    s=reset(w,h,spp); cam(s,(0,-13,0),(0,0,0),62,1.1,12.6)
    backdrop(s,(.006,.0004,.0004),(.17,.012,.007),(-PX*.10,0,0),6,1.)
    area(s,(-4+PX,-4,6),(PX,0,0),5,1500*PW,(1,.93,.84)); area(s,(4.5+PX*1.4,2.5,2),(PX,0,0),2.5,900,(1,.55,.3)); area(s,(-3+PX,2.8,-4),(PX,0,0),3,420,(1,.32,.14)); area(s,(3+PX,-7,-3),(PX,0,0),5,900*PW,(1,.9,.8))
    js=petalmat('jas',(.86,.84,.55),(.98,.95,.88),(1,.75,.5),.07); cm=petalmat('cem',(.75,.22,.02),(1.,.48,.05),(1,.4,.1),.25)
    ye=principled('ye',Base_Color=(.95,.66,.18,1),Roughness=.5)[0]; gr=principled('gr',Base_Color=(.35,.42,.08,1),Roughness=.45)[0]
    H1=(ye,9,.07,(.03,.03,.07),.05,12); H2=(gr,22,.075,(.025,.025,.05),.1,0)
    P=math.pi/2
    if WIDE: fl=[(Flower(s,SAM,js,2.25,(4.35,.2,1.45),(P*.66,-.30,.2),H1),.0),(Flower(s,CEM,cm,1.75,(2.15,-.2,-2.85),(P*.72,.25,-.5),H2),1.3),(Flower(s,SAM,js,.85,(1.35,1.6,3.0),(P*.7,-.1,.4),H1),2.2),(Flower(s,SAM,js,1.05,(6.0,-.4,-2.75),(P*.6,-.4,.9),H1),3.1),(Flower(s,CEM,cm,.95,(-6.6,2.4,-3.3),(P*.85,.6,.1),H2),4.4),(Flower(s,SAM,js,1.0,(-7.0,3.0,3.9),(P*.8,.5,.1),H1),5.)]
    else: fl=[(Flower(s,SAM,js,1.75,(1.45,.2,2.75),(P*.62,-.34,.2),H1),.0),(Flower(s,CEM,cm,1.7,(-1.35,0,-2.55),(P*.72,-.35,-.5),H2),1.3),(Flower(s,SAM,js,.72,(-1.25,1.2,2.35),(P*.7,-.5,.4),H1),2.2),(Flower(s,SAM,js,.78,(1.2,-.6,-2.95),(P*.6,.3,.9),H1),3.1),(Flower(s,CEM,cm,.8,(1.75,2.4,-1.0),(P*.85,.6,.1),H2),4.4),(Flower(s,SAM,js,.9,(-2.75,3.6,.5),(P*.9,.5,.1),H1),5.)]
    # loose petals, bubbles and motes
    u,v,f=grid(9,15); pt=[]
    for i in range(20 if WIDE else 13):
        q=Petal(.42,.18,RS,.2,.5,0,.6,.2,0); o=mesh(s,'pt',q.verts(u,v,.6,0),f,js); o.modifiers.new('s','SUBSURF').render_levels=1; pt.append((o,((R.uniform(.9,6.6) if i%5 else -R.uniform(5.9,7)) if WIDE else (1 if i%2 else -1)*R.uniform(1.25,2.2)),R.uniform(-3,4.5),R.uniform(-5,5),R.uniform(0,TAU,3)))
    sv,sf=ico(3); wm=principled('bub',Base_Color=(1,.9,.8,1),Transmission_Weight=1.,IOR=1.12,Roughness=0.)[0]; em=principled('mote',Base_Color=(1,.5,.25,1),Emission_Color=(1,.45,.2,1),Emission_Strength=2.)[0]; mo=[]
    for i in range(290 if WIDE else 100): big=i%4==0; mo.append((mesh(s,'m',sv*(R.uniform(.025,.085) if big else R.uniform(.006,.016)),sf,wm if big else em),R.uniform(-1,1)*(7.4 if WIDE else 2.6),R.uniform(-5,4.5),R.uniform(-5,5),R.uniform(0,TAU),big))
    def at(k):
        t=TAU*k
        for f_,ph in fl: f_.set(.86+.14*math.sin(t+ph*.4),t,ph)
        for o,x,y,z,r in pt: o.location=(x+.2*math.sin(t+r[0]),y,((z+5-10*k)%10)-5); o.rotation_euler=(r[0]+t,r[1]+.5*math.sin(t),r[2])
        for o,x,y,z,ph,big in mo: o.location=(x+.12*math.sin(t+ph),y,((z+5+10*k*big)%10)-5)
    return s,at
if __name__=='__main__':
    if sys.argv[1]=='still': s,at=build(int(sys.argv[2])); at(.1); out(s,os.path.abspath('t_flower'+SUF+'.png'))
    else:
        s,at=build(int(sys.argv[2])); os.makedirs('f_flower'+SUF,exist_ok=True)
        for i in [*range(0,N,2),*range(1,N,2)]:
            p=os.path.abspath(f'f_flower{SUF}/{i:04d}.png')
            if not os.path.exists(p): at(i/N); out(s,p)
