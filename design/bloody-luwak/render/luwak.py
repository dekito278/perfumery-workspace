# Bloody Luwak (Dekito agreed, 26 Dec 2026): night in a coffee garden, dark red coffee cherries glistening like blood; a
# civet's eyes glowing for a moment between the leaves (no whole animal drawn); beans roasting dark and smoking in an iron pan
# on a clay stove; damp jasmine opening between the beans; then cream (no bottle photo of it yet; it joins the end once he
# sends one).
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
from mathutils import Euler
B=int(os.environ.get('B',200))
PAN=np.array([0,1.0,.16])

def tube(path,rad,nv=8):
    V=[]; n=len(path)
    for i,c in enumerate(path):
        c=np.asarray(c,float); d=np.asarray(path[min(i+1,n-1)],float)-np.asarray(path[max(i-1,0)],float); d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(n-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    return V,[(i*nv+j,i*nv+(j+1)%nv,(i+1)*nv+(j+1)%nv,(i+1)*nv+j) for i in range(n-1) for j in range(nv)]
def surface(fn,nu,nv):
    V=[fn(i/(nu-1),j/(nv-1)) for i in range(nu) for j in range(nv)]
    return V,[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.volume_bounces=0; s.cycles.volume_step_rate=3; s.cycles.volume_max_steps=64; s.view_settings.exposure=.3
    R=np.random.default_rng(91); wbg=s.world.node_tree.nodes['Background']; wbg.inputs[0].default_value=(.010,.014,.022,1)
    ground=principled('soil',Base_Color=(.025,.018,.012,1),Roughness=.95)[0]; mesh(s,'ground',[(-8,-8,0),(8,-8,0),(8,12,0),(-8,12,0)],[(0,1,2,3)],ground,False)
    # coffee shrubs: upright stems, side branches with pairs of glossy leaves, clusters of cherries at the nodes
    bark=principled('bark',Base_Color=(.10,.08,.06,1),Roughness=.8)[0]
    leaf,lp,ln_,ll=principled('leaf',Base_Color=(.03,.08,.03,1),Roughness=.25,Coat_Weight=.6,Coat_Roughness=.1)
    cher=principled('cherry',Base_Color=(.50,.02,.03,1),Roughness=.12,Coat_Weight=1,Coat_Roughness=.03,Subsurface_Weight=.3,Subsurface_Radius=(.02,.004,.004),Subsurface_Scale=.01)[0]
    BV=[];BF=[];LV=[];LF=[];CV=[];CF=[]; cv,cf=ico(2)
    def addto(V,F,vf):
        v_,f_=vf; b=len(V); V.extend(v_); F.extend([tuple(b+q for q in f) for f in f_])
    shrubs=[(-.35,.45),(.38,.55),(-.55,1.5),(.55,1.45),(0,2.3),(-.9,.9),(.95,1.0),(-.2,3.2),(.6,3.0)]+[(R.uniform(-3,3),R.uniform(3.5,8)) for _ in range(14)]
    for (sx,sy) in shrubs:
        H=R.uniform(.9,1.3); addto(BV,BF,tube([(sx,sy,0),(sx+R.normal(0,.03),sy,H)],.012,6))
        for k in range(int(H/.09)):
            z=.25+k*.09; a=R.uniform(0,TAU)+k*2.4; d=np.array([math.cos(a),math.sin(a),0]); L=.30*(1-.5*(z/H))+.05
            pts=[np.array([sx,sy,z])+d*L*u+np.array([0,0,-.06*u*u]) for u in np.linspace(0,1,6)]; addto(BV,BF,tube(pts,.004,4))
            for j,u in enumerate((.3,.55,.8,1.0)):
                c=np.array([sx,sy,z])+d*L*u+np.array([0,0,-.06*u*u]); side=np.array([-d[1],d[0],0])
                for sg in (-1,1):
                    ld=side*sg*.8+d*.4+np.array([0,0,-.15]); ld/=np.linalg.norm(ld); ls=np.cross(ld,[0,0,1]); ls/=np.linalg.norm(ls)
                    def lf(uu,vv,c=c,ld=ld,ls=ls): x=vv*2-1; wd=.028*math.sin(math.pi*min(1,uu*1.03))**.8; return c+ld*.12*uu+ls*wd*x+np.array([0,0,.012*(1-x*x)-.02*uu*uu])
                    addto(LV,LF,surface(lf,8,5))
                if u<.9 and abs(sx)<1.2 and sy<3.5:
                    for q in range(R.integers(3,8)):
                        cc=c+R.normal(0,.012,3)+np.array([0,0,-.012]); r=R.uniform(.010,.013); addto(CV,CF,(list(cv*[r,r,r*1.15]+cc),cf))
    mesh(s,'branches',BV,BF,bark,True); lo=mesh(s,'leaves',LV,LF,leaf,True); m=lo.modifiers.new('t','SOLIDIFY'); m.thickness=.0008; mesh(s,'cherries',CV,CF,cher,True)
    # the civet's eyes: two small glints in the dark between the far leaves, there for a moment
    eye,ep,en,el_=principled('eye',Base_Color=(0,0,0,1),Emission_Color=(.75,1,.35,1)); EYE=ep.inputs['Emission Strength']
    ev,ef=ico(2); E=np.array([.12,2.0,.52]); mesh(s,'eyes',list(ev*.016+E+[-.04,0,0])+list(ev*.016+E+[.04,0,0]),ef+[tuple(len(ev)+q for q in f) for f in ef],eye,True)
    # the clay stove and the iron pan, beans roasting in it
    clay=principled('clay',Base_Color=(.30,.15,.08,1),Roughness=.9)[0]; v_,f_=lathe([(0,0),(.20,0),(.19,.10),(.16,.13),(.15,.135),(.0,.135)],32); mesh(s,'stove',np.asarray(v_)+PAN-[0,0,.175],f_,clay,True)
    iron=principled('iron',Base_Color=(.04,.04,.04,1),Metallic=1,Roughness=.45)[0]; v_,f_=lathe([(0,0),(.08,.003),(.15,.03),(.20,.07),(.205,.072)],40); o=mesh(s,'pan',np.asarray(v_)+PAN-[0,0,.03],f_,iron,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.004
    bm,bp,bn,bl=principled('bean',Roughness=.35,Coat_Weight=.4,Coat_Roughness=.2); ROAST=bp.inputs['Base Color']
    bv0,bf0=ico(2); bv0=np.asarray(bv0)*[.0055,.0042,.0030]; bv0[:,2]-=.0012*np.exp(-(bv0[:,1]/.0010)**2)*(bv0[:,2]>0)      # the crease
    BV=[];BF=[]; NB=1100
    for k in range(NB):
        rr=.16*math.sqrt(R.uniform(0,1)); th=R.uniform(0,TAU); z=.05*(rr/.2)**2+.006+R.uniform(0,.012)*(1-rr/.17)
        Rm=np.array(Euler((R.uniform(-.4,.4),R.uniform(-.4,.4),R.uniform(0,TAU))).to_matrix()); b=len(BV); BV+=list(bv0@Rm.T+PAN-[0,0,.03]+[rr*math.cos(th),rr*math.sin(th),z]); BF+=[tuple(b+q for q in f) for f in bf0]
    mesh(s,'beans',BV,BF,bm,True)
    ember=bpy.data.lights.new('ember','POINT'); ember.color=(1,.35,.08); ember.shadow_soft_size=.15; eo=bpy.data.objects.new('ember',ember); s.collection.objects.link(eo); eo.location=tuple(PAN-[0,0,.10])
    # smoke from the roasting
    km,kn,kl=mat('smoke'); kn.clear(); ko=kn.new('ShaderNodeOutputMaterial'); kv=kn.new('ShaderNodeVolumePrincipled'); kv.inputs['Color'].default_value=(.45,.42,.40,1); kl.new(kv.outputs[0],ko.inputs['Volume'])
    ktc=kn.new('ShaderNodeTexCoord'); kmp=kn.new('ShaderNodeMapping'); KOFF=kmp.inputs['Location']; kl.new(ktc.outputs['Object'],kmp.inputs[0]); knz=kn.new('ShaderNodeTexNoise'); knz.inputs['Scale'].default_value=7; knz.inputs['Detail'].default_value=6; knz.inputs['Distortion'].default_value=1.5; kl.new(kmp.outputs[0],knz.inputs['Vector'])
    ksep=kn.new('ShaderNodeSeparateXYZ'); kl.new(ktc.outputs['Object'],ksep.inputs[0]); kfall=kn.new('ShaderNodeMapRange'); kfall.inputs[1].default_value=-.05; kfall.inputs[2].default_value=.5; kfall.inputs[3].default_value=1; kfall.inputs[4].default_value=0; kl.new(ksep.outputs[2],kfall.inputs[0])
    kgr=kn.new('ShaderNodeMapRange'); kgr.inputs[1].default_value=.52; kgr.inputs[2].default_value=.70; kl.new(knz.outputs[0],kgr.inputs[0]); km1=kn.new('ShaderNodeMath'); km1.operation='MULTIPLY'; kl.new(kgr.outputs[0],km1.inputs[0]); kl.new(kfall.outputs[0],km1.inputs[1])
    kdm=kn.new('ShaderNodeMath'); kdm.operation='MULTIPLY'; KD=kdm.inputs[1]; kl.new(km1.outputs[0],kdm.inputs[0]); kl.new(kdm.outputs[0],kv.inputs['Density'])
    v_,f_=lathe([(0,0),(.17,0),(.30,.55),(0,.55)],24); smo=mesh(s,'smoke',np.asarray(v_)+PAN+[0,0,.0],f_,km,False)
    # jasmine opening between the beans: small white stars, damp
    jm=principled('jasmine',Base_Color=(.95,.94,.88,1),Roughness=.4,Subsurface_Weight=.7,Subsurface_Radius=(.01,.01,.008),Subsurface_Scale=.004,Coat_Weight=.5,Coat_Roughness=.1)[0]
    JS=[(PAN+[.03,-.04,.03],0),(PAN+[-.06,.02,.03],1.1),(PAN+[.08,.05,.035],2.2),(PAN+[-.02,.09,.04],3.0),(PAN+[-.09,-.07,.04],4.1)]
    NPET=7; NU=7; NVv=5; JV=len(JS)*NPET*NU*NVv
    jas=mesh(s,'jasmine',np.zeros((JV,3)),[(base+i*NVv+j,base+i*NVv+j+1,base+(i+1)*NVv+j+1,base+(i+1)*NVv+j) for base in range(0,JV,NU*NVv) for i in range(NU-1) for j in range(NVv-1)],jm,True)
    dew=dewmat(); dv,df=ico(1); DW=[]
    for (c,ro) in JS:
        for q in range(4): a=ro+q*1.7; DW.append(c+[.013*math.cos(a),.013*math.sin(a),.0045])
    dews=mesh(s,'dew',np.zeros((len(DW)*len(dv),3)),[tuple(i*len(dv)+q for q in f) for i in range(len(DW)) for f in df],dew,True)
    # moonlight, a faint warm rim, and the ember under the pan
    moon=bpy.data.lights.new('moon','SUN'); moon.angle=.03; moon.color=(.55,.66,1); moon.energy=2.6; mo=bpy.data.objects.new('moon',moon); s.collection.objects.link(mo); mo.rotation_euler=Vector((.4,.8,-.6)).to_track_quat('-Z','Y').to_euler()
    rim=area(s,(1.2,3.5,1.4),(0,1,.4),1.5,90,(.5,.6,1)).data
    fill=area(s,(-1.5,-1.0,1.6),(0,1,.4),2.0,25,(.45,.55,.9)).data
    cm=cam(s,(0,-.6,.8),(0,1,.6),40 if WIDE else 32,4,1); c=cm.data; c.clip_start=.004
    WP=[(0,(.05,-.55,.75),(0,1.0,.62)),(.12,(-.05,.05,.70),(-.30,.50,.66)),(.20,(.0,.55,.62),(.12,2.0,.52)),(.26,(.05,.75,.52),(.12,2.0,.52)),
        (.36,(.15,.55,.40),(PAN[0],PAN[1],PAN[2]+.01)),(.48,(.08,.72,.30),(PAN[0],PAN[1],PAN[2]+.01)),(.60,(.05,.72,.36),(.0,1.0,.17)),(.72,(.03,.80,.31),(.01,.99,.17)),(.84,(.0,.84,.29),(.02,.99,.17)),(1,(-.02,.85,.29),(.02,.99,.175))]
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i/(B-1)
        lo=fP(p); d=fD(p); d/=np.linalg.norm(d); fd=float(np.exp(fL(p))); cm.location=tuple(lo); cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); c.dof.focus_distance=fd; c.dof.aperture_fstop=2.8
        EYE.default_value=30*float(sst(.17,.20,p))*(1-float(sst(.24,.27,p)))*(0 if .215<p<.222 else 1)
        r=float(sst(.26,.50,p)); col=np.array([.42,.36,.22])*(1-r)**2+np.array([.20,.10,.04])*2*r*(1-r)+np.array([.035,.018,.010])*r*r; ROAST.default_value=(*col,1)
        ember.energy=3+5*float(sst(.26,.32,p))*(1-.6*float(sst(.6,.8,p))); KD.default_value=10*float(sst(.28,.40,p))*(1-.7*float(sst(.55,.70,p))); KOFF.default_value=(0,0,-tt*2.5)
        # jasmine: buds rise between the beans and open one after another
        V=np.zeros((len(JS),NPET,NU,NVv,3)); W=[]
        for k,(cc,ro) in enumerate(JS):
            op=float(sst(.48+.04*k,.64+.04*k,p)); sz=.6+.4*float(sst(.46+.04*k,.56+.04*k,p))*(p>.44)
            for q in range(NPET):
                a0=ro+TAU*q/NPET
                for iu in range(NU):
                    u=iu/(NU-1)
                    for iv in range(NVv):
                        v=iv/(NVv-1)*2-1; ang=a0+v*.32*math.sin(math.pi*min(1,u*1.1))**.6
                        tv=(1-op)*.18+op*1.42; rr_=.020*u*sz; rad=rr_*math.sin(tv)+.08*rr_; z=rr_*math.cos(tv)*.9-.003*u*u*op
                        V[k,q,iu,iv]=cc+[rad*math.cos(ang), rad*math.sin(ang), .004+z]
            if p<.44: V[k]=cc
        jas.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); jas.data.update()
        dw=float(sst(.60,.72,p)); D_=np.concatenate([dv*.0022*dw+q for q in DW]); dews.data.vertices.foreach_set('co',D_.astype(np.float32).ravel()); dews.data.update()
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'lw_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_luwak'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
