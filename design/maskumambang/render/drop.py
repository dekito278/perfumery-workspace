from lib import *
N=int(os.environ.get('N',150)); TAU=2*math.pi
CALM=len(sys.argv)>3 and sys.argv[3]=='calm'
PX=2.5 if WIDE else 0; SC=(.8 if CALM else 1.45) if WIDE else .62 if CALM else 1.; Z0=(-2.5 if WIDE else -3.0) if CALM else (-.1 if WIDE else -.35)
def build(spp=40,w=RW,h=RH):
    s=reset(w,h,spp); cam(s,(0,-13,0),(0,0,0),62,.9,12.4)
    backdrop(s,*(((.020,.0045,.0016),(.20,.055,.012),(-PX*.128,0,.16)) if CALM else ((.004,.0002,.0003),(.17,.008,.006),(-PX*.128,0,.03))),6,1.)
    area(s,(PX-3.5,-3,5),(PX,0,0),3,520,(1,.86,.7),1.6); area(s,(PX+3.6,1.5,-3.2),(PX,0,0),2.4,420,(1,.45,.16)); q=(SC/(.62 if CALM else 1)); lx=lambda y: PX*(13+y)/13; card(s,(lx(3.2*q)+.9*q,3.2*q,-1.1*q+(Z0+(.35 if not WIDE else 0))),3.1*q,(.80,.20,.018),(1,.66,.17),1.3) if not WIDE else card(s,(lx(3.2*q)+.9*q,3.2*q,-1.1*q+Z0),3.1*q,(.62,.17,.012),(.95,.62,.10),.95); card(s,(lx(2.9*q)-1.5*q,2.9*q,1.7*q+(Z0+(.35 if not WIDE else 0))),1.7*q,(.8,.26,.03),(1,.8,.36),.45 if WIDE else 1.0); area(s,(PX+4,-5,2),(PX,0,0),.8,120,(1,.95,.9),3)
    m,p,n,l=principled('amber',Base_Color=(1,.78,.42,1),Transmission_Weight=1.,IOR=1.42,Roughness=.02,Coat_Weight=.3,Coat_Roughness=.03)
    a=n.new('ShaderNodeVolumeAbsorption'); a.inputs[0].default_value=(1,.58,.14,1); a.inputs[1].default_value=.55/(SC if WIDE else 1); l.new(a.outputs[0],n['Material Output'].inputs['Volume'])
    v,f=ico(6); d=mesh(s,'drop',v,f,m); d.location=(0,0,-.35)
    # inclusions: tiny trapped bubbles and flecks of gold
    g,_,_,_=principled('fleck',Base_Color=(1,.62,.2,1),Metallic=1.,Roughness=.25); b,_,_,_=principled('air',Base_Color=(1,1,1,1),Transmission_Weight=1.,IOR=.72,Roughness=0.)
    R=np.random.default_rng(5); sv,sf=ico(3); inc=[]
    for i in range(34):
        q=R.normal(size=3); q=q/np.linalg.norm(q)*R.uniform(.15,.74); r=R.uniform(.008,.03) if i%3 else R.uniform(.03,.065); o=mesh(s,'i',sv*r*(np.array([1,.35,.8]) if i%3 else 1),sf,g if i%3 else b); inc.append((o,q,R.uniform(0,TAU)))
    # motes and bubbles in the water
    w_,_,_,_=principled('bub',Base_Color=(1,.85,.75,1),Transmission_Weight=1.,IOR=1.12,Roughness=0.); e,pe,_,_=principled('mote',Base_Color=(1,.5,.25,1),Emission_Color=(1,.42,.18,1),Emission_Strength=2.2); mo=[]
    for i in range(330 if WIDE else 120):
        big=i%4==0; r=R.uniform(.025,.09) if big else R.uniform(.006,.018); o=mesh(s,'m',sv*r,sf,w_ if big else e); y=R.uniform(-6,4.5); mo.append((o,R.uniform(-1,1)*(7.4 if WIDE else 2.4)*(1+y/16),y,R.uniform(-5,5),R.uniform(0,TAU),big))
    def at(k):
        t=TAU*k; x,y,z=v.T
        disp=1+.085*np.sin(2.1*x+t)+.075*np.sin(2.6*z-t+1)+.06*np.sin(2.4*y+t+2)+.05*np.sin(3.4*x+2.7*z+2*t)+.02*np.sin(5*z-2*x-2*t)
        beat=.018*(math.exp(-((k*4%1-.15)/.09)**2)+.6*math.exp(-((k*4%1-.42)/.1)**2)); V=v*((1+(disp-1)*(.3 if CALM else 1))[:,None])*(1.0+beat)*SC; setv(d,V); d.rotation_euler=(.18*math.sin(t),.12*math.cos(t),.5*math.sin(t)); d.location=(PX+.07*math.sin(t),0,Z0+(.05 if CALM else .12)*math.sin(t+.6))
        for o,q,ph in inc: o.location=d.location+Vector(SC*q*(1+.04*np.sin(t+ph))); o.rotation_euler=(t+ph,ph,0)
        for o,x0,y0,z0,ph,big in mo:
            n_=1 if big else 0; o.location=(x0+.14*math.sin(t+ph),y0,((z0+5+10*k*n_)%10)-5+(0 if big else .12*math.sin(t+ph*2)))
    return s,at
if __name__=='__main__':
    if sys.argv[1]=='still': s,at=build(int(sys.argv[2])); at(float(os.environ.get('K','0'))); out(s,os.path.abspath(('t_calm' if CALM else 't_drop')+SUF+'.png'))
    else:
        s,at=build(int(sys.argv[2])); D=('f_calm' if CALM else 'f_drop')+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,N,2),*range(1,N,2)]:
            p=os.path.abspath(f'{D}/{i:04d}.png')
            if not os.path.exists(p): at(i/N); out(s,p)
