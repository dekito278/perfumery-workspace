# J'adore la Vetiver (Dekito agreed, 26 Dec 2026): tall vetiver clumps under the sun, a glint of lime at the foot of one;
# the camera goes down into the soil: fine dry roots like golden threads, crumbs of earth falling; amber light from below
# that becomes cream (added in vetpost.py). No bottle photo exists yet, so none is drawn or composited.
from sambac import *
B=int(os.environ.get('B',200))

def world(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); g=n.new('ShaderNodeTexCoord')
    sep=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.45
    l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); l.new(b.outputs[0],o.inputs[0]); return b,r

def blade(R,base,az,H,w0,arch):
    """One vetiver leaf: long, narrow, stiff, rising then arching out; returns a strip of points and the along value."""
    n=10; P=[];U=[]
    tilt=R.uniform(.05,.35); d=np.array([np.cos(az),np.sin(az),0])
    for k in range(n):
        u=k/(n-1); z=H*(u-arch*u**3*.35); r=H*(tilt*u+arch*.55*u**2); c=base+d*r+np.array([0,0,z])
        w=w0*(1-.85*u**1.5); side=np.array([-np.sin(az),np.cos(az),0])*w
        P+=[c-side,c+side]; U+=[u,u]
    F=[(2*k,2*k+1,2*k+3,2*k+2) for k in range(n-1)]
    return P,F,U

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=12; s.view_settings.exposure=.1
    bg,sky=world(s); R=np.random.default_rng(7)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.03; sun.color=(1,.88,.68); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    L=Vector((.25,.85,-.45)).normalized(); so.rotation_euler=L.to_track_quat('-Z','Y').to_euler()
    # the field: dry earth between the rows, a little grass
    gm,gp,gn,gl=principled('field',Roughness=.85)
    gtc=gn.new('ShaderNodeTexCoord'); gz=gn.new('ShaderNodeTexNoise'); gz.inputs['Scale'].default_value=6; gz.inputs['Detail'].default_value=10; gl.new(gtc.outputs['Object'],gz.inputs['Vector'])
    gf=gn.new('ShaderNodeTexNoise'); gf.inputs['Scale'].default_value=140; gf.inputs['Detail'].default_value=6; gl.new(gtc.outputs['Object'],gf.inputs['Vector'])
    gcr=gn.new('ShaderNodeValToRGB'); E=gcr.color_ramp.elements; E[0].color=(.13,.075,.035,1); E[1].color=(.30,.20,.10,1); k_=E.new(.62); k_.color=(.12,.16,.05,1); gl.new(gz.outputs[0],gcr.inputs[0]); gl.new(gcr.outputs[0],gp.inputs['Base Color'])
    gb=gn.new('ShaderNodeBump'); gb.inputs[0].default_value=.8; gb.inputs[1].default_value=.01; gl.new(gf.outputs[0],gb.inputs['Height']); gl.new(gb.outputs[0],gp.inputs['Normal'])
    nu_=90; V=[];F=[]
    for j in range(nu_):
        for i in range(nu_):
            x=(i/(nu_-1)-.5)*60; y=-12+j/(nu_-1)*60; V.append((x,y,.03*math.sin(x*1.7+y)+.02*math.sin(x*.5-y*.8)+(.0 if y<14 else (y-14)*.18)))
    for j in range(nu_-1):
        for i in range(nu_-1): a=j*nu_+i; F.append((a,a+1,a+nu_+1,a+nu_))
    ground=mesh(s,'ground',V,F,gm,True)
    tree=principled('tree',Base_Color=(.05,.11,.03,1),Roughness=.7)[0]; tv,tf=ico(3)
    for k in range(50):
        x=R.uniform(-28,28); y=R.uniform(26,40); sc=R.uniform(2,4); o=mesh(s,'tree',tv*[sc,sc,sc*1.1]+R.normal(0,.04,tv.shape)*sc,tf,tree); o.location=(x,y,(y-14)*.18+sc*.7)
    # vetiver clumps in rows; the first stands at the origin, where the camera goes down
    lm,lp,ln,ll=principled('vet',Roughness=.45,Sheen_Weight=.3,Subsurface_Weight=.15)
    la=ln.new('ShaderNodeAttribute'); la.attribute_name='u'; lv=ln.new('ShaderNodeAttribute'); lv.attribute_name='v'
    lmx=ln.new('ShaderNodeMath'); lmx.operation='MULTIPLY_ADD'; lmx.inputs[1].default_value=.25; ll.new(lv.outputs['Fac'],lmx.inputs[0]); ll.new(la.outputs['Fac'],lmx.inputs[2])
    lcr=ln.new('ShaderNodeValToRGB'); E=lcr.color_ramp.elements; E[0].color=(.10,.20,.05,1); E[1].color=(.62,.48,.24,1); E[0].position=.45; k_=E.new(.75); k_.color=(.30,.32,.12,1); ll.new(lmx.outputs[0],lcr.inputs[0]); ll.new(lcr.outputs[0],lp.inputs['Base Color'])
    lt=ln.new('ShaderNodeBsdfTranslucent'); ll.new(lcr.outputs[0],lt.inputs[0]); lmix=ln.new('ShaderNodeMixShader'); lmix.inputs[0].default_value=.25; ll.new(lp.outputs[0],lmix.inputs[1]); ll.new(lt.outputs[0],lmix.inputs[2]); ll.new(lmix.outputs[0],ln['Material Output'].inputs[0])
    CL=[(0,0,1.0)]
    for row in range(-3,4):
        for k in range(14):
            x=row*1.1+R.normal(0,.1); y=-3+k*1.2+R.normal(0,.12)
            if abs(x)<.6 and abs(y)<.7: continue
            CL.append((x,y,R.uniform(.8,1.15)))
    VV=[];FF=[];UU=[];VA=[]
    for ci,(cx,cy,sc) in enumerate(CL):
        nb=420 if ci==0 else (220 if abs(cy)<5 else 110)
        for k in range(nb):
            a=R.uniform(0,TAU); rr=R.uniform(0,.12)**.8; base=np.array([cx+rr*np.cos(a),cy+rr*np.sin(a),0])
            P,F_,U=blade(R,base,a+R.normal(0,.3),sc*R.uniform(1.3,2.1),R.uniform(.0035,.006),R.uniform(.15,.7))
            b=len(VV); VV+=P; FF+=[tuple(b+q for q in f) for f in F_]; UU+=U; VA+=[R.random()]*len(P)
    vo=mesh(s,'vetiver',VV,FF,lm,True)
    for nm,d in (('u',UU),('v',VA)): vo.data.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',np.asarray(d,np.float32))
    # a lime at the foot of the first clump, and a half beside it, catching the sun
    lim=principled('lime',Base_Color=(.20,.45,.04,1),Roughness=.22,Coat_Weight=.7,Coat_Roughness=.08,Subsurface_Weight=.2)[0]
    ltn=lim.node_tree.nodes; lnz=ltn.new('ShaderNodeTexVoronoi'); lnz.inputs['Scale'].default_value=900; lbp=ltn.new('ShaderNodeBump'); lbp.inputs[0].default_value=.25; lbp.inputs[1].default_value=.0002
    lim.node_tree.links.new(lnz.outputs[0],lbp.inputs['Height']); lim.node_tree.links.new(lbp.outputs[0],ltn['Principled BSDF'].inputs['Normal'])
    LI=np.array([.30,-.42,.028]); v_,f_=ico(3); lo_=mesh(s,'lime',np.asarray(v_)*[.034,.028,.028]+LI,f_,lim,True)
    flesh,fn,fl=mat('flesh'); fn.clear(); fo=fn.new('ShaderNodeOutputMaterial'); fp=fn.new('ShaderNodeBsdfPrincipled'); fp.inputs['Roughness'].default_value=.15; fp.inputs['Subsurface Weight'].default_value=.6; fp.inputs['Coat Weight'].default_value=.8
    ftc=fn.new('ShaderNodeTexCoord'); fsep=fn.new('ShaderNodeSeparateXYZ'); fl.new(ftc.outputs['Object'],fsep.inputs[0]); fat=fn.new('ShaderNodeMath'); fat.operation='ARCTAN2'; fl.new(fsep.outputs[1],fat.inputs[0]); fl.new(fsep.outputs[0],fat.inputs[1])
    fm=fn.new('ShaderNodeMath'); fm.operation='MULTIPLY'; fm.inputs[1].default_value=10/TAU*TAU; fl.new(fat.outputs[0],fm.inputs[0]); fsn=fn.new('ShaderNodeMath'); fsn.operation='SINE'; fl.new(fm.outputs[0],fsn.inputs[0])
    fab=fn.new('ShaderNodeMath'); fab.operation='ABSOLUTE'; fl.new(fsn.outputs[0],fab.inputs[0]); fcr=fn.new('ShaderNodeValToRGB'); fcr.color_ramp.elements[0].color=(.85,.90,.55,1); fcr.color_ramp.elements[1].color=(.55,.78,.12,1); fcr.color_ramp.elements[0].position=.08
    fl.new(fab.outputs[0],fcr.inputs[0]); fl.new(fcr.outputs[0],fp.inputs['Base Color']); fl.new(fp.outputs[0],fo.inputs[0])
    v_,f_=lathe([(0,0),(.030,.002),(.034,.016),(.033,.024),(.028,.026),(0,.0262)],32); half=mesh(s,'half',np.asarray(v_)*[1,.85,1],f_,lim,True)
    v_,f_=lathe([(0,.0263),(.031,.0263),(0,.0264)],32); cap=mesh(s,'cap',np.asarray(v_)*[1,.85,1],f_,flesh,True)
    for o in (half,cap): o.location=(.37,-.48,.0); o.rotation_euler=(1.35,0,.6)
    # below: a band of soil, its underside, a wall of earth far round, and the roots
    soil,sn,sl=mat('soil'); sp_=principled('soilp',Base_Color=(.06,.035,.018,1),Roughness=.9)[0]; soil=sp_
    stn=soil.node_tree.nodes; sz=stn.new('ShaderNodeTexNoise'); sz.inputs['Scale'].default_value=30; sz.inputs['Detail'].default_value=10; sbp=stn.new('ShaderNodeBump'); sbp.inputs[0].default_value=1; sbp.inputs[1].default_value=.02
    soil.node_tree.links.new(sz.outputs[0],sbp.inputs['Height']); soil.node_tree.links.new(sbp.outputs[0],stn['Principled BSDF'].inputs['Normal'])
    scr=stn.new('ShaderNodeValToRGB'); scr.color_ramp.elements[0].color=(.035,.02,.01,1); scr.color_ramp.elements[1].color=(.14,.085,.045,1); soil.node_tree.links.new(sz.outputs[0],scr.inputs[0]); soil.node_tree.links.new(scr.outputs[0],stn['Principled BSDF'].inputs['Base Color'])
    sgeo=stn.new('ShaderNodeNewGeometry'); ssep=stn.new('ShaderNodeSeparateXYZ'); soil.node_tree.links.new(sgeo.outputs['Position'],ssep.inputs[0])
    smr=stn.new('ShaderNodeMapRange'); smr.inputs[1].default_value=-4.7; smr.inputs[2].default_value=-2.6; smr.inputs[3].default_value=1; smr.inputs[4].default_value=0; soil.node_tree.links.new(ssep.outputs[2],smr.inputs[0])
    spw=stn.new('ShaderNodeMath'); spw.operation='POWER'; spw.inputs[1].default_value=2.2; soil.node_tree.links.new(smr.outputs[0],spw.inputs[0])
    sml=stn.new('ShaderNodeMath'); sml.operation='MULTIPLY'; soil.node_tree.links.new(spw.outputs[0],sml.inputs[0]); soil.node_tree.links.new(sml.outputs[0],stn['Principled BSDF'].inputs['Emission Strength'])
    stn['Principled BSDF'].inputs['Emission Color'].default_value=(1,.6,.24,1)
    ceil=mesh(s,'ceiling',[(-6,-6,-.06),(-6,6,-.06),(6,6,-.06),(6,-6,-.06)],[(0,1,2,3)],soil,False)
    wall=[];wf=[]; nz=30; na=48
    for j in range(nz):
        z=-.06-j/(nz-1)*4.62
        for i in range(na): a=TAU*i/na; r=1.7+.15*math.sin(a*5+j)+.1*math.sin(a*11-j*.7); wall.append((r*math.cos(a),r*math.sin(a)-.3,z))
    for j in range(nz-1):
        for i in range(na): wf.append((j*na+(i+1)%na,j*na+i,(j+1)*na+i,(j+1)*na+(i+1)%na))
    mesh(s,'wall',wall,wf,soil,True)
    rm,rp,rn,rl=principled('root',Base_Color=(.80,.55,.24,1),Roughness=.45,Sheen_Weight=.7,Sheen_Roughness=.4,Subsurface_Weight=.25,Emission_Color=(1,.6,.25,1),Emission_Strength=0)
    rp.inputs['Subsurface Radius'].default_value=(1,.6,.3)
    cu=bpy.data.curves.new('roots','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=1; cu.materials.append(rm)
    def root(p0,depth,r0,n=40,wob=.03):
        p=np.array(p0,float); d=np.array([R.normal(0,.32),R.normal(0,.32),-1]); d/=np.linalg.norm(d); pts=[]
        step=depth/n
        for k in range(n):
            pts.append((*p,1,r0*(1-.7*k/n)))
            d=d+R.normal(0,wob,3)+np.array([0,0,-.02]); d/=np.linalg.norm(d); p=p+d*step
        sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for k,(x,y,z,w_,r) in enumerate(pts): sp.points[k].co=(x,y,z,1); sp.points[k].radius=r
        return pts
    for k in range(240):
        a=R.uniform(0,TAU); rr=R.uniform(0,.16)**.7; pts=root((rr*np.cos(a),rr*np.sin(a),-.04),R.uniform(1.8,4.2),R.uniform(.0008,.0022),50,.05)
        for q in range(int(R.integers(0,4))):                                                   # fine side rootlets
            pk=pts[int(R.integers(5,45))]; root(pk[:3],R.uniform(.08,.3),pk[4]*.5,10,.25)
    for (cx,cy,sc) in CL[1:30]:
        for k in range(30): a=R.uniform(0,TAU); rr=R.uniform(0,.14); root((cx+rr*np.cos(a),cy+rr*np.sin(a),-.04),R.uniform(1.5,3.5),.002,30,.05)
    ro=bpy.data.objects.new('roots',cu); s.collection.objects.link(ro)
    # crumbs of earth falling past the roots
    crm=principled('crumb',Base_Color=(.10,.06,.03,1),Roughness=.9)[0]; CR=[]; cv,cf=ico(1)
    for k in range(160):
        o=mesh(s,'crumb',cv*R.uniform(.002,.007)*[1,R.uniform(.6,1),R.uniform(.5,.9)],cf,crm,True)
        CR.append((o,np.array([R.normal(0,.25),R.normal(-.2,.25),R.uniform(-3.5,0)]),R.uniform(.15,.4),R.uniform(0,TAU)))
    spk=principled('mote',Base_Color=(1,.8,.5,1),Emission_Color=(1,.72,.35,1),Emission_Strength=5)[0]; MO=[]
    for k in range(80):
        o=mesh(s,'mote',cv*R.uniform(.0006,.0014),cf,spk,True); o.visible_shadow=False; MO.append((o,np.array([R.normal(0,.3),R.normal(-.25,.3),R.uniform(-3.6,-.2)]),R.uniform(0,TAU)))
    # amber light from below, and a soft warm light near the lens underground
    glow=area(s,(0,-.1,-4.5),(0,-.1,0),2.2,0,(1,.58,.22)).data
    gpl=principled('glowdisc',Base_Color=(0,0,0,1),Emission_Color=(1,.62,.25,1),Emission_Strength=0)[0]; gd=mesh(s,'glowdisc',[(-2.5,-2.8,-4.75),(2.5,-2.8,-4.75),(2.5,2.2,-4.75),(-2.5,2.2,-4.75)],[(0,1,2,3)],gpl,False)
    gnt=gpl.node_tree; gco=gnt.nodes.new('ShaderNodeTexCoord'); gsb=gnt.nodes.new('ShaderNodeVectorMath'); gsb.operation='SUBTRACT'; gsb.inputs[1].default_value=(.5,.55,.5); gnt.links.new(gco.outputs['Generated'],gsb.inputs[0]); gsx=gnt.nodes.new('ShaderNodeVectorMath'); gsx.operation='LENGTH'; gnt.links.new(gsb.outputs[0],gsx.inputs[0])
    gmr=gnt.nodes.new('ShaderNodeMapRange'); gmr.inputs[1].default_value=0; gmr.inputs[2].default_value=.6; gmr.inputs[3].default_value=1; gmr.inputs[4].default_value=.85; gnt.links.new(gsx.outputs['Value'],gmr.inputs[0])
    gpw=gnt.nodes.new('ShaderNodeMath'); gpw.operation='POWER'; gpw.inputs[1].default_value=2; gnt.links.new(gmr.outputs[0],gpw.inputs[0]); gml=gnt.nodes.new('ShaderNodeMath'); gml.operation='MULTIPLY'; gnt.links.new(gpw.outputs[0],gml.inputs[0]); gnt.links.new(gml.outputs[0],gnt.nodes['Principled BSDF'].inputs['Emission Strength'])
    gdp=gml
    near=bpy.data.lights.new('near','POINT'); near.shadow_soft_size=.1; near.color=(1,.8,.55); no_=bpy.data.objects.new('near',near); s.collection.objects.link(no_)
    cm=cam(s,(0,-6,1.2),(0,0,1),32 if WIDE else 24,4,6); c=cm.data; c.clip_start=.003
    WP=[(0,(-.3,-7.0,1.25),(0,0,1.0)),(.12,(-.15,-4.2,1.05),(.1,0,.75)),(.22,(.10,-1.55,.42),(.28,-.42,.05)),(.29,(.22,-.78,.13),(.31,-.43,.03)),
        (.35,(.08,-.55,.30),(0,-.08,-.2)),(.395,(.02,-.30,.05),(0,-.20,-1)),(.44,(.0,-.36,-.30),(0,-.02,-.62)),(.52,(.10,-.46,-.85),(0,0,-1.1)),
        (.62,(-.08,-.50,-1.45),(0,0,-1.7)),(.72,(.02,-.55,-2.05),(0,0,-2.65)),(.85,(0,-.42,-2.55),(0,-.05,-3.6)),(1,(0,-.25,-2.95),(0,-.1,-4.4))]
    from scipy.interpolate import PchipInterpolator as PI
    T=[w_[0] for w_ in WP]; P_=np.array([w_[1] for w_ in WP]); Dd=np.array([w_[2] for w_ in WP])-P_; DL=np.linalg.norm(Dd,axis=1)
    fP=PI(T,P_); fD=PI(T,Dd/DL[:,None]); fL=PI(T,np.log(DL))
    def path(p): lo=fP(p); d=fD(p); d/=np.linalg.norm(d); return lo,lo+d*float(np.exp(fL(p))),float(np.exp(fL(p)))
    def at(p,i=None):
        i=round(p*(B-1)) if i is None else i; tt=i*.25
        lo,ai,fd=path(p); cm.location=tuple(lo); cm.rotation_euler=(Vector(ai)-Vector(lo)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=fd; c.dof.aperture_fstop=4.5-1.8*float(sst(.18,.28,p)-sst(.32,.38,p))
        under=lo[2]<-.03
        # above: sun and sky; below: the sky off, the earth lit from beneath
        ground.hide_render=under; vo.hide_render=under; ceil.hide_render=not under
        for o in (lo_,half,cap): o.hide_render=under
        sun.energy=0 if under else 4.5
        sky.color_ramp.elements[0].color=(.95,.84,.62,1); sky.color_ramp.elements[1].color=(.40,.58,.85,1); bg.inputs[1].default_value=0 if under else 1.0
        g=float(sst(.42,1,p)); glow.energy=25+450*g**1.6; gdp.inputs[1].default_value=.25+3.2*g**1.6; sml.inputs[1].default_value=.2+3.0*g**1.6
        rp.inputs['Emission Strength'].default_value=.05+.35*g; near.energy=(2.5 if under else 0); no_.location=tuple(np.array(lo)+np.array([.15,-.1,.1]))
        for o,c0,v,ph in CR:
            z=c0[2]-((tt*v*.1+ph)%3.6); o.location=(c0[0]+.01*math.sin(tt*.5+ph),c0[1],z if z>-3.6 else z+3.6); o.rotation_euler=(tt*v+ph,tt*v*.7,0); o.hide_render=not under
        for o,c0,ph in MO: o.location=tuple(c0+np.array([.03*math.sin(tt*.2+ph),.03*math.cos(tt*.17+ph),.02*math.sin(tt*.25+ph)])); o.hide_render=not under
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'v_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D_='f_vet'+SUF; os.makedirs(D_,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D_}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
