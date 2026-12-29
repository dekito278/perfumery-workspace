# HUG N°1 (Dekito agreed, 29 Dec 2026): a delivery room. No baby, no person, no blood is drawn. A white, cold, silent room in
# blue light, the wall clock's hands stopped; a steel tray of instruments, a cold glint; a sink, a white bar of soap, soft foam,
# baby powder drifting in the light; the infant warmer's lamp comes on orange over a folded white swaddle and the whole room
# turns warm; a drop of milk falls into a small bowl and swirls; pulling back, morning light at the window, the clock moving
# again; then cream (hugpost.py).
from sambac import *
from scipy.interpolate import PchipInterpolator as PI
from mathutils import Euler
B=int(os.environ.get('B',200))

def tube(path,rad,nv=8,closed=False):
    V=[]; n=len(path)
    for i,c in enumerate(path):
        c=np.asarray(c,float)
        if closed: d=np.asarray(path[(i+1)%n],float)-np.asarray(path[(i-1)%n],float)
        else: d=np.asarray(path[min(i+1,n-1)],float)-np.asarray(path[max(i-1,0)],float)
        d/=np.linalg.norm(d)+1e-9
        a=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.cross(d,[1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); r=rad(i/(n-1)) if callable(rad) else rad
        for j in range(nv): t=TAU*j/nv; V.append(c+r*(math.cos(t)*a+math.sin(t)*b))
    m=n if closed else n-1
    return V,[(i*nv+j,i*nv+(j+1)%nv,((i+1)%n)*nv+(j+1)%nv,((i+1)%n)*nv+j) for i in range(m) for j in range(nv)]
def box(c,sz):
    c=np.asarray(c,float); h=np.asarray(sz,float)/2; V=[c+h*np.array([x,y,z]) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    return V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
class Acc:
    def __init__(s): s.V=[]; s.F=[]
    def add(s,v,f): b=len(s.V); s.V+=list(map(tuple,np.asarray(v,float))); s.F+=[tuple(b+q for q in x) for x in f]
    def make(s,sc,name,m,smooth=True): return mesh(sc,name,s.V,s.F,m,smooth)
def emis(name,col,strength):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); e.inputs['Color'].default_value=(*col,1); e.inputs['Strength'].default_value=strength; l.new(e.outputs[0],o.inputs['Surface']); return m,e.inputs['Strength'],e.inputs['Color']
def alight(s,name,loc,look,size,energy,col,sy=None):
    o=area(s,loc,look,size,energy,col,sy); return o.data

CLK=np.array([-.8,3.97,2.2])
def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.view_settings.exposure=-.9; s.cycles.max_bounces=6; s.cycles.diffuse_bounces=3
    R=np.random.default_rng(1); s.world.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.05,1)
    # the room: pale tiled floor, white walls, a window on the left wall
    fm,fp,fn,fl=principled('floor',Roughness=.25)
    ft=fn.new('ShaderNodeTexBrick'); ft.inputs['Scale'].default_value=3.2; ft.inputs['Mortar Size'].default_value=.012; ft.inputs['Color1'].default_value=(.62,.64,.66,1); ft.inputs['Color2'].default_value=(.58,.6,.62,1); ft.inputs['Mortar'].default_value=(.4,.42,.44,1)
    fc=fn.new('ShaderNodeTexCoord'); fl.new(fc.outputs['Object'],ft.inputs['Vector']); fl.new(ft.outputs[0],fp.inputs['Base Color'])
    mesh(s,'floor',[(-3,-3,0),(3,-3,0),(3,4,0),(-3,4,0)],[(0,1,2,3)],fm,False)
    wall=principled('wall',Base_Color=(.78,.8,.8,1),Roughness=.7)[0]; W=Acc()
    W.add([(-3,4,0),(3,4,0),(3,4,3),(-3,4,3)],[(0,1,2,3)]); W.add([(3,-3,0),(3,4,0),(3,4,3),(3,-3,3)],[(0,3,2,1)])
    W.add([(-3,-3,3),(3,-3,3),(3,4,3),(-3,4,3)],[(0,3,2,1)])
    # left wall with a window hole (y 0.6..2.4, z 1.0..2.4)
    for (y0,y1,z0,z1) in ((-3,.6,0,3),(2.4,4,0,3),(.6,2.4,0,1.0),(.6,2.4,2.4,3)): W.add([(-3,y0,z0),(-3,y1,z0),(-3,y1,z1),(-3,y0,z1)],[(0,1,2,3)])
    W.make(s,'walls',wall,False)
    trim=principled('trim',Base_Color=(.55,.6,.62,1),Roughness=.4)[0]; T=Acc()
    T.add(*box((0,3.96,.06),(6,.06,.12))); T.add(*box((2.96,.5,.06),(.06,7,.12)))
    for z in (1.0,2.4): T.add(*box((-2.97,1.5,z),(.08,1.9,.06)))
    for y in (.6,1.5,2.4): T.add(*box((-2.97,y,1.7),(.08,.05,1.45)))
    T.make(s,'trim',trim,False)
    sky,SKYS,SKYC=emis('sky',(.06,.09,.22),1.0); mesh(s,'sky',[(-3.4,.4,.8),(-3.4,2.6,.8),(-3.4,2.6,2.6),(-3.4,.4,2.6)],[(0,1,2,3)],sky,False)
    # the wall clock
    cf=principled('clockface',Base_Color=(.9,.9,.88,1),Roughness=.5)[0]; ck=principled('clockrim',Base_Color=(.03,.03,.035,1),Roughness=.3,Metallic=.5)[0]
    dv,df=lathe([(0,0),(.26,0),(.26,.012),(0,.012)],48); dv=np.asarray(dv)[:,[0,2,1]]; mesh(s,'face',dv*[1,-1,1]+CLK,df,cf,True)
    rv,rf=tube([CLK+[.27*math.cos(a),-.02,.27*math.sin(a)] for a in np.linspace(0,TAU,48,endpoint=False)],.018,8,True); TK=Acc(); TK.add(rv,rf)
    for k in range(12):
        a=TAU*k/12; L_=.05 if k%3==0 else .028; c=CLK+[.215*math.sin(a),-.014,.215*math.cos(a)]
        v_,f_=box((0,0,0),(.012,.004,L_)); v_=np.asarray(v_)@np.array(Euler((0,a,0)).to_matrix()).T+c; TK.add(v_,f_)
    TK.make(s,'clockrim',ck,True)
    def hand(name,L,wd,m,dy):
        v_,f_=box((0,0,L/2-.03),(wd,.004,L)); o=mesh(s,name,v_,f_,m,False); o.location=tuple(CLK+[0,-.014-dy,0]); return o
    redm=principled('second',Base_Color=(.5,.05,.04,1),Roughness=.4)[0]
    hh=hand('hour',.13,.014,ck,.0); mh=hand('minute',.19,.009,ck,.004); sh=hand('secondhand',.21,.004,redm,.008)
    # the steel trolley and its tray: a kidney dish, scissors, a clamp, gauze
    steel=principled('steel',Base_Color=(.8,.82,.85,1),Metallic=1,Roughness=.16)[0]; ST=Acc()
    TR=np.array([1.0,1.5,.88])
    ST.add(*box(TR+[0,0,-.01],(.62,.42,.012)))
    for sx in (-1,1): ST.add(*box(TR+[sx*.31,0,.012],(.01,.42,.03)))
    for sy in (-1,1): ST.add(*box(TR+[0,sy*.21,.012],(.62,.01,.03)))
    for sx in (-1,1):
        for sy in (-1,1): ST.add(*tube([TR+[sx*.29,sy*.19,-.02],TR+[sx*.29,sy*.19,-.86]],.012,8))
    ST.add(*box(TR+[0,0,-.55],(.6,.4,.01)))
    kv,kf=lathe([(0,0),(.05,0),(.075,.012),(.085,.03),(.088,.034),(0,.006)],40); kv=np.asarray(kv); ang=np.arctan2(kv[:,1],kv[:,0]); kv[:,0]*=1.6; kv[:,1]*=.9-.25*np.cos(ang)**2*(kv[:,1]>0)
    ST.add(kv+TR+[-.12,.04,.005],kf)
    for a,off in ((.3,0),(-.3,.0)):                                   # scissors: two blades crossing, two rings
        d=np.array([math.cos(.5+a*.2),math.sin(.5+a*.2),0]); c=TR+[.13,-.06,.012]
        ST.add(*tube([c-d*.02,c+d*.11],lambda u:.004*(1-.6*u),6)); ST.add(*tube([c-d*.02,c-d*.06+[0,a*.06,0]],.0035,6))
        rc=c-d*.075+[0,a*.07,0]; ST.add(*tube([rc+[.016*math.cos(t),.016*math.sin(t),0] for t in np.linspace(0,TAU,20,endpoint=False)],.003,6,True))
    c=TR+[.18,.1,.012]; ST.add(*tube([c,c+[.12,.02,0]],.0035,6)); ST.add(*tube([c+[0,.012,0],c+[.12,.03,0]],.0035,6))
    ST.make(s,'steel',steel,True)
    gz=principled('gauze',Base_Color=(.9,.9,.9,1),Roughness=.9,Sheen_Weight=.5)[0]; G=Acc()
    for k in range(3): G.add(*box(TR+[-.17+k*.004,-.11,.016+k*.006],(.11,.11,.006)))
    G.make(s,'gauze',gz,False)
    # the sink on the right wall, a bar of soap and soft foam
    cer=principled('ceramic',Base_Color=(.88,.9,.9,1),Roughness=.12,Coat_Weight=.5)[0]
    sv,sf=lathe([(0,.0),(.12,.0),(.2,.06),(.24,.14),(.25,.16),(.27,.16),(.27,.19)],40); sv=np.asarray(sv)*[1,.75,1]; SK=np.array([2.62,2.5,.68]); mesh(s,'sink',sv+SK,sf,cer,True)
    ST2=Acc(); ST2.add(*tube([SK+[.27,0,.19],SK+[.27,0,.42],SK+[.13,0,.44]],.014,10)); ST2.make(s,'tap',steel,True)
    soap=principled('soap',Base_Color=(.93,.92,.9,1),Roughness=.35,Subsurface_Weight=.4,Subsurface_Radius=(.05,.05,.05))[0]
    sbv,sbf=ico(3); sbv=np.asarray(sbv)*[.045,.03,.014]; SO=np.array([2.88,2.0,.93]); mesh(s,'soap',sbv+SO,sbf,soap,True)
    ST2b=Acc(); ST2b.add(*box(SO+[.0,0,-.018],(.2,.32,.02))); ST2b.make(s,'dish',cer,False)
    foam=principled('foam',Base_Color=(.97,.97,.97,1),Roughness=.05,Transmission_Weight=.6,IOR=1.33,Coat_Weight=1)[0]; FO=Acc(); fv,ff=ico(2)
    for k in range(70): r=R.uniform(.002,.007); FO.add(fv*r+SO+[R.normal(0,.016),R.normal(0,.01),.012+abs(R.normal(0,.004))],ff)
    FO.make(s,'foam',foam,True)
    # baby powder drifting in the light over the sink (moved each frame)
    pw,PWS,_=emis('powder',(1,1,1),.0); NPW=500; PA=Acc(); pv0=np.asarray(ico(1)[0])*.0015
    for k in range(NPW): PA.add(pv0,ico(1)[1])
    powder=PA.make(s,'powder',pw,True); PP=np.c_[R.normal(2.7,.15,NPW),R.normal(2.05,.18,NPW),R.uniform(.9,1.5,NPW)]; PS_=R.uniform(.5,1.5,NPW)
    pwm=principled('powderdust',Base_Color=(1,1,1,1),Roughness=1,Emission_Color=(1,.97,.95,1),Emission_Strength=.3)[0]; powder.data.materials[0]=pwm
    # the infant warmer: a white platform, a folded swaddle, the lamp hood above; a small bowl of milk beside the swaddle
    plas=principled('plastic',Base_Color=(.85,.87,.88,1),Roughness=.3)[0]; WA=np.array([-1.2,2.05,.9]); P_=Acc()
    P_.add(*box(WA+[0,0,-.03],(.8,.55,.06))); P_.add(*box(WA+[0,0,-.47],(.12,.12,.84)))
    for sy in (-1,1): P_.add(*box(WA+[0,sy*.27,.06],(.8,.015,.12)))
    P_.add(*box(WA+[.38,0,.06],(.015,.55,.12))); P_.add(*tube([WA+[-.36,-.2,0],WA+[-.36,-.2,1.0],WA+[-.1,-.2,1.05]],.025,8))
    hv,hf=lathe([(0,.0),(.17,.0),(.2,-.05),(.2,-.06)],32); P_.add(np.asarray(hv)*[1.2,1,1]+WA+[.05,-.05,1.05],hf)
    P_.make(s,'warmer',plas,True)
    lampm,LAMPS,_=emis('lamp',(1,.5,.18),0); lv,lf=lathe([(0,-.045),(.17,-.045),(0,-.05)],32); mesh(s,'lampface',np.asarray(lv)*[1.2,1,1]+WA+[.05,-.05,1.05],lf,lampm,True)
    warm=alight(s,'warmlight',tuple(WA+[.05,-.05,.98]),tuple(WA+[.05,-.05,0]),.35,0,(1,.55,.25))
    cloth=principled('swaddle',Base_Color=(.94,.93,.9,1),Roughness=.85,Sheen_Weight=.8,Sheen_Roughness=.4)[0]
    nx,ny=36,24; V=[];F=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u=i/nx-.5; v=j/ny-.5; z=.045*(1-(2*v)**4)*(1-(2*u)**6)+.006*math.sin(u*40+v*9)+.004*math.sin(v*30)
            V.append(WA+[u*.36-.06,v*.26,.0+z])
    F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    mesh(s,'swaddle',V,F,cloth,True)
    fold=Acc(); fold.add(*tube([WA+[-.24,-.12+.24*t,.05+.012*math.sin(t*3)] for t in np.linspace(0,1,14)],.018,10)); fold.make(s,'fold',cloth,True)
    glass=cer; BW=WA+[.24,.12,.0]
    bv,bf=lathe([(0,.0),(.05,.0),(.065,.02),(.07,.045),(.066,.046),(.06,.022),(.045,.006),(0,.006)],40); mesh(s,'bowl',np.asarray(bv)+BW,bf,glass,True)
    milk=principled('milk',Base_Color=(.95,.93,.88,1),Roughness=.08,Subsurface_Weight=1,Subsurface_Radius=(.4,.35,.25),Subsurface_Scale=.02,Coat_Weight=.3)[0]
    nr,na=24,48; MV=[];MF=[]
    for j in range(nr+1):
        for i in range(na): r=.062*j/nr; MV.append((r*math.cos(TAU*i/na),r*math.sin(TAU*i/na),0))
    MF=[(j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i) for j in range(nr) for i in range(na)]
    MV=np.array(MV); msurf=mesh(s,'milk',MV+BW+[0,0,.036],MF,milk,True); MR=np.hypot(MV[:,0],MV[:,1])
    dvv,dff=ico(3); drop=mesh(s,'drop',np.asarray(dvv)*[.006,.006,.008],dff,milk,True)
    swm,SWS,_=emis('swirl',(1,.85,.6),0)
    # light: a cold ceiling panel; the window's night that becomes morning; the warmer's lamp
    pan,PANS,_=emis('panel',(.75,.86,1),2.2); mesh(s,'panel',[(-.6,.6,2.99),(.6,.6,2.99),(.6,2.4,2.99),(-.6,2.4,2.99)],[(0,3,2,1)],pan,False)
    ceil=alight(s,'ceiling',(0,1.5,2.95),(0,1.5,0),1.2,70,(.75,.86,1),sy=1.8)
    win=alight(s,'window',(-3.2,1.5,1.7),(1,1.8,.6),1.6,0,(1,.75,.45),sy=1.4)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.03; sun.color=(1,.78,.5); sun.energy=0; so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so); so.rotation_euler=Vector((1,.35,-.45)).to_track_quat('-Z','Y').to_euler()
    spot=bpy.data.lights.new('beam','SPOT'); spot.spot_size=.5; spot.spot_blend=.8; spot.energy=0; spot.color=(1,.95,.9); spo=bpy.data.objects.new('beam',spot); s.collection.objects.link(spo); spo.location=(2.3,1.4,2.6); spo.rotation_euler=(Vector((2.85,2.0,.93))-Vector((2.3,1.4,2.6))).to_track_quat('-Z','Y').to_euler()
    cm=cam(s,(.6,-1.5,1.6),tuple(CLK),36 if WIDE else 30,4,1); c=cm.data; c.clip_start=.005; c.clip_end=40
    WP=[(0,(.7,-1.6,1.55),(-.8,3.97,2.0)),(.14,(-.45,1.7,2.05),(-.8,3.97,2.2)),(.20,(1.3,.72,1.35),(1.0,1.5,.92)),(.27,(1.02,1.08,1.1),(1.04,1.56,.9)),
        (.33,(2.0,1.55,1.4),(2.62,2.38,.9)),(.39,(2.45,1.75,1.12),(2.86,2.0,.93)),(.45,(-.35,.95,1.5),(-1.2,2.05,1.0)),(.51,(-.96,1.82,1.18),(-.96,2.17,.94)),
        (.57,(-.96,2.1,1.03),(-.96,2.17,.93)),(.64,(-.55,.95,1.7),(-.9,3.0,1.7)),(.72,(.3,.1,1.7),(-.8,3.97,2.05)),(.84,(-.35,1.6,2.05),(-.8,3.97,2.2)),(1,(-.5,2.3,2.15),(-.8,3.97,2.2))]
    Tm=[w_[0] for w_ in WP]; fL=PI(Tm,np.array([w_[1] for w_ in WP])); fK=PI(Tm,np.array([w_[2] for w_ in WP]))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i
        lo=fL(p); look=fK(p); cm.location=tuple(lo); d=look-lo; cm.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); dist=float(np.linalg.norm(d)); c.dof.focus_distance=dist; c.dof.aperture_fstop=1.8 if dist<.6 else 3.5
        wk=float(sst(.40,.52,p)); mo=float(sst(.60,.78,p))
        LAMPS.default_value=8*wk; warm.energy=26*wk
        ceil.energy=70*(1-.75*wk); PANS.default_value=2.2*(1-.7*wk)
        SKYC.default_value=(.06+.94*mo,.09+.66*mo,.22+.2*mo,1); SKYS.default_value=1.0+2.2*mo; win.energy=90*mo; sun.energy=1.6*mo
        spot.energy=25*float(sst(.27,.32,p))*(1-float(sst(.42,.48,p)))
        # the clock: stopped at 3:41 and 12 seconds, running again once morning comes
        secs=12+max(0.,(p-.62))*B*1.0
        sa=TAU*secs/60; ma=TAU*(41+secs/60)/60; ha=TAU*(3+(41+secs/60)/60)/12
        sh.rotation_euler=(0,sa,0); mh.rotation_euler=(0,ma,0); hh.rotation_euler=(0,ha,0)
        # powder in the beam
        pv=float(sst(.28,.32,p))*(1-float(sst(.44,.48,p))); powder.hide_render=pv<=0
        if pv>0:
            q=(p-.28)*B; pos=PP.copy(); pos[:,2]=PP[:,2]-.004*q*PS_; pos[:,0]+=.02*np.sin(q*.1*PS_+PP[:,1]*9); pos[:,1]+=.015*np.cos(q*.08*PS_)
            setv(powder,(pv0[None]+pos[:,None]).reshape(-1,3))
        # the drop of milk: falls, the surface rings, the swirl
        t=(p-.50)/.06
        if t<1: drop.hide_render=t<0; drop.location=tuple(BW+[0,0,.036+.25*(1-min(max(t,0),1))**1.6]) if t>=0 else (0,0,-9)
        else: drop.hide_render=True
        tt=max(0.,p-.56)*B; amp=.003*math.exp(-tt*.15)*(tt>0)
        z=amp*np.sin(MR*260-tt*1.4)*np.exp(-MR*25)+ .0008*np.sin(np.arctan2(MV[:,1],MV[:,0])*3+MR*120-tt*.3)*(tt>0)
        setv(msurf,MV+BW+np.c_[np.zeros(len(MV)),np.zeros(len(MV)),.036+z])
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'hug_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_hug'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
