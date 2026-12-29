# Samhain (Dekito agreed, 26 Dec 2026): a misty night field, a fire in the middle, a ring of standing figures as dark faceless
# silhouettes only; apples, pumpkins and spilled rum on the ground; the camera circles the ring and the silhouettes are one more
# than before; the fire shrinks, sugar burns, coffin wood; then cream and the bottle (cut from his photo) in samhainpost.py.
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
B=int(os.environ.get('B',200))
RING=1.25; NFIG=8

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

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=3; s.cycles.volume_max_steps=64; s.view_settings.exposure=-.3
    R=np.random.default_rng(111); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.012,.016,.03,1)
    gm,gp,gn,gl=principled('field',Roughness=.95)
    gz=gn.new('ShaderNodeTexNoise'); gz.inputs['Scale'].default_value=4; gz.inputs['Detail'].default_value=6; gcr=gn.new('ShaderNodeValToRGB'); gcr.color_ramp.elements[0].color=(.02,.025,.012,1); gcr.color_ramp.elements[1].color=(.04,.05,.02,1); gl.new(gz.outputs[0],gcr.inputs[0]); gl.new(gcr.outputs[0],gp.inputs['Base Color'])
    mesh(s,'field',[(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[(0,1,2,3)],gm,False)
    grass=principled('grass',Base_Color=(.05,.07,.03,1),Roughness=.6)[0]; GV=[];GF=[]
    for k in range(7000):
        r=math.sqrt(R.uniform(.5,36)); a=R.uniform(0,TAU); x=r*math.cos(a); y=r*math.sin(a)
        if r<.55: continue
        hh=R.uniform(.04,.16)*(1 if r>1.0 else .5); lean=R.normal(0,.3,2); ww=.003; b=len(GV)
        for i in range(4): u=i/3; GV+=[(x+lean[0]*hh*u*u-ww*(1-u),y+lean[1]*hh*u*u,hh*u),(x+lean[0]*hh*u*u+ww*(1-u),y+lean[1]*hh*u*u,hh*u)]
        GF+=[(b+2*i,b+2*i+1,b+2*i+3,b+2*i+2) for i in range(3)]
    mesh(s,'grass',GV,GF,grass,True)
    # the fire: logs, flames that flicker, a light
    wood=principled('wood',Base_Color=(.025,.015,.01,1),Roughness=.8)[0]; CH=[]
    chm,chp,chn,chl=principled('coffin',Base_Color=(.025,.018,.012,1),Roughness=.6)
    for k in range(7):
        a=TAU*k/7; d=np.array([math.cos(a),math.sin(a),0]); v_,f_=tube([d*.28+[0,0,.02],d*.02+[0,0,.24]],.028,10); mesh(s,'log',v_,f_,wood,True)
    # old planks of coffin wood laid on the fire at the end
    V=[];F=[]
    for k in range(4):
        a=.4+k*.8; v_,f_=box((.08*math.cos(a),.08*math.sin(a),.08+.02*k),(.42,.09,.018)); b=len(V); V+=v_; F+=[tuple(b+q for q in f) for f in f_]
    planks=mesh(s,'planks',V,F,chm,True)
    flm,fln,fll=mat('flame'); fln.clear(); fo=fln.new('ShaderNodeOutputMaterial'); fe=fln.new('ShaderNodeEmission'); fe.inputs['Color'].default_value=(1,.45,.12,1); FE=fe.inputs['Strength']
    flw=fln.new('ShaderNodeLayerWeight'); flw.inputs[0].default_value=.25; fmix=fln.new('ShaderNodeMixShader'); ftr=fln.new('ShaderNodeBsdfTransparent'); fll.new(flw.outputs['Facing'],fmix.inputs[0]); fll.new(fe.outputs[0],fmix.inputs[1]); fll.new(ftr.outputs[0],fmix.inputs[2]); fll.new(fmix.outputs[0],fo.inputs['Surface'])
    flames=[]
    for k in range(9):
        a=TAU*k/9+R.uniform(-.2,.2); rr=R.uniform(.0,.12); hh=R.uniform(.22,.42); v_,f_=lathe([(0,0),(.035,.03),(.03,hh*.4),(.012,hh*.8),(0,hh)],14)
        o=mesh(s,'flame',np.asarray(v_),f_,flm,True); o.location=(rr*math.cos(a),rr*math.sin(a),.12); flames.append((o,R.uniform(0,6),hh))
    fire=bpy.data.lights.new('fire','POINT'); fire.color=(1,.50,.18); fire.shadow_soft_size=.15; fo_=bpy.data.objects.new('fire',fire); s.collection.objects.link(fo_); fo_.location=(0,0,.35)
    # the figures: tall, cloaked, faceless; dark silhouettes only
    fig=principled('figure',Base_Color=(.002,.002,.0025,1),Roughness=1,Specular_IOR_Level=0)[0]; cv,cf=ico(3)
    def figure(a,h,name):
        c=np.array([RING*math.cos(a),RING*math.sin(a),0]); V=[];F=[]
        v_,f_=lathe([(0,0),(.25,0),(.22,.45*h),(.20,.76*h),(.17,.82*h),(.08,.86*h),(0,.86*h)],20); V+=list(np.asarray(v_)+c); F+=f_
        b=len(V); V+=list(cv*[.075,.075,.095]+c+[0,0,.92*h]); F+=[tuple(b+q for q in f) for f in cf]
        b=len(V); hv,hf=lathe([(0,0),(.14,.0),(.135,.12),(.10,.21),(.04,.25),(0,.255)],16); V+=list(np.asarray(hv)+c+[0,0,.84*h]); F+=[tuple(b+q for q in f) for f in hf]       # a hood
        return mesh(s,name,V,F,fig,True)
    for k in range(NFIG): figure(TAU*k/NFIG+.59,R.uniform(1.6,1.8),'fig')
    extra=figure(TAU*(4.5)/NFIG+.59,1.75,'extra')            # the one too many, standing in the gap
    # food inside the circle: apples, pumpkins, a tipped bottle and spilled rum
    ap,app,apn,apl=principled('apple',Base_Color=(.30,.03,.02,1),Roughness=.3,Coat_Weight=.6,Coat_Roughness=.15)
    SUG=apn.new('ShaderNodeMix'); SUG.data_type='RGBA'; SUG.inputs[6].default_value=(.30,.03,.02,1); SUG.inputs[7].default_value=(.04,.015,.005,1); apl.new(SUG.outputs[2],app.inputs['Base Color'])
    av,af=ico(3); av=np.asarray(av)*[.035,.035,.032]; av[:,2]-=.008*np.exp(-((av[:,0]**2+av[:,1]**2)/.0002))*np.sign(av[:,2]); AV=[];AF=[]
    APP=[(.62,.10),(.66,-.05),(.55,-.20),(-.55,.35),(-.60,.22),(.10,-.62),(.22,.60)]
    for (x,y) in APP: b=len(AV); AV+=list(av+[x,y,.032]); AF+=[tuple(b+q for q in f) for f in af]
    mesh(s,'apples',AV,AF,ap,True)
    pk=principled('pumpkin',Base_Color=(.55,.20,.03,1),Roughness=.5,Coat_Weight=.3)[0]
    for (x,y,sc) in ((-.45,-.45,1.0),(.48,.42,.8),(-.15,.66,.7)):
        pv,pf=lathe([(0,0),(.08,.005),(.12,.04),(.12,.08),(.08,.115),(0,.11)],32); pv=np.asarray(pv); ang=np.arctan2(pv[:,1],pv[:,0]); rad=np.hypot(pv[:,0],pv[:,1]); f=1-.07*np.abs(np.sin(ang*5))
        pv[:,0]=rad*f*np.cos(ang); pv[:,1]=rad*f*np.sin(ang); mesh(s,'pumpkin',pv*sc+[x,y,0],pf,pk,True)
    gls=principled('bottle',Base_Color=(.15,.08,.03,1),Roughness=.05,Transmission_Weight=.8,IOR=1.45)[0]; bv,bf=lathe([(0,0),(.035,0),(.035,.16),(.012,.20),(.012,.25),(0,.25)],20)
    bo=mesh(s,'rumbottle',bv,bf,gls,True); bo.location=(.35,-.45,.035); bo.rotation_euler=(math.pi/2,0,.7)
    rum=principled('spilled',Base_Color=(.35,.12,.02,1),Roughness=.02,Coat_Weight=1)[0]; pv_,pf_=lathe([(0,.001),(.12,.001),(0,.0012)],32); po=mesh(s,'puddle',np.asarray(pv_)*[1.4,1,1],pf_,rum,True); po.location=(.47,-.58,0)
    # mist over the field
    mm,mn,ml=mat('mist'); mn.clear(); mo_=mn.new('ShaderNodeOutputMaterial'); ms=mn.new('ShaderNodeVolumeScatter'); ms.inputs['Color'].default_value=(.75,.78,.88,1); ml.new(ms.outputs[0],mo_.inputs['Volume'])
    mtc=mn.new('ShaderNodeTexCoord'); mnz=mn.new('ShaderNodeTexNoise'); mnz.inputs['Scale'].default_value=.6; mnz.inputs['Detail'].default_value=3; ml.new(mtc.outputs['Object'],mnz.inputs['Vector']); msp=mn.new('ShaderNodeSeparateXYZ'); ml.new(mtc.outputs['Object'],msp.inputs[0])
    mz=mn.new('ShaderNodeMapRange'); mz.inputs[1].default_value=.0; mz.inputs[2].default_value=.8; mz.inputs[3].default_value=1; mz.inputs[4].default_value=.15; ml.new(msp.outputs[2],mz.inputs[0])
    mgr=mn.new('ShaderNodeMapRange'); mgr.inputs[1].default_value=.35; mgr.inputs[2].default_value=.7; ml.new(mnz.outputs[0],mgr.inputs[0]); mm1=mn.new('ShaderNodeMath'); mm1.operation='MULTIPLY'; ml.new(mgr.outputs[0],mm1.inputs[0]); ml.new(mz.outputs[0],mm1.inputs[1])
    mdm=mn.new('ShaderNodeMath'); mdm.operation='MULTIPLY'; MD=mdm.inputs[1]; ml.new(mm1.outputs[0],mdm.inputs[0]); ml.new(mdm.outputs[0],ms.inputs['Density'])
    v_,f_=box((0,0,.6),(16,16,1.2)); mesh(s,'mist',v_,f_,mm,False)
    moon=bpy.data.lights.new('moon','SUN'); moon.angle=.02; moon.color=(.6,.7,1); moon.energy=.35; mo=bpy.data.objects.new('moon',moon); s.collection.objects.link(mo); mo.rotation_euler=Vector((-.4,.6,-.5)).to_track_quat('-Z','Y').to_euler()
    cm=cam(s,(0,-5,.6),(0,0,.6),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.01; c.clip_end=80
    def ring_cam(ang,r,z,lz): return np.array([r*math.sin(ang),-r*math.cos(ang),z]),np.array([0,0,lz])
    WP=[(0,ring_cam(0,5.2,.55,.75)),(.12,ring_cam(.10,3.4,.50,.70)),(.22,ring_cam(.25,2.2,.65,.40)),(.32,ring_cam(.45,.95,.55,.05)),(.42,ring_cam(.75,.80,.28,.03)),
        (.50,ring_cam(1.2,3.2,.80,.70)),(.58,ring_cam(2.1,3.4,.85,.72)),(.66,ring_cam(3.0,3.3,.80,.70)),(.74,ring_cam(3.9,1.1,.45,.15)),(.84,ring_cam(4.2,.75,.42,.08)),(1,ring_cam(4.35,.70,.50,.10))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1][0] for w_ in WP]); L_=np.array([w_[1][1] for w_ in WP])
    A_=np.unwrap(np.arctan2(P_[:,0],-P_[:,1])); Rr=np.hypot(P_[:,0],P_[:,1]); fA=PI(T,A_); fR=PI(T,Rr); fZ=PI(T,P_[:,2]); fLz=PI(T,L_[:,2])
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i/(B-1)
        a=float(fA(p)); r=float(fR(p)); lo=np.array([r*math.sin(a),-r*math.cos(a),float(fZ(p))]); look=np.array([0,0,float(fLz(p))])
        cm.location=tuple(lo); d=look-lo; cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=float(np.linalg.norm(d)); c.dof.aperture_fstop=2.8
        dim=1-.8*float(sst(.70,.86,p))
        for o,ph,hh in flames: o.scale=(1,1,dim*(.8+.25*math.sin(i*1.9+ph)+.1*math.sin(i*4.3+ph*2))); o.location.z=.12
        FE.default_value=4.5*dim+1; fire.energy=(70+12*math.sin(i*2.1))*dim+6
        extra.hide_render= p<.55                      # one more than before, once the camera has gone round
        SUG.inputs[0].default_value=float(sst(.72,.86,p)); planks.hide_render= p<.70
        MD.default_value=.22
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'sh_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_samhain'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
