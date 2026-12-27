# Patchouli so sexy (Dekito agreed, 26 Dec 2026): an old sea chart in the dark; the light warms and a gold line runs from
# Aceh down to Java; at each a patchouli grows out of the paper (Aceh: broad rounded leaves; Java: narrower leaves and
# the lilac spikes the Java patchouli flowers with); past the chart's edge, on the table, the notes in order: white
# chocolate, amber, a balsamic resin that softens and runs, black vanilla pods; then up into warm light. The cream and the
# bottle (cut from his photo) are added in patchpost.py. Chanel is not named or shown anywhere.
from sambac import *
from PIL import Image
B=int(os.environ.get('B',200))
MW,MH=2.4,2.4*2901/4096
def ll(lon,lat): return ((lon-105)*.1,(lat+1.5)*.1)
_h=np.asarray(Image.open('map_h.png').resize((481,341),Image.BILINEAR)).astype(float)/65535
GX,GY=481,341
def mapz(x,y):
    """Height of the chart at (x,y): the land a little raised, the paper lifting at its edges."""
    u=np.clip((np.asarray(x)/MW+.5)*(GX-1),0,GX-1); v=np.clip((.5-np.asarray(y)/MH)*(GY-1),0,GY-1)
    i0=np.floor(u).astype(int).clip(0,GX-2); j0=np.floor(v).astype(int).clip(0,GY-2); fu=u-i0; fv=v-j0
    h=_h[j0,i0]*(1-fu)*(1-fv)+_h[j0,i0+1]*fu*(1-fv)+_h[j0+1,i0]*(1-fu)*fv+_h[j0+1,i0+1]*fu*fv
    ex=np.abs(np.asarray(x))/(MW/2); ey=np.abs(np.asarray(y))/(MH/2)
    return .004+.005*h+.035*np.clip(ex-.86,0,None)**2/.0196*.4+.03*np.clip(ey-.84,0,None)**2/.0256*.4+.002*np.sin(np.asarray(x)*3.1+1)*np.cos(np.asarray(y)*2.3)

def frame_of(d,up=(0,0,1)):
    d=np.asarray(d,float); d/=np.linalg.norm(d); n=np.asarray(up,float)-np.dot(up,d)*d
    if np.linalg.norm(n)<1e-6: n=np.array([1.,0,0])-d[0]*d
    n/=np.linalg.norm(n); X=np.cross(d,n); return X,d,n

def leafgeo(L,Wr,teeth,droop,R,nu=26,nv=11):
    """A patchouli leaf: ovate, toothed all round, folded a little at the midrib and quilted between the veins. Local:
    length along +y, upper side +z. Returns points, faces, across (-1..1), along (0..1)."""
    u=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); UU,VV=np.meshgrid(u,v,indexing='ij')
    w=L*Wr*.5*np.sin(np.pi*np.clip(u,0,1)**.72)**.85*(1+.09*np.abs(np.sin(u*np.pi*teeth))*sst(.05,.2,u))
    x=VV*w[:,None]; y=UU*L
    z=-droop*L*UU**2+.18*np.abs(x)*(1-UU)+.020*L*np.sin(UU*np.pi*teeth*.9)*np.cos(VV*np.pi*2.5)*np.abs(VV)*(1-UU*.5)+R.normal(0,.0003)
    z+=-.10*L*VV**2*UU*(.5+.5*R.random())
    P=np.stack([x,y,z],-1).reshape(-1,3); F=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]
    return P,F,VV.ravel(),UU.ravel()

