# Everyone Like Dark Fragrance (Dekito agreed, 26 Dec 2026): start in the comfortable dark (a plum, a glass of rum, polished
# wood by candlelight); the camera keeps going past it, through a doorway into a dark barn: wilted roses on hay, a honeycomb and
# a beeswax candle melting, wool and suede, then earth, moss and tar smoke; no corpse, no person; then cream (no bottle photo
# yet; it joins the end once he sends one).
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
from mathutils import Euler
B=int(os.environ.get('B',200))
TABLE=.75; DOORX=1.2

def tube(path,rad,nv=8):
    V=[]; n=len(path)
    for i,c in enumerate(path):
        c=np.asarray(c,float); d=np.asarray(path[min(i+1,n-1)],float)-np.asarray(path[max(i-1,0)],float); d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(n-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(n-1) for j in range(nv)]
def box(c,sz):
    c=np.asarray(c); h=np.asarray(sz)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
def surface(fn,nu,nv):
    V=[fn(i/(nu-1),j/(nv-1)) for i in range(nu) for j in range(nv)]
    return V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]
def woodmat(name,c0,c1,rough,sc=(1,14,1)):
    m,p,n,l=principled(name,Roughness=rough)
    z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=5; z.inputs['Detail'].default_value=8; mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; tc=n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],z.inputs['Vector'])
    cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(*c0,1); cr.color_ramp.elements[1].color=(*c1,1); l.new(z.outputs[0],cr.inputs[0]); l.new(cr.outputs[0],p.inputs['Base Color']); return m

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=3; s.cycles.volume_max_steps=64; s.view_settings.exposure=0
    R=np.random.default_rng(101); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.003,.003,.004,1)
    V=[];F=[]
    def add(vf):
        v_,f_=vf; b=len(V); V.extend(v_); F.extend([tuple(b+q for q in f) for f in f_])
    # the room: dark panelled walls, a polished table, a doorway in the wall at x = DOORX
    panel=woodmat('panel',(.03,.015,.008),(.09,.045,.02),.5,(1,1,10))
    add(box((DOORX,-.7,1.2),(.06,1.4,2.4))); add(box((DOORX,1.25,1.2),(.06,1.5,2.4))); add(box((DOORX,.25,2.2),(.06,.5,.4)))   # wall with the door gap y -.15..+.45, up to 2 m
    add(box((-1.5,0,1.2),(.06,5,2.4))); add(box((0,2.0,1.2),(3,.06,2.4)))
    mesh(s,'walls',V,F,panel,True); V.clear(); F.clear()
    floor=woodmat('floor',(.02,.012,.007),(.06,.035,.018),.6,(1,8,1)); mesh(s,'floor',[(-3,-3,0),(DOORX,-3,0),(DOORX,3,0),(-3,3,0)],[(0,1,2,3)],floor,False)
    top=woodmat('table',(.05,.02,.008),(.16,.07,.03),.12,(1,10,1)); add(box((0,0,TABLE-.02),(1.6,1.0,.04)))
    for x in (-.72,.72):
        for y in (-.42,.42): add(box((x,y,(TABLE-.04)/2),(.06,.06,TABLE-.04)))
    mesh(s,'table',V,F,top,True); V.clear(); F.clear()
    # the candle and its flame
    wax=principled('wax',Base_Color=(.85,.78,.62,1),Roughness=.5,Subsurface_Weight=.8,Subsurface_Radius=(.03,.02,.01),Subsurface_Scale=.02)[0]
    CAN=np.array([.07,.22,TABLE]); v_,f_=lathe([(0,0),(.022,0),(.022,.16),(.018,.165),(0,.162)],24); mesh(s,'candle',np.asarray(v_)+CAN,f_,wax,True)
    fl=principled('flame',Base_Color=(0,0,0,1),Emission_Color=(1,.62,.25,1),Emission_Strength=40)[0]; v_,f_=lathe([(0,0),(.006,.008),(.005,.02),(0,.034)],16); mesh(s,'flame',np.asarray(v_)+CAN+[0,0,.168],f_,fl,True)
    cl=bpy.data.lights.new('candle','POINT'); cl.color=(1,.62,.28); cl.shadow_soft_size=.02; co=bpy.data.objects.new('candle',cl); s.collection.objects.link(co); co.location=tuple(CAN+[0,0,.19])
    # a plum and a glass of rum
    plum=principled('plum',Base_Color=(.10,.02,.06,1),Roughness=.35,Coat_Weight=.5,Coat_Roughness=.4,Sheen_Weight=.25,Sheen_Tint=(.5,.45,.6,1),Subsurface_Weight=.2,Subsurface_Scale=.01)[0]
    pv,pf=ico(3); pv=np.asarray(pv)*[.026,.024,.028]; pv[:,1]+=-.003*np.exp(-(pv[:,0]/.004)**2); PL=np.array([-.13,-.03,TABLE+.027]); mesh(s,'plum',pv+PL,pf,plum,True)
    for k,(dx,dy) in enumerate(((.05,.06),(.16,.04))): mesh(s,'plum2',pv*.92+PL+[dx,dy,-.002],pf,plum,True)
    def thin(name,tint,gloss=.06):
        m,n,l=mat(name); n.clear(); o_=n.new('ShaderNodeOutputMaterial'); tr=n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*tint,1); gs=n.new('ShaderNodeBsdfGlossy'); gs.inputs['Roughness'].default_value=.03
        fr=n.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value=.12; mx=n.new('ShaderNodeMixShader'); l.new(fr.outputs['Fresnel'],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(gs.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o_.inputs['Surface']); return m
    gl=thin('glass',(.97,.97,.97)); GL=np.array([-.02,.02,TABLE])
    v_,f_=lathe([(0,0),(.034,0),(.036,.004),(.038,.09),(.035,.09),(.033,.008),(0,.008)],40); mesh(s,'tumbler',np.asarray(v_)+GL,f_,gl,True)
    rum=thin('rum',(.95,.55,.18))
    v_,f_=lathe([(0,.009),(.0325,.009),(.0325,.05),(0,.05)],40); mesh(s,'rum',np.asarray(v_)+GL,f_,rum,True)
    # the barn beyond the door: rough plank walls, hay on the floor
    barn=woodmat('barn',(.025,.02,.015),(.10,.08,.06),.85,(1,1,12))
    for k in range(22): add(box((DOORX+3.2,-1.6+.16*k,1.2),(.04,.15,2.4)))
    for k in range(18): add(box((DOORX+.2+.16*k,-1.5,1.2),(.15,.04,2.4))); add(box((DOORX+.2+.16*k,1.9,1.2),(.15,.04,2.4)))
    mesh(s,'barn',V,F,barn,True); V.clear(); F.clear()
    earth,ep,en,el_=principled('earth',Roughness=.95)
    ez=en.new('ShaderNodeTexNoise'); ez.inputs['Scale'].default_value=8; ez.inputs['Detail'].default_value=8; ecr=en.new('ShaderNodeValToRGB'); ecr.color_ramp.elements[0].color=(.02,.015,.01,1); ecr.color_ramp.elements[1].color=(.03,.05,.015,1); ecr.color_ramp.elements[0].position=.5; ecr.color_ramp.elements[1].position=.62
    el_.new(ez.outputs[0],ecr.inputs[0]); el_.new(ecr.outputs[0],ep.inputs['Base Color']); eb=en.new('ShaderNodeBump'); eb.inputs[0].default_value=.8; ez2=en.new('ShaderNodeTexNoise'); ez2.inputs['Scale'].default_value=90; ez2.inputs['Detail'].default_value=10; el_.new(ez2.outputs[0],eb.inputs['Height']); el_.new(eb.outputs[0],ep.inputs['Normal'])
    mesh(s,'earth',[(DOORX,-3,0),(8,-3,0),(8,3,0),(DOORX,3,0)],[(0,1,2,3)],earth,False)
    hay=principled('hay',Base_Color=(.30,.22,.09,1),Roughness=.8)[0]; HV=[];HF=[]
    for k in range(9000):
        c=np.array([R.uniform(DOORX+.1,DOORX+1.6),R.uniform(-.6,1.0),R.uniform(0,.035)]); a=R.uniform(0,TAU); L=R.uniform(.04,.10); e=R.uniform(-.2,.2)
        d=np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)]); v_,f_=tube([c-d*L/2,c+d*L/2],.0009,3); b=len(HV); HV+=v_; HF+=[tuple(b+q for q in f) for f in f_]
    mesh(s,'hay',HV,HF,hay,True)
    # wilted roses lying on the hay: drooping heads, dark petals curling, bent stems
    rose=petalmat('wrose',((.10,.01,.015),(.22,.02,.03),(.28,.05,.04)),.45,.35,(.6,.1,.1),.05); stem=principled('rstem',Base_Color=(.06,.07,.03,1),Roughness=.6)[0]
    ROSES=[(DOORX+.55,.10,0,.6),(DOORX+.70,.30,0,2.4),(DOORX+.50,.42,0,4.0),(DOORX+.82,.05,0,1.2)]
    for (rx,ry,_,ra_) in ROSES:
        d=np.array([math.cos(ra_),math.sin(ra_),0]); base=np.array([rx,ry,.02]); pts=[base+d*.25*u+np.array([0,0,.03*math.sin(math.pi*u)]) for u in np.linspace(0,1,10)]
        v_,f_=tube(pts,.0025,5); mesh(s,'stem',v_,f_,stem,True); head=pts[-1]+d*.012+[0,0,.02]
        for k in range(14):
            a0=TAU*k/5.3+k*.5; rr=(.006+.0022*k)*1.6; hh=(.012+.0012*k)*1.6
            def pf(u,v,a0=a0,rr=rr,hh=hh): ang=a0+(v*2-1)*.7; r=rr*(.3+.9*u)*(1+.25*u*u); z=hh*u-.006*u**3*(k/14); return head+np.array([r*math.cos(ang),r*math.sin(ang),z])@np.array(Euler((math.pi/2*.8,0,ra_+math.pi/2)).to_matrix()).T
            v_,f_=surface(pf,7,6); o=mesh(s,'rpetal',v_,f_,rose,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0008
            o.data.attributes.new('pv','FLOAT','POINT').data.foreach_set('value',np.repeat(np.linspace(0,1,7),6).astype(np.float32))
            o.data.attributes.new('pu','FLOAT','POINT').data.foreach_set('value',np.tile(np.linspace(-1,1,6),7).astype(np.float32))
    # a honeycomb slab and a beeswax candle melting beside it
    comb,cp,cn,cl_=principled('comb',Base_Color=(.75,.45,.08,1),Roughness=.15,Subsurface_Weight=.7,Subsurface_Radius=(.03,.015,.004),Subsurface_Scale=.02,Coat_Weight=.6)
    hv=cn.new('ShaderNodeTexVoronoi'); hv.feature='DISTANCE_TO_EDGE'; hv.inputs['Scale'].default_value=55; hb=cn.new('ShaderNodeBump'); hb.inputs[0].default_value=.9; hb.inputs[1].default_value=.004; hr=cn.new('ShaderNodeMapRange'); hr.inputs[2].default_value=.08; cl_.new(hv.outputs['Distance'],hr.inputs[0]); cl_.new(hr.outputs[0],hb.inputs['Height']); cl_.new(hb.outputs[0],cp.inputs['Normal'])
    HC=np.array([DOORX+1.05,.35,.0]); v_,f_=box(HC+[0,0,.02],(.20,.14,.035)); o=mesh(s,'comb',v_,f_,comb,True); o.rotation_euler=(0,0,.3)
    v_,f_=lathe([(0,0),(.028,0),(.03,.06),(.026,.075),(.012,.08),(0,.078)],24); BC=HC+[.16,-.10,0]; mesh(s,'bwax',np.asarray(v_)+BC,f_,principled('bw',Base_Color=(.80,.55,.18,1),Roughness=.4,Subsurface_Weight=.8,Subsurface_Scale=.02)[0],True)
    drips=[];dm=principled('drip',Base_Color=(.80,.55,.18,1),Roughness=.3,Subsurface_Weight=.8,Subsurface_Scale=.02)[0]
    for k in range(6):
        a=TAU*k/6+.3; v_,f_=tube([BC+[.029*math.cos(a),.029*math.sin(a),.07-.06*u] for u in np.linspace(0,1,8)],lambda u:.003*(1+.5*u),6); drips.append(mesh(s,'drip',v_,f_,dm,True))
    bf=principled('bflame',Base_Color=(0,0,0,1),Emission_Color=(1,.6,.22,1),Emission_Strength=30)[0]; v_,f_=lathe([(0,0),(.005,.007),(.004,.018),(0,.03)],12); mesh(s,'bflame',np.asarray(v_)+BC+[0,0,.08],f_,bf,True)
    bl=bpy.data.lights.new('bwl','POINT'); bl.color=(1,.6,.25); bl.shadow_soft_size=.02; bo=bpy.data.objects.new('bwl',bl); s.collection.objects.link(bo); bo.location=tuple(BC+[0,0,.10])
    # wool and suede: a fleece and a soft folded hide
    wool,wp,wn,wl=principled('wool',Base_Color=(.16,.14,.11,1),Roughness=1,Sheen_Weight=.5,Sheen_Roughness=.3)
    wz=wn.new('ShaderNodeTexNoise'); wz.inputs['Scale'].default_value=160; wz.inputs['Detail'].default_value=12; wb=wn.new('ShaderNodeBump'); wb.inputs[0].default_value=1; wb.inputs[1].default_value=.004; wl.new(wz.outputs[0],wb.inputs['Height']); wl.new(wb.outputs[0],wp.inputs['Normal'])
    WO=np.array([DOORX+1.45,.0,0]); lv,lf=ico(4); lv=np.asarray(lv); nn=sum(.08*np.sin(f*(lv@d_)+ph) for f,d_,ph in zip((7,11,17),(np.array([1,0,0]),np.array([0,1,.3]),np.array([.5,.5,1])),(0,1,2))); lv=lv*(1+nn[:,None])*[.18,.14,.06]+WO+[0,0,.03]
    mesh(s,'wool',lv,lf,wool,True)
    sue,sp_,sn,sl=principled('suede',Base_Color=(.16,.09,.05,1),Roughness=1,Sheen_Weight=.8,Sheen_Roughness=.5)
    def hide(u,v): x=(u-.5)*.40; y=(v-.5)*.30; return WO+[.05+x,.30+y,.012+.02*math.sin(u*9)*math.sin(v*5)+.03*math.exp(-((u-.6)/.12)**2)]
    v_,f_=surface(hide,30,22); o=mesh(s,'suede',v_,f_,sue,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.004
    # earth, moss and a tar pot smoking at the far end
    moss,mp_,mn,ml=principled('moss',Base_Color=(.018,.04,.008,1),Roughness=1)
    mz=mn.new('ShaderNodeTexNoise'); mz.inputs['Scale'].default_value=110; mz.inputs['Detail'].default_value=14; mz.inputs['Roughness'].default_value=.8; mcr=mn.new('ShaderNodeValToRGB'); mcr.color_ramp.elements[0].color=(.008,.02,.004,1); mcr.color_ramp.elements[1].color=(.05,.08,.015,1); ml.new(mz.outputs[0],mcr.inputs[0]); ml.new(mcr.outputs[0],mp_.inputs['Base Color']); mb=mn.new('ShaderNodeBump'); mb.inputs[0].default_value=1; mb.inputs[1].default_value=.025; ml.new(mz.outputs[0],mb.inputs['Height']); ml.new(mb.outputs[0],mp_.inputs['Normal'])
    MO=np.array([DOORX+2.1,.15,0]); BL_=[(MO[0]+R.normal(0,.22),MO[1]+R.normal(0,.18),R.uniform(.012,.035),R.uniform(.008,.022)) for _ in range(220)]
    def mh(x,y): return sum(hh*math.exp(-((x-bx)**2+(y-by)**2)/(2*rr**2)) for bx,by,rr,hh in BL_)-.004
    v_,f_=surface(lambda u,v:(MO[0]-.6+1.2*u,MO[1]-.5+1.0*v,mh(MO[0]-.6+1.2*u,MO[1]-.5+1.0*v)),150,125); mesh(s,"moss",v_,f_,moss,True)
    tarm=principled('tar',Base_Color=(.004,.004,.004,1),Roughness=.08,Coat_Weight=1)[0]; potm=principled('pot',Base_Color=(.05,.04,.035,1),Metallic=.8,Roughness=.5)[0]
    TP=MO+[.35,-.25,0]; v_,f_=lathe([(0,0),(.10,0),(.12,.12),(.115,.125),(0,.125)],28); mesh(s,'pot',np.asarray(v_)+TP,f_,potm,True); v_,f_=lathe([(0,.115),(.112,.115),(0,.116)],28); mesh(s,'tar',np.asarray(v_)+TP,f_,tarm,True)
    km,kn,kl=mat('tsmoke'); kn.clear(); ko=kn.new('ShaderNodeOutputMaterial'); kv=kn.new('ShaderNodeVolumePrincipled'); kv.inputs['Color'].default_value=(.18,.17,.16,1); kl.new(kv.outputs[0],ko.inputs['Volume'])
    ktc=kn.new('ShaderNodeTexCoord'); kmp=kn.new('ShaderNodeMapping'); KOFF=kmp.inputs['Location']; kl.new(ktc.outputs['Object'],kmp.inputs[0]); knz=kn.new('ShaderNodeTexNoise'); knz.inputs['Scale'].default_value=3; knz.inputs['Detail'].default_value=8; knz.inputs['Distortion'].default_value=3; kl.new(kmp.outputs[0],knz.inputs['Vector'])
    kgr=kn.new('ShaderNodeMapRange'); kgr.inputs[1].default_value=.50; kgr.inputs[2].default_value=.75; kl.new(knz.outputs[0],kgr.inputs[0]); kdm=kn.new('ShaderNodeMath'); kdm.operation='MULTIPLY'; KD=kdm.inputs[1]; kl.new(kgr.outputs[0],kdm.inputs[0]); kl.new(kdm.outputs[0],kv.inputs['Density'])
    v_,f_=lathe([(0,0),(.12,0),(.5,1.4),(0,1.4)],24); mesh(s,'tsmoke',np.asarray(v_)+TP+[0,0,.12],f_,km,False)
    # moonlight in thin stripes through the barn's planks
    moon=bpy.data.lights.new('moon','SPOT'); moon.color=(.55,.65,1); moon.spot_size=.9; moon.spot_blend=.3; mo=bpy.data.objects.new('moon',moon); s.collection.objects.link(mo); mo.location=(DOORX+1.6,-2.6,2.2); mo.rotation_euler=(Vector((DOORX+1.5,.3,0))-Vector(mo.location)).to_track_quat('-Z','Y').to_euler()
    rf=area(s,(-.9,-1.0,1.8),(0,0,TABLE),1.5,14,(1,.70,.45)).data
    bf_=area(s,(DOORX+1.0,-1.0,1.8),(DOORX+1.2,.2,0),2.0,60,(.50,.58,.85)).data
    mf=area(s,(MO[0],MO[1]-.8,1.4),(MO[0],MO[1],0),1.5,50,(.55,.62,.9)).data
    cm=cam(s,(-.6,-.6,TABLE+.3),(0,0,TABLE),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.004
    WP=[(0,(-.42,-.36,TABLE+.14),(-.08,.10,TABLE+.08)),(.12,(-.20,-.28,TABLE+.09),(.10,-.01,TABLE+.03)),(.22,(.05,-.25,TABLE+.12),(.0,.20,TABLE+.10)),(.32,(.55,-.10,TABLE+.20),(DOORX+.5,.15,.6)),
        (.42,(DOORX-.05,.25,.65),(DOORX+.6,.25,.08)),(.52,(DOORX+.40,.02,.17),(DOORX+.62,.25,.04)),(.60,(DOORX+.80,.05,.32),(HC[0]+.08,HC[1]-.05,.04)),(.70,(DOORX+1.25,-.25,.30),(WO[0],WO[1]+.15,.04)),
        (.80,(DOORX+1.80,-.25,.32),(MO[0]+.2,MO[1]-.1,.08)),(.90,(DOORX+2.15,-.30,.40),(TP[0],TP[1],.40)),(1,(DOORX+2.20,-.32,.48),(TP[0],TP[1],.60))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i/(B-1)
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=2.8
        cl.energy=(22+2*math.sin(i*1.7)+1.5*math.sin(i*3.1))*(1-.85*float(sst(.40,.55,p))); rf.energy=14*(1-.8*float(sst(.38,.52,p))); bl.energy=(10+1*math.sin(i*2.3))*float(sst(.42,.52,p))*(1-.7*float(sst(.75,.9,p)))
        moon.energy=700*float(sst(.26,.42,p)); bf_.energy=60*float(sst(.26,.42,p)); mf.energy=50*float(sst(.62,.80,p))
        for k,o in enumerate(drips): o.scale=(1,1,1); o.location=(0,0,-.012*float(sst(.55,.75,p))*((k%3)+1)/2)
        KD.default_value=8*float(sst(.72,.84,p)); KOFF.default_value=(0,0,-tt*2)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'ed_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_eldf'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
