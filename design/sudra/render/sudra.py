# Sudra (Dekito chose this concept, 26 Dec 2026): a rice field very early in the morning, mist on the hills, dew on the
# tips of young rice; a wooden cart full of rice on the dyke, its pusher not drawn; the sun comes up, cold air turns warm,
# everything goes gold. The mood follows his own photo of the field (green young rice, misty hills, palms, dawn).
# One shot of B frames; the cream at the end is added in sudrapost.py. No bottle photo exists yet, so none is drawn.
from sambac import *
B=int(os.environ.get('B',200))

def blade(h,bend,w=.016,n=8):
    q=[]
    for j in range(n):
        v=j/(n-1); z=h*v; y=bend*h*v*v; ww=w*(1-.85*v)+.001
        for u in (-1,1): q.append((u*ww,y,z))
    f=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(n-1)]
    return q,f

def clump_mesh(R,name,mat,nb=14):
    V=[];F=[];pv=[];pu=[]
    for b in range(nb):
        h=R.uniform(.50,.82); q,f=blade(h,R.uniform(.15,.45)); a=R.uniform(0,TAU); tilt=R.uniform(.05,.40)
        ca,sa=math.cos(a),math.sin(a); o=len(V)
        for k,(x,y,z) in enumerate(q):
            y2=y*math.cos(tilt)+z*math.sin(tilt); z2=-y*math.sin(tilt)+z*math.cos(tilt)
            V.append((x*ca-y2*sa+R.normal(0,.01),x*sa+y2*ca+R.normal(0,.01),z2)); pv.append((k//2)/7); pu.append(-1 if k%2==0 else 1)
        F+=[tuple(i+o for i in t) for t in f]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.attributes.new('pv','FLOAT','POINT').data.foreach_set('value',np.array(pv,np.float32)); me.attributes.new('pu','FLOAT','POINT').data.foreach_set('value',np.array(pu,np.float32))
    return me

def haze_mat(name):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    g=n.new('ShaderNodeTexCoord'); sep=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeMapRange'); l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],r.inputs[0])
    r.inputs[1].default_value=0; r.inputs[2].default_value=1; r.inputs[3].default_value=.85; r.inputs[4].default_value=0; r.interpolation_type='SMOOTHSTEP'
    l.new(r.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0]); return m,e,r

def ridge(s,y,height,seed,matr,width=260,n=90):
    R=np.random.default_rng(seed); xs=np.linspace(-width/2,width/2,n); hs=height*(.55+.45*np.sin(xs/width*TAU*1.3+seed))+np.cumsum(R.normal(0,height*.06,n))*.3
    hs=np.maximum(hs,height*.2); V=[(x,y,-6) for x in xs]+[(x,y,h) for x,h in zip(xs,hs)]
    F=[(i,i+1,n+i+1,n+i) for i in range(n-1)]; return mesh(s,'ridge',V,F,matr,False)

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=16
    cm=cam(s,(0,-6,.6),(0,10,.6),46 if WIDE else 40,2.2,6); c=cm.data
    wn=s.world.node_tree.nodes['Background']
    bg=backdrop(s,(.05,.06,.09),(.55,.50,.45),(0,0,.25),160,1.)
    bg.scale=(9 if WIDE else 6,1,6)
    ramp=[n for n in bg.active_material.node_tree.nodes if n.type=='VALTORGB'][0].color_ramp.elements
    [n for n in bg.active_material.node_tree.nodes if n.type=='MIX'][0].inputs[0].default_value=.22   # a smoother dawn sky
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.03; so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    fill=area(s,(0,-20,8),(0,10,0),20,4200,(.6,.7,.9))
    # the field
    soil=principled('soil',Base_Color=(.05,.045,.03,1),Roughness=.12)[0]                         # wet: it gives back the sky
    g=mesh(s,'ground',[(-80,-20,0),(80,-20,0),(80,200,0),(-80,200,0)],[(0,1,2,3)],soil,False)
    dyke=principled('dyke',Base_Color=(.14,.11,.07,1),Roughness=.75)[0]
    mesh(s,'dyke',[(-.32,-20,.16),(.32,-20,.16),(.32,200,.16),(-.32,200,.16)],[(0,1,2,3)],dyke,False)
    rice=petalmat('rice',((.05,.14,.02),(.16,.36,.05),(.42,.55,.12)),.45,.45,(.4,1,.2),.05,.05)
    R=np.random.default_rng(5); kinds=[clump_mesh(R,f'c{i}',rice,22) for i in range(6)]
    grass=[clump_mesh(R,f'g{i}',rice,8) for i in range(2)]
    C=[]
    X=14 if WIDE else 8
    ys=np.concatenate([np.arange(-8,22,.40),np.arange(22,70,.8)])
    for iy,y in enumerate(ys):
        far=y>=22; step=.8 if far else .40
        for x in np.arange(-X,X+.01,step):
            if abs(x)<.56: continue
            o=bpy.data.objects.new('r',kinds[R.integers(0,6)]); s.collection.objects.link(o)
            o.location=(x+R.normal(0,.05),y+R.normal(0,.05),0); o.rotation_euler=(0,0,R.uniform(0,TAU)); sc=R.uniform(.85,1.15)*(1.8 if far else 1); o.scale=(sc,sc,sc)
            C.append((o,x,y,R.uniform(0,TAU)))
    for y in np.arange(-8,45,.28):                                                         # grass all over the dyke
        for x in (-.24,0,.24):
            o=bpy.data.objects.new('g',grass[R.integers(0,2)]); s.collection.objects.link(o); o.location=(x+R.normal(0,.06),y+R.normal(0,.1),.16); sc=R.uniform(.45,.7); o.scale=(sc,sc,sc*R.uniform(.35,.6)); o.rotation_euler=(0,0,R.uniform(0,TAU))
    # dew on the tips of the rice nearest the path
    dm=dewmat(); dv,df=ico(2); D=[]
    for i in range(260):
        x=R.choice([-1,1])*R.uniform(.45,1.3); y=R.uniform(-5.6,-1.5) if i<170 else R.uniform(-1.5,12); z=R.uniform(.30,.78); r=R.choice([.012,.018,.026],p=[.5,.35,.15])
        o=mesh(s,'d',dv*np.array([1,1,1.25])*r,df,dm); o.location=(x,y,z); D.append(o)
    # the cart, full of rice, standing on the dyke; nobody is drawn
    wood=principled('wood',Base_Color=(.16,.09,.045,1),Roughness=.6)[0]; gold=principled('padi',Base_Color=(.62,.45,.12,1),Roughness=.7,Sheen_Weight=.4)[0]
    cy0=38; cart=bpy.data.objects.new('cart',None); s.collection.objects.link(cart); cart.location=(.25,cy0,.16); cart.rotation_euler=(0,0,.35)
    def part(v,f,m,loc=(0,0,0),rot=(0,0,0)):
        o=mesh(s,'p',v,f,m,False); o.parent=cart; o.location=loc; o.rotation_euler=rot; return o
    box=lambda a,b,c: ([(x*a,y*b,z*c) for x in (-1,1) for y in (-1,1) for z in (-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
    part(*box(.42,.62,.05),wood,(0,0,.62));
    for sx in (-1,1):
        part(*box(.02,.62,.13),wood,(sx*.42,0,.76)); part(*box(.025,.75,.025),wood,(sx*.30,-1.25,.78),(-.18,0,0))
        v,f=lathe([(.30,-.025),(.34,-.025),(.34,.025),(.30,.025)],24); o=part(v,f,wood,(sx*.50,.15,.36),(0,math.pi/2,0)); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    v,f=ico(3); mound=part(v*np.array([.40,.58,.30]),f,gold,(0,0,.70)); mound.data.polygons.foreach_set('use_smooth',[True]*len(mound.data.polygons))
    d=mound.modifiers.new('d','DISPLACE'); tx=bpy.data.textures.new('n','CLOUDS'); tx.noise_scale=.05; d.texture=tx; d.strength=.06
    for i in range(70):
        q,f=blade(R.uniform(.25,.45),R.uniform(.3,.9),.008,5); a=R.uniform(0,TAU); o=part(q,f,gold,(R.uniform(-.3,.3),R.uniform(-.45,.45),.82),(R.uniform(-.6,.6),R.uniform(-.6,.6),a))
    # palms and hills far away, in the mist
    dark=principled('far',Base_Color=(.02,.03,.025,1),Roughness=.9)[0]
    for i,(x,y,hh) in enumerate(((-6.5 if WIDE else -4.2,52,7.5),(8 if WIDE else 4.6,64,9),(-14,75,8),(16,70,7),(2.5,90,10))):
        v,f=lathe([(.22,0),(.16,hh*.6),(.13,hh)],8); o=mesh(s,'trunk',v,f,dark,False); o.location=(x,y,0); o.rotation_euler=(.04*R.normal(),.05*R.normal(),0)
        for k in range(20):
            q,f=blade(R.uniform(2.2,3.4),-R.uniform(.7,1.2),.30,10); a=TAU*k/20+R.normal(0,.15); fr=mesh(s,'frond',q,f,dark,False); fr.parent=o; fr.location=(0,0,hh); fr.rotation_euler=(R.uniform(.5,1.4),R.normal(0,.15),a)
    ridges=[ridge(s,y,hh,sd,dark) for y,hh,sd in ((120,14,1),(170,26,2),(240,40,3))]
    hazes=[]
    for y,hh in ((48,7),(62,9),(80,14),(115,22),(160,34),(230,50)):
        m,e,r=haze_mat(f'hz{y}'); o=mesh(s,'haze',[(-300,y,-1),(300,y,-1),(300,y,hh),(-300,y,hh)],[(0,1,2,3)],m,False); o.visible_shadow=False
        o.data.uv_layers.new(); hazes.append((e,r,y))

    def at(p):
        t=p*TAU*1.4; e=p*p*(3-2*p)
        rise=float(sst(.30,.95,p)); warm=float(sst(.35,.90,p))
        cy=-6+34*e; cz=.55+.75*float(sst(.05,.40,p))+.08*math.sin(t*.5)
        cx=.05*math.sin(t*.3)
        cm.location=(cx,cy,cz)
        look_z=cz-.25*(1-float(sst(0,.25,p)))+2.2*float(sst(.70,1,p))                   # down at the dew, out over the field, up at the sun
        aim=Vector((cx*.3,cy+12,look_z)); cm.rotation_euler=(aim-Vector(cm.location)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=1.4+8*float(sst(.03,.35,p)); c.dof.aperture_fstop=1.2+2.0*float(sst(.03,.35,p))
        for o,x,y,ph in C:
            o.rotation_euler.x=.045*math.sin(t*1.1+x*.4+y*.25+ph); o.rotation_euler.y=.035*math.sin(t*.9+y*.3+ph)
        # the sun comes up behind the far hills: cold blue-grey to gold
        el=math.radians(-4+18*rise); az=math.radians(8 if not WIDE else 14)
        so.rotation_euler=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el))).to_track_quat('-Z','Y').to_euler()
        so.rotation_euler=(Vector((0,0,0))-Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)))).to_track_quat('-Z','Y').to_euler()
        cold=np.array([.70,.78,1.]); gold_=np.array([1.,.70,.36])
        sun.color=tuple(cold*(1-warm)+gold_*warm); sun.energy=.3+5.2*rise
        fill.data.energy=4200*(1-.5*warm)
        c0=np.array([.040,.050,.085])*(1-warm)+np.array([.32,.21,.12])*warm; c1=np.array([.40,.42,.48])*(1-warm)+np.array([1.7,1.05,.50])*warm
        ramp[0].color=(*c0,1); ramp[1].color=(*c1,1)
        gz=.05+.30*rise; bgn=[n for n in bg.active_material.node_tree.nodes if n.type=='MAPPING'][0]; bgn.inputs['Location'].default_value=(math.sin(az)*.4,0,gz)
        bg.location=(cx,cy+160,cz)
        hz=np.array([.30,.33,.40])*(1-warm)+np.array([.95,.66,.38])*warm
        for e_,r_,y in hazes:
            e_.inputs[0].default_value=(*hz,1); e_.inputs[1].default_value=1.0+.6*warm; r_.inputs[3].default_value=(.92 if y>60 else .7)*(1-.55*rise)
        wn.inputs[0].default_value=(*(np.array([.05,.06,.09])*(1-warm)+np.array([.10,.07,.04])*warm),1)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f's_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_sudra'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