def plant(R,base,kind):
    """Square stems with leaves in opposite pairs, each pair turned a quarter from the last; a few side shoots. Returns
    stem quads, leaf points/faces/attributes, and the tips of the shoots (for the Java flower spikes)."""
    SV=[];SF=[];LV=[];LF=[];LA=[];LB=[];TIPS=[]
    broad=kind=='aceh'
    def tube(pts,r0,r1):
        n=len(pts); b=len(SV)
        for k,p in enumerate(pts):
            d=pts[min(k+1,n-1)]-pts[max(k-1,0)]; X,dd,N=frame_of(d,(1,0,0) if abs(d[2])<.9 else (0,1,0)); r=r0+(r1-r0)*k/(n-1)
            for q in range(4): a=q*np.pi/2+np.pi/4; SV.append(tuple(p+r*(np.cos(a)*X+np.sin(a)*N)))
        for k in range(n-1):
            for q in range(4): SF.append((b+k*4+q,b+k*4+(q+1)%4,b+(k+1)*4+(q+1)%4,b+(k+1)*4+q))
    def shoot(p0,d0,nodes,inter,L0,rot0,r0):
        p=np.array(p0,float); d=np.array(d0,float); d/=np.linalg.norm(d); pts=[p.copy()]; NODES=[]
        for k in range(nodes):
            seg=inter*(1-.08*k)
            for s_ in range(3):
                d=d+np.array([0,0,.05])+R.normal(0,.04,3); d/=np.linalg.norm(d); p=p+d*seg/3; pts.append(p.copy())
            NODES.append((p.copy(),d.copy(),rot0+k*np.pi/2+R.normal(0,.12),L0*(1-.11*k)))
        tube(np.array(pts),r0,r0*.45)
        for pn,dn,az,Ln in NODES:
            for side in (0,np.pi):
                a=az+side; X0,_,_=frame_of(dn); Y0=np.cross(dn,X0); hor=np.cos(a)*X0+np.sin(a)*Y0
                el=.35+R.normal(0,.08); dl=np.cos(el)*hor+np.sin(el)*dn
                P,F,va,ua=leafgeo(Ln*(1+R.normal(0,.06)),.78 if broad else .52,9 if broad else 11,.35 if broad else .45,R)
                X,Yd,N=frame_of(dl); P=pn+dl*.004+P[:,0:1]*X+P[:,1:2]*Yd+P[:,2:3]*N
                b=len(LV); LV.extend(P.tolist()); LF.extend([tuple(b+q for q in f) for f in F]); LA.extend(va.tolist()); LB.extend(ua.tolist())
        TIPS.append((p,d)); return NODES
    main=shoot(base,(0,0,1),6 if broad else 5,.020,.050 if broad else .046,R.uniform(0,TAU),.0022)
    for k,(pn,dn,az,Ln) in enumerate(main[:4] if broad else main[:3]):
        a=az+np.pi/4+(np.pi if k%2 else 0); d=np.array([np.cos(a),np.sin(a),.9])
        shoot(pn,d,3,.016,Ln*.85,a+np.pi/2,.0015)
    return SV,SF,LV,LF,LA,LB,TIPS

def leafmat(name,c0,c1):
    m,p,n,l=principled(name,Roughness=.62,Sheen_Weight=.8,Sheen_Roughness=.35,Subsurface_Weight=.12,Subsurface_Scale=.002)
    p.inputs['Sheen Tint'].default_value=(.85,1,.8,1)
    a=n.new('ShaderNodeAttribute'); a.attribute_name='la'; b=n.new('ShaderNodeAttribute'); b.attribute_name='lb'
    ab=n.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; l.new(a.outputs['Fac'],ab.inputs[0])
    # veins: the midrib, and side veins running out and forward from it
    mid=n.new('ShaderNodeMapRange'); mid.inputs[1].default_value=0; mid.inputs[2].default_value=.07; mid.inputs[3].default_value=1; mid.inputs[4].default_value=0; l.new(ab.outputs[0],mid.inputs[0])
    sv=n.new('ShaderNodeMath'); sv.operation='MULTIPLY_ADD'; sv.inputs[1].default_value=-.55; l.new(ab.outputs[0],sv.inputs[0]); l.new(b.outputs['Fac'],sv.inputs[2])
    sm=n.new('ShaderNodeMath'); sm.operation='MULTIPLY'; sm.inputs[1].default_value=9; l.new(sv.outputs[0],sm.inputs[0])
    sf=n.new('ShaderNodeMath'); sf.operation='FRACT'; l.new(sm.outputs[0],sf.inputs[0])
    sd=n.new('ShaderNodeMapRange'); sd.inputs[1].default_value=0; sd.inputs[2].default_value=.12; sd.inputs[3].default_value=1; sd.inputs[4].default_value=0; l.new(sf.outputs[0],sd.inputs[0])
    vv=n.new('ShaderNodeMath'); vv.operation='MAXIMUM'; l.new(mid.outputs[0],vv.inputs[0]); l.new(sd.outputs[0],vv.inputs[1])
    cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=c0; cr.color_ramp.elements[1].color=c1; l.new(vv.outputs[0],cr.inputs[0])
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=900; ns.inputs['Detail'].default_value=3
    bm=n.new('ShaderNodeBump'); bm.inputs[0].default_value=.35; bm.inputs[1].default_value=.0003; bm.invert=True; l.new(vv.outputs[0],bm.inputs['Height'])
    bm2=n.new('ShaderNodeBump'); bm2.inputs[0].default_value=.4; bm2.inputs[1].default_value=.0001; l.new(ns.outputs[0],bm2.inputs['Height']); l.new(bm.outputs[0],bm2.inputs['Normal'])
    l.new(cr.outputs[0],p.inputs['Base Color']); l.new(bm2.outputs[0],p.inputs['Normal']); return m

