# La rose (Dekito agreed, 26 Dec 2026): a garden full of Javanese roses in the morning sun; the camera goes close to one
# rose and right in among its petals, where the nectar shows; a bee comes in and settles; the nectar turns to honey,
# glistening, and honey runs and hangs from a petal's edge; down the wet green stem; back out into the light. The cream
# and the bottle (cut from his own photo) are added in rosepost.py; nothing of the bottle is drawn here.
from sambac import *
B=int(os.environ.get('B',200))

def world(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); g=n.new('ShaderNodeTexCoord')
    sep=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.45
    l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); l.new(b.outputs[0],o.inputs[0]); return b,r

def rot_to(v,nrm):
    z=Vector(nrm).normalized(); q=Vector((0,0,1)).rotation_difference(z); M=np.array(q.to_matrix()); return np.asarray(v)@M.T

def leaf(length,width,n=7,curl=.25):
    V=[];F=[]
    for j in range(n):
        u=j/(n-1); w=width*math.sin(math.pi*min(1,u*1.05))**.8; z=-curl*u*u*length; y=length*u
        V+=[(-w,y,z+abs(w)*.15),(0,y,z),(w,y,z+abs(w)*.15)]
    for j in range(n-1):
        a=j*3; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return V,F

def rose(R,size,n,nu,nv,open_min=.5,spread=1.25,curl0=.2,rc0=.03):
    """A many-petalled rose: petals on the golden angle, the inner ones short and upright round the heart, the outer
    ones long and open, their edges rolled back. Returns points, faces, along-petal (0 base .. 1 tip), across (-1..1),
    and for each petal its angle, openness and the index of its tip point."""
    V=[];F=[];PV=[];PU=[];TIPS=[]
    u=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); UU,VV=np.meshgrid(u,v,indexing='ij')
    for k in range(n):
        t=(k+1)/n; a=k*2.39996+R.normal(0,.06)
        L=size*(.40+.66*t**.8)*(1+R.normal(0,.05)); th0=open_min+spread*t**1.3+R.normal(0,.04); curl=curl0+.9*t
        th=th0+curl*u**2.5; du=1/(nu-1); m=np.concatenate([[th[0]],(th[1:]+th[:-1])/2])
        r=size*(rc0+.10*t)+np.cumsum(np.sin(m)*du)*L-np.sin(m[0])*du*L; z=np.cumsum(np.cos(m)*du)*L-np.cos(m[0])*du*L
        w=size*(.40+.30*t)*np.sin(np.pi/2*np.minimum(1,.02+u/.55))**.6*np.sqrt(np.clip(1-(np.clip(u-.55,0,None)/.47)**2,.05,1)); wv=w[:,None]*VV
        Nr,Nz=-np.cos(th)[:,None],np.sin(th)[:,None]                                             # towards the axis
        disp=-size*(.06+.17*t)*np.abs(VV)**2.2*UU**2+size*.06*(1-t)*(1-VV**2)*UU                    # edges roll back, inner ones cup
        disp+=size*.022*np.sin(7*VV+R.uniform(0,TAU))*UU**3+size*.010*np.sin(13*VV+R.uniform(0,TAU))*UU**2*np.abs(VV)   # a soft ruffle
        rr=r[:,None]+Nr*disp; zz=z[:,None]+Nz*disp; ang=np.clip(wv/np.maximum(rr,size*.02),-1.7,1.7)
        X=np.stack([rr*np.cos(a+ang),rr*np.sin(a+ang),zz-size*.06],-1).reshape(-1,3); b=len(V)
        V+=X.tolist(); PV+=UU.ravel().tolist(); PU+=VV.ravel().tolist()
        for i in range(nu-1):
            for j in range(nv-1): q=b+i*nv+j; F.append((q,q+nv,q+nv+1,q+1))
        TIPS.append((a,t,b+(nu-1)*nv+nv//2))
    return np.array(V),F,np.array(PV),np.array(PU),TIPS

def petal_mat(name):
    m,p,n,l=principled(name,Roughness=.45,Subsurface_Weight=.35,Subsurface_Scale=.004,Sheen_Weight=.55,Sheen_Roughness=.3,Coat_Weight=.15,Coat_Roughness=.25)
    p.inputs['Subsurface Radius'].default_value=(1,.25,.3); p.inputs['Sheen Tint'].default_value=(1,.7,.8,1)
    at=n.new('ShaderNodeAttribute'); at.attribute_name='pv'; r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    e[0].color=(.97,.80,.45,1); e[1].color=(.55,.03,.13,1); k=e.new(.25); k.color=(.80,.12,.26,1); l.new(at.outputs['Fac'],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    tc=n.new('ShaderNodeTexCoord'); vn=n.new('ShaderNodeTexWave'); vn.wave_type='RINGS'; vn.inputs['Scale'].default_value=120; vn.inputs['Distortion'].default_value=3; l.new(tc.outputs['Object'],vn.inputs['Vector'])
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=300; ns.inputs['Detail'].default_value=4; l.new(tc.outputs['Object'],ns.inputs['Vector'])
    b1=n.new('ShaderNodeBump'); b1.inputs[0].default_value=.08; b1.inputs[1].default_value=.0003; l.new(vn.outputs[1],b1.inputs['Height'])
    b2=n.new('ShaderNodeBump'); b2.inputs[0].default_value=.25; b2.inputs[1].default_value=.0002; l.new(ns.outputs[0],b2.inputs['Height']); l.new(b1.outputs[0],b2.inputs['Normal']); l.new(b2.outputs[0],p.inputs['Normal'])
    t=n.new('ShaderNodeBsdfTranslucent'); l.new(r.outputs[0],t.inputs[0]); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.3
    l.new(p.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],n['Material Output'].inputs[0]); return m

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=16; s.view_settings.exposure=.15
    bg,sky=world(s); R=np.random.default_rng(5)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.04; sun.color=(1,.86,.66); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    L=Vector((-.30,-.55,-.78)).normalized(); so.rotation_euler=L.to_track_quat('-Z','Y').to_euler()
    pet=petal_mat('petal'); dew=dewmat(); core=principled('core',Base_Color=(.015,.045,.01,1),Roughness=.85)[0]
    leafm=principled('leaf',Base_Color=(.05,.16,.03,1),Roughness=.32,Coat_Weight=.6,Coat_Roughness=.06,Subsurface_Weight=.15)[0]
    leafm2=principled('leaf2',Base_Color=(.08,.20,.035,1),Roughness=.35,Coat_Weight=.5,Coat_Roughness=.08,Subsurface_Weight=.15)[0]
    stemm=principled('stem',Base_Color=(.10,.24,.05,1),Roughness=.3,Coat_Weight=.8,Coat_Roughness=.05,Subsurface_Weight=.2)[0]
    thornm=principled('thorn',Base_Color=(.35,.10,.06,1),Roughness=.35,Coat_Weight=.5)[0]
    stam=principled('stamen',Base_Color=(.90,.55,.08,1),Roughness=.5,Subsurface_Weight=.3)[0]
    fil=principled('filament',Base_Color=(.95,.85,.45,1),Roughness=.5)[0]
    # nectar: clear like dew (the anthers show through), a bright rim and a spark; it warms to honey gold
    nect,nn,nl=mat('nectar'); nn.clear(); no=nn.new('ShaderNodeOutputMaterial'); ntr=nn.new('ShaderNodeBsdfTransparent'); ntr.inputs[0].default_value=(1,.95,.82,1)
    ngl=nn.new('ShaderNodeBsdfGlossy'); ngl.inputs['Roughness'].default_value=.02; nlw=nn.new('ShaderNodeLayerWeight'); nlw.inputs[0].default_value=.4; nr=nn.new('ShaderNodeValToRGB'); nr.color_ramp.elements[0].color=(.10,.10,.10,1); nr.color_ramp.elements[1].color=(.9,.9,.9,1); nr.color_ramp.elements[1].position=.95
    nl.new(nlw.outputs['Facing'],nr.inputs[0]); nmx=nn.new('ShaderNodeMixShader'); nl.new(nr.outputs[0],nmx.inputs[0]); nl.new(ntr.outputs[0],nmx.inputs[1]); nl.new(ngl.outputs[0],nmx.inputs[2])
    nem=nn.new('ShaderNodeEmission'); nem.inputs[0].default_value=(1,.62,.18,1); nem.inputs[1].default_value=0; nad=nn.new('ShaderNodeAddShader'); nl.new(nmx.outputs[0],nad.inputs[0]); nl.new(nem.outputs[0],nad.inputs[1]); nl.new(nad.outputs[0],no.inputs[0])
    hon=principled('honey',Base_Color=(1,.55,.10,1),Roughness=.04,Transmission_Weight=1,IOR=1.48,Coat_Weight=.4,Coat_Roughness=.02,Emission_Color=(1,.55,.12,1),Emission_Strength=.15)[0]
    # the ground: grass, a soil path that ends at the rose
    gm,gp,gn,gl=principled('grass',Roughness=.7,Sheen_Weight=.5); gtc=gn.new('ShaderNodeTexCoord'); gs=gn.new('ShaderNodeSeparateXYZ'); gl.new(gtc.outputs['Object'],gs.inputs[0])
    ga=gn.new('ShaderNodeMath'); ga.operation='ABSOLUTE'; gl.new(gs.outputs[0],ga.inputs[0]); gnz=gn.new('ShaderNodeTexNoise'); gnz.inputs['Scale'].default_value=3; gnz.inputs['Detail'].default_value=8; gl.new(gtc.outputs['Object'],gnz.inputs['Vector'])
    gad=gn.new('ShaderNodeMath'); gad.operation='MULTIPLY_ADD'; gad.inputs[1].default_value=.35; gl.new(gnz.outputs[0],gad.inputs[0]); gl.new(ga.outputs[0],gad.inputs[2])
    gy=gn.new('ShaderNodeMapRange'); gy.inputs[1].default_value=3.6; gy.inputs[2].default_value=4.6; gy.inputs[3].default_value=0; gy.inputs[4].default_value=2; gl.new(gs.outputs[1],gy.inputs[0])
    gsum=gn.new('ShaderNodeMath'); gsum.operation='ADD'; gl.new(gad.outputs[0],gsum.inputs[0]); gl.new(gy.outputs[0],gsum.inputs[1])
    gk=gn.new('ShaderNodeMapRange'); gk.inputs[1].default_value=.55; gk.inputs[2].default_value=.75; gk.inputs[3].default_value=1; gk.inputs[4].default_value=0; gl.new(gsum.outputs[0],gk.inputs[0])
    gfz=gn.new('ShaderNodeTexNoise'); gfz.inputs['Scale'].default_value=90; gfz.inputs['Detail'].default_value=6; gl.new(gtc.outputs['Object'],gfz.inputs['Vector'])
    gcr=gn.new('ShaderNodeValToRGB'); gcr.color_ramp.elements[0].color=(.03,.09,.015,1); gcr.color_ramp.elements[1].color=(.11,.24,.04,1); gl.new(gfz.outputs[0],gcr.inputs[0])
    gmx=gn.new('ShaderNodeMix'); gmx.data_type='RGBA'; gmx.inputs[7].default_value=(.20,.13,.08,1); gl.new(gk.outputs[0],gmx.inputs[0]); gl.new(gcr.outputs[0],gmx.inputs[6]); gl.new(gmx.outputs[2],gp.inputs['Base Color'])
    gb=gn.new('ShaderNodeBump'); gb.inputs[0].default_value=.7; gb.inputs[1].default_value=.01; gl.new(gfz.outputs[0],gb.inputs['Height']); gl.new(gb.outputs[0],gp.inputs['Normal'])
    nu_,nv_=90,90; V=[];F=[]
    for j in range(nv_):
        for i in range(nu_):
            x=(i/(nu_-1)-.5)*70; y=-8+j/(nv_-1)*70; V.append((x,y,.04*math.sin(x*1.3+y*.7)+.06*math.sin(x*.4-y*.5)))
    for j in range(nv_-1):
        for i in range(nu_-1): a=j*nu_+i; F.append((a,a+1,a+nu_+1,a+nu_))
    mesh(s,'ground',V,F,gm,True)
    # far trees and a hedge behind the garden
    tree=principled('tree',Base_Color=(.04,.11,.025,1),Roughness=.7,Subsurface_Weight=.2)[0]; tv,tf=ico(3)
    for k in range(60):
        x=R.uniform(-30,30); y=R.uniform(30,46); sc=R.uniform(2,4.5); o=mesh(s,'tree',tv*[sc,sc,sc*1.1]+R.normal(0,.035,tv.shape)*sc,tf,tree); o.location=(x,y,sc*R.uniform(.5,1.2))
    # the garden: rose bushes either side of the path, full of roses
    C=Vector((.15,5,.95)); AX=Vector((0,-.35,.94)).normalized(); SIZE=.05
    LV=[[],[]];LF=[[],[]]; GV=[];GF=[];GPV=[];GPU=[]; SV=[];SF=[]
    def add(VV,FF_,v,f): b=len(VV); VV+=np.asarray(v).tolist(); FF_+=[[b+q for q in p] for p in f]
    BU=[(.15,5,.40,.5,.45,.0)]
    while len(BU)<44:
        x=R.choice([-1,1])*R.uniform(.9,7); y=R.uniform(-2.5,30)
        if any((x-a)**2+(y-b)**2<1.2**2 for a,b,*_ in BU): continue
        BU.append((x,y,R.uniform(.45,.75),R.uniform(.5,.8),R.uniform(.45,.7),1))
    for bi,(bx,by,bz,brx,bry,kind) in enumerate(BU):
        brz=bz; nl=1500 if bi==0 else (1300 if abs(by-3)<6 else 700)
        mo_=mesh(s,'bushcore',tv*[brx*.85,bry*.85,brz*1.05],tf,core); mo_.location=(bx,by,0)
        for k in range(nl):
            u=R.normal(size=3); u/=np.linalg.norm(u); u[2]=abs(u[2])*.9+.05; rr_=R.uniform(.3,1)**.5
            p0=np.array([bx+u[0]*brx*rr_,by+u[1]*bry*rr_,.03+u[2]*brz*1.25*rr_])
            ln=R.uniform(.022,.04); v,f=leaf(ln,ln*.32,5,.2); v=rot_to(np.array(v),u+R.normal(0,.5,3))+p0; add(LV[k%2],LF[k%2],v,f)
        if bi==0: continue
        for k in range(int(R.integers(10,18))):
            u=R.normal(size=3); u/=np.linalg.norm(u); u[2]=abs(u[2])+.35; u/=np.linalg.norm(u)
            c=np.array([bx+u[0]*brx,by+u[1]*bry,.03+u[2]*brz*1.25]); sz=R.uniform(.03,.045); bud=R.random()<.25
            v,f,pv,pu,_=rose(R,sz*(.6 if bud else 1),10 if bud else 22,6,5,.08 if bud else .45,.3 if bud else 1.2,.05 if bud else .2)
            v=rot_to(v,u+R.normal(0,.2,3))+c; b=len(GV); GV+=v.tolist(); GF+=[[b+q for q in p] for p in f]; GPV+=pv.tolist(); GPU+=pu.tolist()
    def petals(name,V_,F_,PV_,PU_,sub=0,thick=.0004):
        o=mesh(s,name,V_,F_,pet,True)
        for nm,d in (('pv',PV_),('pu',PU_)): o.data.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.asarray(d,np.float32))
        so_=o.modifiers.new('t','SOLIDIFY'); so_.thickness=thick; so_.offset=0
        if sub: sb=o.modifiers.new('s','SUBSURF'); sb.levels=sb.render_levels=sub
        return o
    petals('garden',GV,GF,GPV,GPU,0,.0006)
    mesh(s,'leaves0',LV[0],LF[0],leafm,True); mesh(s,'leaves1',LV[1],LF[1],leafm2,True)
    # the rose: big, open, many petals
    HV,HF,HPV,HPU,TIPS=rose(np.random.default_rng(21),SIZE,40,16,13,.55,1.15,.25,.15)
    Mrot=np.array(Vector((0,0,1)).rotation_difference(AX).to_matrix()); Hw=HV@Mrot.T+np.array(C)
    petals('rose',Hw,HF,HPV,HPU,1,.0004)
    # its heart: a ring of stamens with gold anthers, and nectar caught among them
    cv,cf=ico(2); FV=[];FF=[];AV=[];AF=[];NV=[];NF=[];RCV=[];RCF=[];TIPZ=[]
    v_,f_=lathe([(0,-SIZE*.06),(SIZE*.17,-SIZE*.06),(SIZE*.15,-SIZE*.035),(SIZE*.06,-SIZE*.02),(0,-SIZE*.018)],28); add(RCV,RCF,v_,f_)
    for k in range(170):
        a=k*2.39996; rr=SIZE*.15*math.sqrt((k+.5)/170); ht=SIZE*R.uniform(.09,.15); tilt=.25+.9*rr/(SIZE*.15)
        d=np.array([math.sin(tilt)*math.cos(a),math.sin(tilt)*math.sin(a),math.cos(tilt)]); b0=np.array([rr*math.cos(a),rr*math.sin(a),-SIZE*.05]); tip=b0+d*ht
        side=np.cross(d,[0,0,1]); side=side/(np.linalg.norm(side)+1e-9)*.00025; q=len(FV); FV+=[b0-side,b0+side,tip+side,tip-side]; FF.append((q,q+1,q+2,q+3))
        add(AV,AF,cv*[.00095,.00095,.0006]+tip,cf); TIPZ.append(tip)
    for k in range(16):
        tp=TIPZ[int(R.integers(20,len(TIPZ)))]; add(NV,NF,cv*R.uniform(.0014,.0024)+tp+[0,0,.0013],cf)
    for k in range(26):
        pi=int(R.integers(0,10)); a=TIPS[pi][0]+R.uniform(-.3,.3); rr=SIZE*R.uniform(.17,.22); add(NV,NF,cv*R.uniform(.0012,.0024)*[1,1,.7]+[rr*math.cos(a),rr*math.sin(a),-SIZE*.03+R.uniform(0,SIZE*.04)],cf)
    recep=principled('recep',Base_Color=(.85,.75,.30,1),Roughness=.45,Subsurface_Weight=.3)[0]
    for nm,VV,FF_,m in (('filaments',FV,FF,fil),('anthers',AV,AF,stam),('recep',RCV,RCF,recep)): o=mesh(s,nm,np.asarray(VV)@Mrot.T+np.array(C),FF_,m,nm=='anthers')
    nec=mesh(s,'nectar',np.asarray(NV)@Mrot.T+np.array(C),NF,nect,True)
    # dew on the petals
    DV=[];DF=[]
    for k in range(160):
        pi=int(R.integers(8,40)); a,t,ti=TIPS[pi]; ui=R.uniform(.35,.9); vi=R.uniform(-.6,.6)
        idx=ti-(16-1)*13-13//2+int(round(ui*15))*13+int(round((vi+1)/2*12)); p0=Hw[idx]; nrm=(np.array(C)+np.array(AX)*SIZE*.6-p0); nrm/=np.linalg.norm(nrm)
        r=R.choice([.0008,.0013,.002,.003],p=[.4,.3,.2,.1]); add(DV,DF,cv*[r,r,r*.7]+p0+nrm*r*.5,cf)
    mesh(s,'dew',DV,DF,dew,True)
    # sepals and the stem, wet and green, with thorns and dew
    for k in range(5):
        a=TAU*k/5+.3; q=[]
        for j in range(8):
            hh=j/7; rr=SIZE*(.10+.55*hh); zz=-SIZE*(.10+.25*hh*hh); wd=SIZE*.06*(1-hh)**.6+.0004
            for dd in (-1,0,1): q.append((rr*math.cos(a)-dd*wd*math.sin(a),rr*math.sin(a)+dd*wd*math.cos(a),zz+(.0008 if dd==0 else 0)))
        mesh(s,'sepal',np.array(q)@Mrot.T+np.array(C),[(j*3+i_,j*3+i_+1,j*3+i_+4,j*3+i_+3) for j in range(7) for i_ in range(2)],stemm)
    STEM=lambda z: np.array([C.x+.025*math.sin((C.z-z)*3.1),C.y+.06*(C.z-z)**1.3*0+.035*(C.z-z),z])
    zs=np.linspace(0,C.z-SIZE*.12,40); ring=[]
    for z in zs:
        c=STEM(z); r=.0045*(1+.25*(1-z/C.z))
        ring+= [tuple(c+[r*math.cos(TAU*i/14),r*math.sin(TAU*i/14),0]) for i in range(14)]
    mesh(s,'stem',ring,[(j*14+i,j*14+(i+1)%14,(j+1)*14+(i+1)%14,(j+1)*14+i) for j in range(len(zs)-1) for i in range(14)],stemm)
    TV=[];TF=[]; tvv,tff=lathe([(.0022,0),(.0012,.003),(.0002,.006),(0,.0065)],8)
    for k in range(16):
        z=R.uniform(.15,C.z-.12); a=R.uniform(0,TAU); c=STEM(z); nrm=np.array([math.cos(a),math.sin(a),.45]); v=rot_to(np.array(tvv),nrm)+c+np.array([math.cos(a),math.sin(a),0])*.004; add(TV,TF,v,tff)
    mesh(s,'thorns',TV,TF,thornm,True)
    SDV=[];SDF=[]
    for k in range(70):
        z=R.uniform(.2,C.z-.1); a=R.uniform(-1.9,-1.2); c=STEM(z); r=R.choice([.0007,.0012,.002],p=[.5,.35,.15]); add(SDV,SDF,cv*[r,r,r*1.3]+c+np.array([math.cos(a),math.sin(a),0])*(.005+r*.4),cf)
    for z,a in ((.62,.2),(.40,2.9),(.78,1.3)):                                                       # a few leaves off the stem, wet
        c=STEM(z)
        for q in range(5):
            ln=R.uniform(.04,.055); v,f=leaf(ln,ln*.36,6,.15); v=np.array(v); aa=a+(q-2)*.45
            v=rot_to(v,np.array([math.cos(aa)*.3,math.sin(aa)*.3,1]))@np.array([[math.cos(aa-math.pi/2),math.sin(aa-math.pi/2),0],[-math.sin(aa-math.pi/2),math.cos(aa-math.pi/2),0],[0,0,1]]).T
            v=v+c+np.array([math.cos(a),math.sin(a),0])*(.012+.02*abs(q-2))+[0,0,-.004*abs(q-2)]
            o=mesh(s,'sleaf',v,f,leafm,True)
            for d_ in range(4):
                uu=R.uniform(.25,.85); p0=v[min(len(v)-1,int(uu*len(v))//3*3+1)]; r=R.choice([.0008,.0014,.0022]); add(SDV,SDF,cv*[r,r,r*.7]+p0+[0,0,r*.6],cf)
    mesh(s,'stemdew',SDV,SDF,dew,True)
    # honey that will run: three outer petals facing the camera, their tips
    cands=sorted([(abs(((a+math.pi/2+math.pi)%TAU)-math.pi),i) for i,(a,t,ti) in enumerate(TIPS) if t>.6])[:3]
    DRIPS=[]; prof0=lambda g:[(.0011,0),(.0009,-.0005),(.0007,-.0015-.006*g)]
    for _,pi in cands:
        tip=Hw[TIPS[pi][2]]; o=mesh(s,'drip',np.zeros((16*12,3)),[(j*16+i,j*16+(i+1)%16,(j+1)*16+(i+1)%16,(j+1)*16+i) for j in range(11) for i in range(16)],hon,True); DRIPS.append((o,tip,R.uniform(0,TAU),R.uniform(.85,1.15)))
    def drip_shape(g,ph,t):
        Ld=.0015+.013*g; rb=.0012+.0016*g; pts=[]
        for j in range(12):
            q=j/11; z=-Ld*q; r=.0010*(1-q)+(.00055)*q
            r=r*(1-sst(.45,.75,q))+rb*sst(.45,.75,q); r=r*math.sqrt(max(0,1-max(0,(q-.80)/.20)**2)) if q<1 else 0
            pts.append((r,z))
        sw=.0006*g*math.sin(t*1.3+ph)
        return np.array([(r*math.cos(TAU*i/16)+sw*(-z/max(Ld,1e-6))**2,r*math.sin(TAU*i/16),z) for r,z in pts for i in range(16)])
    # the bee
    bee=bpy.data.objects.new('bee',None); s.collection.objects.link(bee)
    fur,fp,fn,fl=principled('fur',Roughness=.6,Sheen_Weight=.45,Sheen_Roughness=.6); fp.inputs['Sheen Tint'].default_value=(1,.85,.5,1)
    ftc=fn.new('ShaderNodeTexCoord'); wv=fn.new('ShaderNodeTexWave'); wv.bands_direction='X'; wv.inputs['Scale'].default_value=125; wv.inputs['Distortion'].default_value=.3; fl.new(ftc.outputs['Object'],wv.inputs['Vector'])
    fcr=fn.new('ShaderNodeValToRGB'); E=fcr.color_ramp.elements; E[0].position=.45; E[1].position=.55; E[0].color=(.80,.45,.07,1); E[1].color=(.02,.015,.01,1); fl.new(wv.outputs['Fac'],fcr.inputs[0]); fl.new(fcr.outputs[0],fp.inputs['Base Color'])
    fz=fn.new('ShaderNodeTexNoise'); fz.inputs['Scale'].default_value=2600; fz.inputs['Detail'].default_value=4; fl.new(ftc.outputs['Object'],fz.inputs['Vector']); fb=fn.new('ShaderNodeBump'); fb.inputs[0].default_value=.9; fb.inputs[1].default_value=.0002; fl.new(fz.outputs[0],fb.inputs['Height']); fl.new(fb.outputs[0],fp.inputs['Normal'])
    thx=principled('thorax',Base_Color=(.26,.14,.04,1),Roughness=.75,Sheen_Weight=.5,Sheen_Roughness=.6)[0]
    blk=principled('black',Base_Color=(.015,.012,.01,1),Roughness=.45,Coat_Weight=.4)[0]
    wing=principled('wing',Base_Color=(.95,.95,1,1),Roughness=.02,Transmission_Weight=1,Alpha=.32,IOR=1.3)[0]
    try: bpy.data.materials['wing'].node_tree.nodes['Principled BSDF'].inputs['Thin Film Thickness'].default_value=420
    except Exception: pass
    BP=[]
    def part(v,f,m,loc,sc=None):
        o=mesh(s,'bp',v,f,m,True); o.parent=bee; o.location=loc; BP.append(o); return o
    ev,ef=ico(3)
    part(ev*[.0058,.0037,.0036],ef,fur,(-.0062,0,0)); part(ev*[.0034,.0032,.0031],ef,thx,(0,0,.0002)); part(ev*[.0021,.0024,.0022],ef,blk,(.0050,0,-.0004))
    for sgn in (-1,1): part(ev*[.0012,.0008,.0016],ef,blk,(.0057,sgn*.0017,0))
    for sgn in (-1,1):
        q=[(.0062,sgn*.0006,.0008),(.0075,sgn*.0012,.0030),(.0098,sgn*.0022,.0036)]; vv=[];ff=[]
        for j,c in enumerate(q):
            vv+=[(c[0],c[1],c[2]-.00018),(c[0],c[1],c[2]+.00018)]
        part(vv,[(0,1,3,2),(2,3,5,4)],blk,(0,0,0))
    for k,(lx,sgn) in enumerate([(a,b) for a in (.0022,0,-.0022) for b in (-1,1)]):
        q=[(lx,sgn*.0018,-.0018),(lx+.0006,sgn*.0040,-.0036),(lx+.0004,sgn*.0046,-.0062)]; vv=[]
        for c in q: vv+=[(c[0]-.0002,c[1],c[2]),(c[0]+.0002,c[1],c[2])]
        part(vv,[(0,1,3,2),(2,3,5,4)],blk,(0,0,0))
    WG=[]
    for sgn in (-1,1):
        for big in (1,.7):
            V_=[(0,0,0)]+[(-.0035*big*(1-math.cos(TAU*i/14))*1.0,sgn*.0070*big*math.sin(math.pi*i/14)**.8,0) for i in range(15)]
            V_=[(0,0,0)]+[(-.0034*big+.0034*big*math.cos(math.pi*i/14),sgn*.0068*big*math.sin(math.pi*i/14),0) for i in range(15)]
            o=mesh(s,'wing',V_,[(0,i,i+1) for i in range(1,15)],wing,False); o.parent=bee; o.location=(.0010 if big==1 else -.0008,sgn*.0012,.0030); WG.append((o,sgn,big))
    bee.scale=(1.3,1.3,1.3)
    # pollen and fine specks drifting in the light near the rose
    pol=principled('pollen',Base_Color=(1,.85,.4,1),Emission_Color=(1,.8,.45,1),Emission_Strength=3)[0]; PO=[]
    for k in range(70):
        o=mesh(s,'pol',cv*R.uniform(.0002,.0005),cf,pol,True); o.visible_shadow=False; PO.append((o,np.array(C)+R.normal(0,[.08,.08,.06]),R.uniform(0,TAU),R.uniform(.5,1.5)))
    # light near the lens for the close views, soft and warm
    fill=area(s,(C.x-.3,C.y-.5,C.z+.5),tuple(C),.6,0,(1,.85,.7)).data
    hl=bpy.data.lights.new('heart','POINT'); hl.shadow_soft_size=.004; hl.color=(1,.88,.7); ho=bpy.data.objects.new('heart',hl); s.collection.objects.link(ho); ho.location=tuple(np.array(C)+np.array(AX)*.035+np.array([-.01,-.008,0]))
    cm=cam(s,(0,-3,.75),(0,8,.85),34 if WIDE else 26,2.8,6); c=cm.data; c.clip_start=.001
    # where the bee comes from, sits, and leaves (in the rose's frame: x across, y towards the camera's side, z along the axis)
    def rpt(x,y,z): return np.array(C)+Mrot@np.array([x,y,z])
    LAND=rpt(.004,-.002,.0145)
    # the camera's way: down the path, to the rose, into its heart, to the honey, down the stem, back up into the light
    dp=DRIPS[0][1]
    def D(v,d): v=np.array(v,float); return np.array(C)+v/np.linalg.norm(v)*d
    WP=[(0,(0,-3,.72),(0,8,.85)),(.08,(.04,.4,.85),(.12,6,.92)),(.15,tuple(D((0,-.94,.33),.30)),tuple(C)),(.22,tuple(D((0,-.62,.78),.115)),tuple(C)),
        (.28,tuple(D((.06,-.33,.94),.052)),tuple(np.array(C)+np.array(AX)*.004)),(.36,tuple(D((.12,-.30,.94),.047)),tuple(np.array(C)+np.array(AX)*.005)),
        (.44,tuple(D((.05,-.40,.92),.05)),tuple(np.array(C)+np.array(AX)*.004)),(.50,tuple(dp+np.array([.0,-.050,.010])),tuple(dp+np.array([0,0,-.007]))),
        (.55,tuple(dp+np.array([.004,-.058,-.004])),tuple(dp+np.array([0,0,-.012]))),(.60,(C.x,C.y-.10,.70),(C.x+.01,C.y,.68)),(.66,(C.x+.012,C.y-.11,.50),(C.x+.01,C.y,.48)),
        (.74,(.13,4.55,1.02),tuple(C)),(.86,(.09,3.5,1.32),(.15,7,1.0)),(1,(.05,2.9,1.55),(.15,8,1.2))]
    from scipy.interpolate import PchipInterpolator as PI
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def path(p): lo=fP(p); d=fD(p); d/=np.linalg.norm(d); return lo,lo+d*float(np.exp(fL(p))),float(np.exp(fL(p)))
    BEE=[(.29,rpt(.07,.05,.06)),(.33,rpt(.030,.012,.036)),(.37,rpt(.010,.000,.022)),(.39,LAND),(.55,LAND+Mrot@np.array([-.003,.002,0])),(.60,rpt(-.05,.03,.07)),(.64,rpt(-.12,.05,.14))]
    fB=PI([b_[0] for b_ in BEE],np.array([b_[1] for b_ in BEE]))

    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo,ai,fd=path(p); cm.location=tuple(lo); cm.rotation_euler=(Vector(ai)-Vector(lo)).to_track_quat('-Z','Y').to_euler()
        close=float(sst(.15,.26,p)-sst(.66,.74,p)); c.dof.focus_distance=fd; c.dof.aperture_fstop=2.8+9*close
        # the light: morning gold, brighter and softer at the end, where it turns to cream
        end=float(sst(.72,1,p)); sun.energy=5+2.5*end
        warm=np.array([1,.86,.62]); sky.color_ramp.elements[0].color=(*(np.array([1,.88,.70])*.9),1); sky.color_ramp.elements[1].color=(*(np.array([.42,.58,.85])*(1-end)+warm*end),1); bg.inputs[1].default_value=.9+.9*end
        fill.energy=3*close; hl.energy=.07*float(sst(.18,.26,p)-sst(.50,.56,p))
        # nectar, then honey: it swells, warms and glows a little once the bee is there
        hk=float(sst(.38,.50,p)); ntr.inputs[0].default_value=(1,.95-.30*hk,.82-.62*hk,1); nem.inputs[1].default_value=.8*hk; nec.scale=(1,1,1)
        for o,tip,ph,sp in DRIPS:
            g=float(sst(.40,.62,p))*sp; setv(o,drip_shape(min(g,1.15),ph,tt)); o.location=tuple(tip)
        # the bee: in flight its wings are a blur, settled they lie back
        on=.29<=p<=.66; bee.hide_render=not on
        if on:
            pos=fB(min(max(p,.29),.64)); d=fB(min(p+.01,.64))-pos; sit=.39<=p<=.55
            if sit: fw=np.array(Mrot@np.array([-1,.4,0])); up=np.array(AX)
            else: fw=d/(np.linalg.norm(d)+1e-9); up=np.array([0,0,1])
            bee.location=tuple(pos+(np.array(AX)*.0004*math.sin(tt*3) if sit else np.array([0,0,.0008*math.sin(tt*5)])))
            q=Vector(fw).to_track_quat('X','Z'); bee.rotation_euler=q.to_euler()
            for o,sgn,big in WG:
                if sit: o.rotation_euler=(sgn*.10,0,sgn*(-.9+.05*math.sin(tt*7)))
                else: o.rotation_euler=(sgn*(.9*math.sin(i*2.7+big)+.2),0,sgn*.2)
                o.hide_render=False
        for o,c0,ph,sp in PO:
            o.location=tuple(c0+np.array([.02*math.sin(tt*.3*sp+ph),.02*math.cos(tt*.27*sp+ph),.01*math.sin(tt*.2+ph)]))
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'r_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_rose'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
