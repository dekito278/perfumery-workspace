# Lintang Asmoro (Dekito, 26 Dec 2026, chose this concept): a pale night sky with one star brighter than the rest; white
# washing on a line lifting in the night air, close enough to brush past; jasmine, lily of the valley and kantil falling from
# the garden; then the night grows late and warm, like sandalwood on skin. No person is drawn.
# One shot of B frames. The star's glow, the cream at the end and the bottle are added in lintangpost.py.
import json
from sambac import *
from bpy_extras.object_utils import world_to_camera_view
B=int(os.environ.get('B',200))

def petal_mesh(nu=7,nv=11,long_=1.):
    q=[]
    for j in range(nv):
        v=j/(nv-1); w=.5*math.sin(math.pi*min(1,v**.8))**.9*(1-.2*v)+.02
        for i in range(nu):
            u=2*i/(nu-1)-1; q.append((u*w,.32*(u*w)**2-.10*v*v+.03*math.sin(v*7)*u,1.2*long_*(v-.45)))
    f=[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]
    return q,f

def attrs(me,nu,nv):
    n=nu*nv
    for nm,arr in (('pv',[(k//nu)/(nv-1) for k in range(n)]),('pu',[(k%nu)/(nu-1)*2-1 for k in range(n)])): me.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.array(arr,np.float32))

CU,CV=26,34
def cloth_co(x0,y0,ztop,W,H,t,ph,wind):
    u=np.linspace(0,1,CU); v=np.linspace(0,1,CV); UU_,VV_=np.meshgrid(u,v); X=x0+(UU_-.5)*W
    sag=.10*np.sin(UU_*math.pi)
    d=VV_**1.15*(.62*np.sin(2.0*X-1.6*t+ph)+.30*np.sin(4.4*X+1.9*t+VV_*3+ph*2)+.12*np.sin(8.5*X-3.1*t+VV_*7))*wind+1.1*wind*VV_**1.5*(1+.3*np.sin(t*.8+ph))
    Z=ztop-sag-VV_*H*(1-.18*wind*VV_)+.25*wind*VV_**2*np.sin(1.3*t+ph+X)
    X=X+.30*VV_**1.5*np.sin(1.1*t+ph+UU_*2)
    lift=wind*(.55+.45*math.sin(.7*t+ph))                               # the night air swings the hem out and up, like a flag
    X=X+lift*1.25*VV_**1.7; Z=Z+lift*.75*VV_**1.8+.22*VV_**2*np.sin(3.2*X-2.6*t+ph)
    return np.stack([X,y0+d,Z],-1).reshape(-1,3)

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=10
    cm=cam(s,(0,-12,0),(0,8,6),46 if WIDE else 40,1.8,12); c=cm.data
    wn=s.world.node_tree.nodes['Background']
    bg=backdrop(s,(.012,.014,.026),(.20,.22,.30),(0,0,.45),40,1.)
    bg.scale=(2.6 if WIDE else 1.8,1,2.8)
    ramp=[n for n in bg.active_material.node_tree.nodes if n.type=='VALTORGB'][0].color_ramp.elements
    moon=area(s,(-4,46,20),(0,6,0),16,60000,(.86,.92,1)); fill=area(s,(3,-14,-2),(0,6,1),8,2400,(.75,.82,1)); top=area(s,(0,8,16),(0,8,0),14,6000,(.85,.9,1))
    M=mats()
    # the washing: white cloth, lit from behind by the pale sky, so it glows where it is thin
    cl=petalmat('cloth',((.93,.93,.92),(.98,.98,.97),(1,1,1)),.8,.68,(1,1,1),.04)
    F=[(j*CU+i,j*CU+i+1,(j+1)*CU+i+1,(j+1)*CU+i) for j in range(CV-1) for i in range(CU-1)]
    X0=(-2.3,2.5,-2.0) if WIDE else (-1.9,2.2,-1.7)
    cloths=[]
    for k,(x0,y0,W_,H_) in enumerate(((X0[0],4,3.0,3.6),(X0[1],11,2.6,3.2),(X0[2],19,3.2,3.8))):
        o=mesh(s,'cl',cloth_co(x0,y0,2.3,W_,H_,0,k,1),F,cl); attrs(o.data,CU,CV); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.01; sb=o.modifiers.new('s','SUBSURF'); sb.render_levels=1
        cloths.append((o,x0,y0,W_,H_,k*2.1))
    rope=principled('rope',Base_Color=(.5,.5,.52,1),Roughness=.6)[0]
    for y0 in (4,11,19):
        v,f=lathe([(.012,-9),(.012,9)],8); o=mesh(s,'rope',v,f,rope); o.rotation_euler=(0,math.pi/2,0); o.location=(0,y0,2.34)
    # the garden: jasmine, lily of the valley and kantil, falling
    kan=petalmat('kan',((.90,.86,.66),(.97,.94,.82),(.99,.97,.90)),.42,.4,(1,.9,.7),.12)
    pv,pf=petal_mesh(long_=1.9); mk=bpy.data.meshes.new('kp'); mk.from_pydata(pv,[],pf); mk.update(); mk.materials.append(kan); mk.polygons.foreach_set('use_smooth',[True]*len(mk.polygons)); attrs(mk,7,11)
    bell=petalmat('bell',((.92,.94,.88),(.98,.98,.96),(1,1,1)),.35,.4,(1,1,1),.08)
    bv,bf=lathe([(.0,.0),(.18,-.02),(.30,-.12),(.36,-.30),(.38,-.46),(.46,-.56),(.50,-.58)],16)
    mb=bpy.data.meshes.new('bell'); mb.from_pydata(bv,[],bf); mb.update(); mb.materials.append(bell); mb.polygons.foreach_set('use_smooth',[True]*len(mb.polygons)); attrs(mb,16,7)
    R=np.random.default_rng(23); P=[]
    for i in range(170 if WIDE else 120):
        me=mk if i%3 else mb; o=bpy.data.objects.new('p',me); s.collection.objects.link(o)
        so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.025
        x=R.uniform(-8,8) if WIDE else R.uniform(-4.5,4.5); y=R.uniform(12,46); z=R.uniform(-7,7)
        sz=(R.uniform(.24,.40) if me is mk else R.uniform(.16,.26))
        P.append((o,x,y,z,sz,R.uniform(0,TAU,3),R.uniform(.5,1.3),R.uniform(.3,.8),R.uniform(0,1)))
    J=[]
    for i in range(16 if WIDE else 11):
        x=R.uniform(-6,6) if WIDE else R.uniform(-3,3); f=Flower(s,M,'sam',.45,(x,R.uniform(14,40),R.uniform(-6,6)),tuple(R.uniform(0,TAU,3)),40+i,0,1); f.set(1.,0)
        J.append((f,R.uniform(.4,.9),R.uniform(0,1)))
    star=mesh(s,'star',*[a*np.array([.05,.05,.05]) if k==0 else a for k,a in enumerate(ico(2))],principled('st',Base_Color=(0,0,0,1),Emission_Color=(.9,.95,1,1),Emission_Strength=60.)[0])
    star.visible_shadow=False; star.visible_diffuse=False

    def at(p):
        t=p*TAU*1.25; e=p*p*(3-2*p)
        late=float(sst(.62,.92,p))
        cy=-12+38*e; cx=.35*math.sin(t*.4)+(.15 if not WIDE else .2)
        cz=.10*math.sin(t*.3)-.2
        cm.location=(cx,cy,cz)
        up=6.5*(1-float(sst(.0,.32,p)))+1.2+5.5*float(sst(.80,1,p))           # up at the sky, down to the garden, up again
        aim=Vector((cx*.5,cy+20,up)); cm.rotation_euler=(aim-Vector(cm.location)).to_track_quat('-Z','Y').to_euler()
        near=min([abs(y0-cy) for _,_,y0,_,_,_ in cloths]+[99])
        c.dof.focus_distance=max(2.5,min(14,near if near<6 else 12)); c.dof.aperture_fstop=1.4+1.2*late
        for o,x0,y0,W_,H_,ph in cloths:
            wind=.8+.4*math.sin(t*.5+ph)
            setv(o,cloth_co(x0,y0,2.3,W_,H_,t*1.6,ph,wind))
        for o,x,y,z,sz,r,sp,fall,ph in P:
            zz=((z-fall*p*10+7)%14)-7
            o.location=(x+.4*math.sin(t*sp+ph*6),y-1.2*p,zz)
            o.rotation_euler=(r[0]+t*sp*.9,r[1]+t*sp*.55,r[2]+.3*math.sin(t+ph*4)); o.scale=(sz,)*3
        for f,fall,ph in J:
            zz=((f.loc.z-fall*p*9+7)%14)-7; f.root.location=Vector((f.loc.x+.3*math.sin(t*.6+ph*5),f.loc.y,zz)); f.root.rotation_euler=(f.rot[0]+t*.5,f.rot[1]+t*.3,f.rot[2])
        # the star: far away, so it keeps its place in the sky as the camera moves; at the very end it comes down to us
        dn=float(sst(.80,1,p))
        sd=Vector((.24 if WIDE else .04,1,.58*(1-dn)+.31*dn)).normalized(); star.location=Vector(cm.location)+sd*36*(1-.35*dn)
        cool=np.array([.86,.92,1]); warm=np.array([1,.74,.46])
        moon.data.color=tuple(cool*(1-late)+warm*late); moon.data.energy=60000*(1-.2*late)
        top.data.color=tuple(cool*(1-late)+np.array([1,.8,.55])*late); fill.data.color=tuple(np.array([.75,.82,1])*(1-late)+np.array([1,.7,.45])*late)
        c0=np.array([.006,.008,.022])*(1-late)+np.array([.030,.012,.003])*late; c1=np.array([.22,.25,.36])*(1-late)+np.array([.62,.34,.12])*late
        ramp[0].color=(*c0,1); ramp[1].color=(*c1,1); bg.location=(cx*.5,cy+40,cz+up*1.4)
        wn.inputs[0].default_value=(*(np.array([.02,.022,.03])*(1-late)+np.array([.02,.012,.006])*late),1)
        s.view_layers[0].update(); q=world_to_camera_view(s,cm,star.location)
        return (round(q.x,4),round(q.y,4),round(dn,3))
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): print('STAR',at(p)); out(s,os.path.abspath(f'l_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_lintang'+SUF; os.makedirs(D,exist_ok=True)
        stars={i:at(i/(B-1)) for i in range(B)}; json.dump(stars,open(D+'/star.json','w'))
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