def blob(R,r,n=2,rough=.25):
    v,f=ico(n); v=np.asarray(v,float); d=np.ones(len(v))
    for k in range(4):
        a=R.normal(size=3); a/=np.linalg.norm(a); d+=rough/(k+1)*np.sin(v@a*(3+2*k)+R.uniform(0,TAU))
    return v*d[:,None]*r,f

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=16; s.cycles.max_bounces=10; s.cycles.transmission_bounces=10; s.view_settings.exposure=.1
    wn=s.world.node_tree.nodes; bg=wn['Background']; bg.inputs[0].default_value=(.012,.007,.004,1); bg.inputs[1].default_value=1
    R=np.random.default_rng(11)
    # the table: dark polished wood
    tm,tp,tn,tl=principled('table',Roughness=.42,Coat_Weight=.2,Coat_Roughness=.2)
    tc=tn.new('ShaderNodeTexCoord'); tmap=tn.new('ShaderNodeMapping'); tmap.inputs['Scale'].default_value=(60,1.5,1); tl.new(tc.outputs['Object'],tmap.inputs[0]); wv=tn.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=1.2; wv.inputs['Detail'].default_value=8; wv.inputs['Roughness'].default_value=.6; tl.new(tmap.outputs[0],wv.inputs['Vector'])
    tr=tn.new('ShaderNodeValToRGB'); tr.color_ramp.elements[0].color=(.035,.014,.006,1); tr.color_ramp.elements[1].color=(.11,.05,.022,1); tl.new(wv.outputs['Fac'],tr.inputs[0]); tl.new(tr.outputs[0],tp.inputs['Base Color'])
    tb=tn.new('ShaderNodeBump'); tb.inputs[0].default_value=.15; tb.inputs[1].default_value=.002; tl.new(wv.outputs['Fac'],tb.inputs['Height']); tl.new(tb.outputs[0],tp.inputs['Normal'])
    mesh(s,'table',[(-6,-8,0),(6,-8,0),(6,6,0),(-6,6,0)],[(0,1,2,3)],tm,False)
    # the chart
    mm,mp,mn,ml=principled('chart',Roughness=.78,Sheen_Weight=.3,Subsurface_Weight=.05)
    im=mn.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath('map_col.png')); im.interpolation='Cubic'; uv=mn.new('ShaderNodeUVMap')
    ml.new(uv.outputs[0],im.inputs[0]); ml.new(im.outputs[0],mp.inputs['Base Color'])
    ih=mn.new('ShaderNodeTexImage'); ih.image=bpy.data.images.load(os.path.abspath('map_h.png')); ih.image.colorspace_settings.name='Non-Color'; ml.new(uv.outputs[0],ih.inputs[0])
    pz=mn.new('ShaderNodeTexNoise'); pz.inputs['Scale'].default_value=400; pz.inputs['Detail'].default_value=8
    mb=mn.new('ShaderNodeBump'); mb.inputs[0].default_value=.3; mb.inputs[1].default_value=.003; ml.new(ih.outputs[0],mb.inputs['Height'])
    mb2=mn.new('ShaderNodeBump'); mb2.inputs[0].default_value=.12; mb2.inputs[1].default_value=.0004; ml.new(pz.outputs[0],mb2.inputs['Height']); ml.new(mb.outputs[0],mb2.inputs['Normal']); ml.new(mb2.outputs[0],mp.inputs['Normal'])
    nx,ny=241,171; xs=np.linspace(-MW/2,MW/2,nx); ys=np.linspace(MH/2,-MH/2,ny); XX,YY=np.meshgrid(xs,ys); ZZ=mapz(XX,YY)
    V=np.stack([XX,YY,ZZ],-1).reshape(-1,3); F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    mo=mesh(s,'chart',V,F,mm,True); me=mo.data; uvl=me.uv_layers.new(name='UVMap')
    UV=np.stack([(XX/MW+.5),(YY/MH+.5)],-1).reshape(-1,2); loops=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',loops); uvl.data.foreach_set('uv',UV[loops].ravel().astype(np.float32))
    sol=mo.modifiers.new('t','SOLIDIFY'); sol.thickness=.0012
    # the gold line from Aceh to Java, and a mark at each
    A=ll(96.6,4.3); J=ll(108.0,-7.1)
    route=[ll(*q) for q in [(96.6,4.3),(97.4,2.7),(98.9,.6),(100.8,-1.8),(102.9,-4.2),(104.9,-5.9),(106.5,-6.8),(108.0,-7.1)]]
    from scipy.interpolate import CubicSpline
    rr=np.array(route); tt_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(rr,axis=0),axis=1))]; cs=CubicSpline(tt_,rr); tq=np.linspace(0,tt_[-1],160); RP=cs(tq)
    cu=bpy.data.curves.new('route','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(len(RP)-1)
    for k,(x,y) in enumerate(RP): sp.points[k].co=(x,y,float(mapz(x,y))+.0018,1)
    cu.bevel_depth=.0009; cu.bevel_resolution=3; cu.use_fill_caps=True
    gold=principled('gold',Base_Color=(1,.58,.18,1),Metallic=1,Roughness=.2,Emission_Color=(1,.62,.25,1),Emission_Strength=0)[0]
    gp=gold.node_tree.nodes['Principled BSDF']; cu.materials.append(gold); ro=bpy.data.objects.new('route',cu); s.collection.objects.link(ro)
    MK=[]
    for (x,y) in (A,J):
        v_,f_=lathe([(0,.0005),(.010,.0005),(.012,0),(.009,0),(0,-.0002)],32); o=mesh(s,'mark',np.asarray(v_)+[x,y,float(mapz(x,y))+.001],f_,gold,True); MK.append(o)
    # the two patchouli
    am=leafmat('aceh',(.035,.10,.025,1),(.13,.24,.07,1)); jm=leafmat('java',(.05,.13,.03,1),(.16,.28,.09,1))
    stm=principled('pstem',Base_Color=(.16,.20,.07,1),Roughness=.55,Sheen_Weight=.6)[0]
    flw=principled('pflower',Base_Color=(.78,.62,.90,1),Roughness=.5,Subsurface_Weight=.4,Sheen_Weight=.5)[0]
    PL=[]
    for kind,(x,y),lm,seed in (('aceh',A,am,4),('java',J,jm,9)):
        Rp=np.random.default_rng(seed); root=bpy.data.objects.new('plant_'+kind,None); s.collection.objects.link(root); root.location=(x,y,float(mapz(x,y)))
        SV,SF,LV,LF,LA,LB,TP=plant(Rp,(0,0,-.002),kind)
        so=mesh(s,'stem_'+kind,SV,SF,stm,True); so.parent=root
        lo=mesh(s,'leaves_'+kind,LV,LF,lm,True); lo.parent=root
        for nm,d in (('la',LA),('lb',LB)): lo.data.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.asarray(d,np.float32))
        lso=lo.modifiers.new('t','SOLIDIFY'); lso.thickness=.0004; lso.offset=0
        if kind=='java':
            cv,cf=ico(1); FV=[];FF=[]
            for p,d in TP:
                for q in range(60):
                    t=q/59; a=q*2.39996; c=p+d*(.003+.022*t)+np.cross(d,[0,0,1])*0+np.array([np.cos(a),np.sin(a),0])*.0026*(1-t*.6); b=len(FV); FV+=(cv*.0011*(1-.4*t)+c).tolist(); FF+=[tuple(b+i for i in f) for f in cf]
            fo=mesh(s,'flowers',FV,FF,flw,True); fo.parent=root
        root.scale=(0,0,0); PL.append(root)
    # the notes, on the table past the chart's edge
    # white chocolate: a slab of squares, one corner broken, curls and shavings
    wc=principled('whitechoc',Base_Color=(.93,.84,.64,1),Roughness=.38,Subsurface_Weight=.45,Subsurface_Scale=.004,Coat_Weight=.15,Coat_Roughness=.3)[0]
    WC=np.array([.42,-1.03,0]); CV=[];CF=[]
    def add(VV,FF_,v,f): b=len(VV); VV+=np.asarray(v).tolist(); FF_+=[[b+q for q in p] for p in f]
    def rbox(c,sx,sy,sz,bev=.0012):
        pr=[(0,0),(sx/2-bev,0),(sx/2,bev),(sx/2,sz-bev),(sx/2-bev,sz),(0,sz)]
        v=[];f=[]; n=24
        for k in range(n):
            a=TAU*k/n; ca,sa=np.cos(a),np.sin(a); m=max(abs(ca),abs(sa)); ca,sa=ca/m,sa/m
            for (r,z) in pr: v.append((c[0]+ca*r*sx/sx*(sx/2 if r>0 else 0)/(sx/2),c[1]+sa*r*(sy/sx),c[2]+z))
        for k in range(n):
            for j in range(len(pr)-1): a_=k*len(pr)+j; b_=((k+1)%n)*len(pr)+j; f.append((a_,b_,b_+1,a_+1))
        return v,f
    rot=np.array([[np.cos(.35),-np.sin(.35),0],[np.sin(.35),np.cos(.35),0],[0,0,1]])
    for i in range(4):
        for j in range(3):
            if (i,j) in ((3,2),): continue
            c=np.array([(i-1.5)*.021,(j-1)*.021,0]); v,f=rbox(c,.0195,.0195,.007); v=np.asarray(v)@rot.T+WC; add(CV,CF,v,f)
            v,f=rbox(c,.021,.021,.0035,.0005); v=np.asarray(v)@rot.T+WC; add(CV,CF,v,f)
    for k in range(9):                                                                                   # curls
        c=WC+np.array([R.uniform(-.05,.06),R.uniform(-.06,-.03),0]); a0=R.uniform(0,TAU); L=R.uniform(.012,.022); wd=R.uniform(.005,.008); v=[];f=[]
        for q in range(30):
            t=q/29; ang=t*TAU*1.6; r=.0035*(1-.3*t); p=np.array([L*(t-.5),r*np.cos(ang),r*np.sin(ang)+r+.0003])
            for dd in (-1,1): v.append(p+np.array([0,0,0])+np.array([0,0,0])+np.array([dd*wd/2*.2,0,0])+np.array([0,0,0]))
        v=np.array(v); v[:,0]+=np.tile([-wd/2,wd/2],30)*0
        P=[];F_=[]
        for q in range(30):
            t=q/29; ang=t*TAU*1.6; r=.0035*(1-.3*t)
            for dd in (-1,1): P.append((L*(t-.5)*.15+dd*wd/2,r*np.cos(ang),r*np.sin(ang)+.0038))
        Rz=np.array([[np.cos(a0),-np.sin(a0),0],[np.sin(a0),np.cos(a0),0],[0,0,1]]); P=np.array(P)@Rz.T+c
        add(CV,CF,P,[(2*q,2*q+1,2*q+3,2*q+2) for q in range(29)])
    for k in range(40):
        v,f=blob(R,R.uniform(.0008,.0018),1,.4); v=v*[1,1,.4]; add(CV,CF,v+WC+[R.normal(0,.03),R.normal(-.01,.03),.0006],f)
    co=mesh(s,'whitechoc',CV,CF,wc,True); co.modifiers.new('t','SOLIDIFY').thickness=.0006
    # amber: lumps that hold the light
    amb,an,al=mat('amber'); an.clear(); ao=an.new('ShaderNodeOutputMaterial'); ap=an.new('ShaderNodeBsdfPrincipled')
    ap.inputs['Base Color'].default_value=(1,.62,.22,1); ap.inputs['Roughness'].default_value=.12; ap.inputs['Transmission Weight'].default_value=1; ap.inputs['IOR'].default_value=1.54; ap.inputs['Coat Weight'].default_value=.3
    ap.inputs['Emission Color'].default_value=(1,.45,.1,1); ap.inputs['Emission Strength'].default_value=.25
    av=an.new('ShaderNodeVolumeAbsorption'); av.inputs[0].default_value=(1,.45,.12,1); av.inputs[1].default_value=60
    al.new(ap.outputs[0],ao.inputs['Surface']); al.new(av.outputs[0],ao.inputs['Volume'])
    AM=np.array([.30,-1.22,0]); AV=[];AF=[]
    for k,(dx,dy,r) in enumerate([(0,0,.018),(.028,.012,.013),(-.024,.016,.011),(.012,-.026,.012),(-.016,-.020,.009),(.040,-.012,.008),(-.040,-.004,.007)]):
        v,f=blob(R,r,3,.18); v=v*[1,1,.72]+AM+[dx,dy,r*.62]; add(AV,AF,v,f)
    mesh(s,'amber',AV,AF,amb,True)
    # balsamic resin: benzoin tears, one lump on top softening and running down
    bz=principled('benzoin',Base_Color=(.24,.085,.015,1),Roughness=.08,Subsurface_Weight=.3,Subsurface_Scale=.006,Coat_Weight=1,Coat_Roughness=.03,Emission_Color=(1,.5,.15,1),Emission_Strength=.05)[0]
    bzi=bz.node_tree.nodes['Principled BSDF']; bzi.inputs['Subsurface Radius'].default_value=(1,.5,.25)
    BZ=np.array([.45,-1.40,0]); BV=[];BF=[]
    for k in range(14):
        r=R.uniform(.004,.009); v_,f_=lathe([(0,0),(r,r*.4),(r*.9,r*1.2),(r*.5,r*2.0),(0,r*2.6)],16); v_=np.asarray(v_,float)
        a=R.uniform(0,TAU); tl_=R.uniform(1.0,1.45); Rt=np.array(Vector((0,0,1)).rotation_difference(Vector((np.cos(a)*np.sin(tl_),np.sin(a)*np.sin(tl_),np.cos(tl_)))).to_matrix())
        v_=v_@Rt.T+BZ+[R.normal(0,.016),R.normal(0,.016),r*.75]; add(BV,BF,v_,f_)
    v,f=blob(R,.012,3,.12); v=v*[1,1,.8]+BZ+[0,0,.020]; add(BV,BF,v,f)
    mesh(s,'benzoin',BV,BF,bz,True)
    drip=mesh(s,'bdrip',np.zeros((16*14,3)),[(j*16+i,j*16+(i+1)%16,(j+1)*16+(i+1)%16,(j+1)*16+i) for j in range(13) for i in range(16)],bz,True)
    DTOP=BZ+np.array([-.004,.013,.022])
    def drip_shape(g,t):
        Ld=.002+.022*g; rb=.0016+.0022*g; pts=[]
        for j in range(14):
            q=j/13; z=-Ld*q; r=.0016*(1-q)+.0008*q; r=r*(1-sst(.5,.8,q))+rb*sst(.5,.8,q); r=r*math.sqrt(max(0,1-max(0,(q-.84)/.16)**2))
            pts.append((r,z))
        return np.array([(r*math.cos(TAU*i/16),r*math.sin(TAU*i/16)+.0005*(-z/max(Ld,1e-6))**2,z) for r,z in pts for i in range(16)])
    puddle=mesh(s,'puddle',*[np.asarray(x) for x in lathe([(0,.0012),(.004,.0011),(.0075,.0005),(.0085,0)],32)],bz,True); puddle.location=tuple(DTOP+[0,.003,-DTOP[2]])
    # vanilla: black, glistening pods, wrinkled along their length, one split
    vm,vp,vn,vl=principled('vanilla',Base_Color=(.10,.055,.028,1),Roughness=.42,Coat_Weight=.55,Coat_Roughness=.18)
    vtc=vn.new('ShaderNodeAttribute'); vtc.attribute_name='va'; vw=vn.new('ShaderNodeTexWave'); vw.bands_direction='X'; vw.inputs['Scale'].default_value=1; vw.inputs['Distortion'].default_value=2
    vmul=vn.new('ShaderNodeMath'); vmul.operation='MULTIPLY'; vmul.inputs[1].default_value=14; vl.new(vtc.outputs['Fac'],vmul.inputs[0])
    vs=vn.new('ShaderNodeMath'); vs.operation='SINE'; vl.new(vmul.outputs[0],vs.inputs[0])
    vb=vn.new('ShaderNodeBump'); vb.inputs[0].default_value=.5; vb.inputs[1].default_value=.0004; vl.new(vs.outputs[0],vb.inputs['Height'])
    vnz=vn.new('ShaderNodeTexNoise'); vnz.inputs['Scale'].default_value=300; vb2=vn.new('ShaderNodeBump'); vb2.inputs[0].default_value=.3; vb2.inputs[1].default_value=.0003; vl.new(vnz.outputs[0],vb2.inputs['Height']); vl.new(vb.outputs[0],vb2.inputs['Normal']); vl.new(vb2.outputs[0],vp.inputs['Normal'])
    VA=np.array([.33,-1.58,0]); PV=[];PF=[];PA=[]
    for k in range(5):
        L=R.uniform(.13,.16); a0=-.15+R.normal(0,.05); off=np.array([0,(k-2)*.014,0]); nu=40; nv=14
        for i in range(nu):
            t=i/(nu-1); x=(t-.5)*L; bend=.012*math.sin(t*math.pi)+.004*math.sin(t*7+k); r=.0042*math.sin(math.pi*min(1,t*1.0))**.35*(1-.25*t)+.0004
            c=np.array([x,bend,0]); c=np.array([[np.cos(a0),-np.sin(a0),0],[np.sin(a0),np.cos(a0),0],[0,0,1]])@c+VA+off
            for j in range(nv):
                a=TAU*j/nv; PV.append(tuple(c+[0,r*np.cos(a)*1.15,r*.75*np.sin(a)+r*.75])); PA.append(j/nv)
        b=len(PV)-nu*nv; PF+=[(b+i*nv+j,b+i*nv+(j+1)%nv,b+(i+1)*nv+(j+1)%nv,b+(i+1)*nv+j) for i in range(nu-1) for j in range(nv)]
    vo=mesh(s,'vanilla',PV,PF,vm,True); vo.data.attributes.new('va','FLOAT','POINT').data.foreach_set('value',np.asarray(PA,np.float32))
    seeds=principled('seeds',Base_Color=(.01,.006,.003,1),Roughness=.3,Coat_Weight=.5)[0]; SDV=[];SDF=[]; cv,cf=ico(1)
    for k in range(260):
        t=R.uniform(.25,.75); add(SDV,SDF,cv*R.uniform(.0003,.0006)+VA+np.array([[np.cos(-.15),-np.sin(-.15),0],[np.sin(-.15),np.cos(-.15),0],[0,0,1]])@np.array([(t-.5)*.14,.012*math.sin(t*math.pi)+R.normal(0,.0012),0])+[0,.0095*0,.0068+R.uniform(0,.001)],cf)
    mesh(s,'seeds',SDV,SDF,seeds,True)
    # warm specks in the air
    spk=principled('speck',Base_Color=(1,.8,.5,1),Emission_Color=(1,.75,.4,1),Emission_Strength=4)[0]; SP=[]
    for k in range(90):
        o=mesh(s,'spk',cv*R.uniform(.0003,.0008),cf,spk,True); o.visible_shadow=False
        t=R.uniform(0,1); c=np.array([-.8+1.2*t,.6-2.4*t,0])+R.normal(0,[.2,.2,0])+[0,0,R.uniform(.02,.25)]; SP.append((o,c,R.uniform(0,TAU)))
    # light: a cool dim window at first, then the warm candle; small warm lights by the notes
    cool=area(s,(-2,2.5,3),(0,0,0),3,0,(.55,.65,1)).data
    cand=bpy.data.lights.new('candle','POINT'); cand.shadow_soft_size=.06; cand.color=(1,.62,.32); co_=bpy.data.objects.new('candle',cand); s.collection.objects.link(co_); co_.location=(1.1,.15,.55)
    near=bpy.data.lights.new('near','POINT'); near.shadow_soft_size=.05; near.color=(1,.84,.66); no_=bpy.data.objects.new('near',near); s.collection.objects.link(no_)
    back=bpy.data.lights.new('back','POINT'); back.shadow_soft_size=.02; back.color=(1,.6,.3); bo_=bpy.data.objects.new('back',back); s.collection.objects.link(bo_); bo_.location=tuple(AM+[.06,-.07,.03])
    cm=cam(s,(0,-1.2,2.2),(0,0,0),30 if WIDE else 22,4,2.5); c=cm.data; c.clip_start=.002
    # the camera's way
    WP=[(0,(-.38,-.62,1.30),(-.36,.12,0)),(.08,(-.62,-.05,.95),(-.80,.50,.02)),(.15,(-.80,.36,.26),(-.84,.58,.06)),(.21,(-.74,.40,.20),(-.84,.58,.06)),
        (.27,(-.45,-.05,.38),(-.18,-.36,0)),(.33,(.18,-.30,.22),(.30,-.56,.05)),(.39,(.25,-.44,.12),(.30,-.56,.07)),
        (.45,(.36,-.80,.10),(.42,-1.03,.01)),(.50,(.36,-.95,.075),(.43,-1.04,.006)),(.55,(.37,-.99,.055),(.43,-1.04,.004)),
        (.60,(.21,-1.11,.08),(.30,-1.22,.015)),(.65,(.23,-1.11,.06),(.31,-1.225,.014)),(.67,(.33,-1.20,.16),(.43,-1.38,.02)),
        (.69,(.37,-1.30,.07),(.45,-1.40,.025)),(.73,(.39,-1.32,.05),(.445,-1.405,.02)),(.745,(.38,-1.34,.06),(.44,-1.41,.02)),(.765,(.30,-1.44,.10),(.33,-1.57,.012)),
        (.78,(.31,-1.42,.12),(.33,-1.575,.01)),(.82,(.32,-1.45,.09),(.335,-1.582,.008)),(.90,(.26,-1.66,.30),(.33,-1.35,.02)),(1,(.28,-1.80,.55),(.33,-1.20,.05))]
    from scipy.interpolate import PchipInterpolator as PI
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def path(p): lo=fP(p); d=fD(p); d/=np.linalg.norm(d); return lo,lo+d*float(np.exp(fL(p))),float(np.exp(fL(p)))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo,ai,fd=path(p); cm.location=tuple(lo); cm.rotation_euler=(Vector(ai)-Vector(lo)).to_track_quat('-Z','Y').to_euler()
        close=float(sst(.10,.18,p)); c.dof.focus_distance=fd; c.dof.aperture_fstop=6-3.2*close+2.5*float(sst(.40,.47,p))
        # old, heavy and dark at first; the warmth comes in
        wm=float(sst(.04,.20,p)); cool.energy=60*(1-wm)+6; cand.energy=2+60*wm
        bg.inputs[0].default_value=(*(np.array([.012,.007,.004])*(1-wm)+np.array([.03,.014,.006])*wm),1)
        gp.inputs['Emission Strength'].default_value=.45*wm
        cu.bevel_factor_end=float(sst(.11,.36,p)); cu.bevel_factor_start=0; ro.hide_render=p<.11
        for k_,o in enumerate(MK): o.scale=(float(sst(.10+.24*k_,.15+.24*k_,p)),)*3
        for k_,o in enumerate(PL):
            g=float(sst(.11+.18*k_,.25+.15*k_,p)); g=g*(1+.04*math.sin(g*math.pi)); o.scale=(g,g,g); o.rotation_euler=(0,0,.6*(1-g))
        # by the notes: a warm light that travels with the camera
        tab=float(sst(.40,.47,p)); near.energy=1.3*tab; no_.location=tuple(np.array(ai)+np.array([-.10,.08,.12]))
        back.energy=3*float(sst(.55,.60,p)-sst(.645,.665,p))
        g=float(sst(.62,.76,p)); setv(drip,drip_shape(g,tt)); drip.location=tuple(DTOP); puddle.scale=(float(sst(.70,.80,p))+.001,)*3
        end=float(sst(.80,1,p)); bg.inputs[1].default_value=1+6*end; cand.energy+=40*end
        for o,c0,ph in SP: o.location=tuple(c0+np.array([.03*math.sin(tt*.21+ph),.03*math.cos(tt*.17+ph),.015*math.sin(tt*.3+ph)]))
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'p_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_patch'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
