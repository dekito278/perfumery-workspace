# Inside the drop: a jasmine bud that opens as the page is scrolled, then the camera rises. One shot, B frames.
from sambac import *
B=int(os.environ.get('B',150)); OPEN=.66                      # the share of the shot in which the flower opens; the rest is the rise
def leaf(sc,m,L,loc,rot):
    nu,nv=13,21; q=[]
    for j in range(nv):
        v=j/(nv-1); w=.27*L*math.sin(math.pi*min(1,v**.72))**.85*(1-.25*v)
        for i in range(nu): u=2*i/(nu-1)-1; q.append((u*w,.16*L*abs(u)**1.4*w/.27-.10*L*math.sin(v*3)+.012*L*math.sin(v*26-abs(u)*6)*abs(u),L*(v-.5)))
    o=mesh(sc,'leaf',q,[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)],m); o.location=loc; o.rotation_euler=rot; x=o.modifiers.new('s','SUBSURF'); x.render_levels=1; return o
def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=12; cm=cam(s,(0,-13,0),(0,0,0),62,1.4,13); c=cm.data
    bg=backdrop(s,(.0035,.0002,.0002),(.135,.0085,.0045),(0,0,-.05),7,1.)
    if WIDE: bg.scale=(2.6,1,1.3)
    rig=[area(s,(-3.2,1.0,5.2),(0,0,.8),2.0,1350,(1,.91,.78)),area(s,(3.8,3,1.6),(0,0,.8),2.6,1000,(1,.40,.13)),area(s,(-2.4,-6.5,3.6),(0,0,.6),2.4,170,(1,.84,.68)),area(s,(2.6,-5,-4),(0,0,0),4,70,(1,.25,.12))]
    M=mats(); C=dict(M,pet=M['cem']); lf=principled('leaf',Base_Color=(.010,.040,.010,1),Roughness=.34,Coat_Weight=.5,Coat_Roughness=.12)[0]
    F=[ # flower, where, how far behind the main one it opens, its last state
      (Flower(s,M,'sam',1.52,(-.12,0,1.12),(.86,.20,.3),3,90),0,1.),
      (Flower(s,C,'cem',1.02,(1.18,.9,-1.10),(.95,.42,-.4),8,34),.16,1.),
      (Flower(s,M,'sam',.80,(-1.42,.8,-.86),(.95,-.55,.9),5,26),.40,.62),
      (Flower(s,M,'sam',.62,(1.38,1.6,3.05),(1.15,.75,.2),6,16),.5,.30),
      (Flower(s,M,'sam',.66,(-1.62,-2.6,3.5),(1.3,-.8,.1),7,10),.6,.12),
      (Flower(s,M,'sam',.58,(.2,2.6,-2.75),(1.3,1.2,.1),9,8),.6,.15)]
    LV=[leaf(s,lf,1.6,(1.05,1.5,2.15),(.5,.75,.5)),leaf(s,lf,1.5,(-1.35,1.6,1.85),(.6,-1.0,-.4)),leaf(s,lf,1.5,(-.55,1.3,-.55),(.4,2.5,.3)),leaf(s,lf,1.3,(1.75,2.2,.5),(.3,1.5,.6))]; lr=[tuple(o.rotation_euler) for o in LV]; ll=[o.location.copy() for o in LV]
    R=np.random.default_rng(21); sv,sf=ico(3); bub=principled('bub',Base_Color=(1,.86,.66,1),Transmission_Weight=1.,IOR=1.10,Roughness=0.)[0]; em=principled('mote',Base_Color=(1,.6,.25,1),Emission_Color=(1,.55,.2,1),Emission_Strength=2.4)[0]; go=principled('fl',Base_Color=(1,.62,.2,1),Metallic=1.,Roughness=.25)[0]; mo=[]
    for i in range(190):
        k=i%5; r=R.uniform(.025,.08) if k==0 else R.uniform(.012,.03) if k==1 else R.uniform(.005,.014); o=mesh(s,'m',sv*r*(np.array([1,.35,.8]) if k==1 else 1),sf,bub if k==0 else go if k==1 else em); mo.append((o,R.uniform(-7.5,4.2) if WIDE else R.uniform(-2.7,2.7),R.uniform(-8,4.5),R.uniform(-5,14),R.uniform(0,TAU),k==0))
    def at(p):
        q=min(1,p/OPEN); up=max(0,(p-OPEN)/(1-OPEN)); t=2.4*p*TAU/1.6
        e=q*q*(3-2*q); b=.02+.98*np.clip((q-.08)/.90,0,1)**1.35
        for f,de,last in F: f.set(last*float(np.clip((b-de)/(1-de),0,1)),t+de*9,(.55*(1-e) if last==1. else .3*(1-e)),(.03*math.sin(t+de*5),0,.05*math.sin(t*.8+de*7)))
        for o,r0,l0,i in zip(LV,lr,ll,range(9)): o.rotation_euler=(r0[0]+.05*math.sin(t+i),r0[1]+.05*math.cos(t+i*2),r0[2]); o.location=l0+Vector((0,0,.04*math.sin(t+i)))
        for o,x,y,z,ph,big in mo: o.location=(x+.10*math.sin(t+ph),y,z+(3.2*p if big else .4*p)); o.rotation_euler=(t+ph,ph,0)
        d=5.8+((11.6 if WIDE else 13)-5.8)*e; an=-.62*(1-e)**1.2; lift=7.6*(up*up*(3-2*up)*.35+.65*up**1.7)
        bpy.context.view_layer.update(); co=np.concatenate([x.reshape(-1,3) for x in F[0][0].X]).mean(0); ce=F[0][0].root.matrix_world@Vector(co); g=1-q**1.5*(3-2*q**1.5) if q<1 else 0; tgt=Vector((ce.x*g,ce.y*g,(ce.z-.05)*g)); cm.location=(tgt.x+d*math.sin(an),-d*math.cos(an),tgt.z+.34*d*(1-e)*.5+lift); aim=tgt+Vector((0,0,lift)); sh=Vector((.193*d,0,0)) if WIDE else Vector(); cm.location-=sh; aim=aim-sh; cm.rotation_euler=(aim-cm.location).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=(Vector((ce.x,ce.y-.45,ce.z+lift))-cm.location).length; c.dof.aperture_fstop=.24-.11*e
        bg.location=(cm.location.x*-.4,7,cm.location.z*.93); 
        for l,z in zip(rig,(5.2,1.6,3.6,-4)): l.location.z=z
    return s,at
if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'b_{p}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_bloom'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            p=os.path.abspath(f'{D}/{i:04d}.png')
            if not os.path.exists(p): at(i/(B-1)); out(s,p)
