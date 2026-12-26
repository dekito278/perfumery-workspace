# Ayang-ayang (Dekito, 26 Dec 2026: "gas"): white petals drifting in mint moonlight; the camera goes towards one white
# flower that keeps drifting away and is never reached; the light warms from mint to amber and the petals turn to gold dust.
# One shot of B frames; the misted glass at the start, the cream at the end and the bottle are added in ayangpost.py.
from sambac import *
B=int(os.environ.get('B',200))

def petal_mesh(nu=7,nv=11):
    q=[]
    for j in range(nv):
        v=j/(nv-1); w=.5*math.sin(math.pi*min(1,v**.8))**.9*(1-.2*v)+.02
        for i in range(nu):
            u=2*i/(nu-1)-1; q.append((u*w,.32*(u*w)**2-.10*v*v+.03*math.sin(v*7)*u,1.2*(v-.45)))
    f=[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]
    return q,f

def petal_material():
    # a white petal that can turn into a speck of gold light: the object's colour (R) says how far it has gone
    m=petalmat('pw',((.86,.88,.80),(.97,.96,.92),(.99,.98,.96)),.45,.42,(1,.9,.8),.15)
    n=m.node_tree.nodes; l=m.node_tree.links; o=n['Material Output']; last=o.inputs[0].links[0].from_socket
    oi=n.new('ShaderNodeObjectInfo'); sep=n.new('ShaderNodeSeparateColor'); l.new(oi.outputs['Color'],sep.inputs[0])
    e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,.66,.30,1); e.inputs[1].default_value=9.
    mx=n.new('ShaderNodeMixShader'); l.new(sep.outputs[0],mx.inputs[0]); l.new(last,mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    return m

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=10
    cm=cam(s,(0,-12,0),(0,0,0),46 if WIDE else 40,1.6,10); c=cm.data
    wn=s.world.node_tree.nodes['Background']
    bg=backdrop(s,(.0010,.0042,.0040),(.020,.072,.064),(-.25,0,.35),40,1.)
    bg.scale=(2.4 if WIDE else 1.6,1,1.6)
    ramp=[n for n in bg.active_material.node_tree.nodes if n.type=='VALTORGB'][0].color_ramp.elements
    key=area(s,(-9,-2,10),(0,10,0),9,9000,(.80,1,.94)); rim=area(s,(9,24,4),(0,8,0),8,5200,(.75,.95,1)); fill=area(s,(2,-16,-3),(0,6,0),6,900,(.7,.9,.9))
    M=mats(); pm=petal_material(); pv,pf=petal_mesh(); me=bpy.data.meshes.new('petal'); me.from_pydata(pv,[],pf); me.update(); me.materials.append(pm)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    for nm,arr in (('pv',[ (k//7)/10 for k in range(len(pv))]),('pu',[ (k%7)/6*2-1 for k in range(len(pv))])): me.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.array(arr,np.float32))
    R=np.random.default_rng(11); P=[]
    for i in range(380 if WIDE else 280):
        o=bpy.data.objects.new('p',me); s.collection.objects.link(o); x=R.uniform(-9,9) if WIDE else R.uniform(-5,5)
        y=R.uniform(-11,46); z=R.uniform(-7,7); sz=R.uniform(.10,.26)*(2.4 if i%6==0 else 1); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.03
        P.append((o,x,y,z,sz,R.uniform(0,TAU,3),R.uniform(.6,1.5),R.uniform(.25,.75),R.uniform(0,1)))
    hero=Flower(s,M,'sam',1.0,(0,0,0),(1.25,.15,.2),3,40)
    far=[Flower(s,M,'sam',.7,(x,y,z),(1.0+r,.3*r,r),sd,10) for x,y,z,r,sd in ((-3.4 if WIDE else -2.2,30,2.6,.6,5),(4.2 if WIDE else 2.4,38,-2.2,-.5,6),(-5.5 if WIDE else -2.8,44,-3.4,.2,7))]
    for f in far: f.set(.85,0)
    def at(p):
        t=p*TAU*1.3; e=p*p*(3-2*p)
        warm=float(sst(.42,.80,p)); dust=float(sst(.55,.88,p))
        cy=-12+40*e                                                        # the camera goes forward the whole time
        near=float(sst(0,.45,p)); away=float(sst(.42,1,p))
        d=9.5-5.0*near+14*away**1.6                                         # how far the flower is: closer, almost, then gone
        fx=(.10*math.sin(t*.7)+(.9 if WIDE else 0)*(1-away*.6)); fz=.25*math.sin(t*.5)+.9*away
        hero.set(1.,t,t*.08+.4*away); hero.root.location=Vector((fx,cy+d,fz))
        cm.location=(.25*math.sin(t*.35),cy,.15*math.sin(t*.27))
        aim=Vector((fx*.85-(.13*d if WIDE else 0),cy+d,fz*.7))                # on a laptop the flower stands right of the words; cm.rotation_euler=(aim-Vector(cm.location)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=d; c.dof.aperture_fstop=.55+.5*near*(1-away)
        for o,x,y,z,sz,r,sp,fall,ph in P:
            zz=((z-fall*p*9+7)%14)-7; yy=y-1.5*p
            o.location=(x+.35*math.sin(t*sp+ph*6),yy,zz)
            o.rotation_euler=(r[0]+t*sp*.8,r[1]+t*sp*.5,r[2]+.3*math.sin(t+ph*4))
            g=float(np.clip((dust-ph*.35)/.65,0,1)); o.scale=(sz*(1-.82*g),)*3; o.color=(g,0,0,1)
        mint=np.array([.80,1,.94]); amber=np.array([1,.60,.26])
        key.data.color=tuple(mint*(1-warm)+amber*warm); rim.data.color=tuple(np.array([.75,.95,1])*(1-warm)+np.array([1,.72,.40])*warm)
        key.data.energy=9000*(1+1.2*warm); rim.data.energy=5200*(1+1.5*warm); fill.data.color=tuple(np.array([.7,.9,.9])*(1-warm)+np.array([1,.7,.45])*warm)
        c0=np.array([.0008,.0035,.0035])*(1-warm)+np.array([.030,.010,.002])*warm; c1=np.array([.030,.11,.095])*(1-warm)+np.array([.55,.24,.06])*warm
        ramp[0].color=(*c0,1); ramp[1].color=(*c1,1); bg.location=(cm.location[0]*.5,cy+40,cm.location[2])
        wn.inputs[0].default_value=(*(np.array([.002,.006,.006])*(1-warm)+np.array([.012,.005,.002])*warm),1)
        for f,ph in zip(far,(0,2,4)): f.root.location.z=f.loc.z+.3*math.sin(t*.6+ph)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'a_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_ayang'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            p=os.path.abspath(f'{D}/{i:04d}.png')
            if not os.path.exists(p): at(i/(B-1)); out(s,p)
