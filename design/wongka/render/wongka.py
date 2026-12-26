# Wongka! (Dekito agreed, 26 Dec 2026): a misty green forest and a waterfall whose flow slowly swells and settles like
# breathing; wet leaves dripping; a small magic: drops float upward and glitter like fireflies; then cream (no clean bottle
# photo of Wongka! exists yet, so the light fades to cream; added in wongkapost.py).
from sambac import *
B=int(os.environ.get('B',200))

def world(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); g=n.new('ShaderNodeTexCoord')
    sep=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.20,.30,.24,1); r.color_ramp.elements[1].color=(.80,.90,.85,1); r.color_ramp.elements[0].position=.45
    l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=1.5; l.new(b.outputs[0],o.inputs[0]); return b

def falls_mat(name):
    """Falling water: streaks of noise scrolling down a sheet, white where thick, clear where thin."""
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTransparent')
    ad=n.new('ShaderNodeAddShader'); mx=n.new('ShaderNodeMixShader'); g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(14,1.2,1)
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3; ns.inputs['Detail'].default_value=9; ns.inputs['Roughness'].default_value=.7
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.42; r.inputs[2].default_value=.70; th=n.new('ShaderNodeValue'); l.new(th.outputs[0],r.inputs[1])
    sep=n.new('ShaderNodeSeparateXYZ'); edge=n.new('ShaderNodeMath'); edge.operation='PINGPONG'; edge.inputs[1].default_value=.5
    em=n.new('ShaderNodeMapRange'); em.inputs[1].default_value=0; em.inputs[2].default_value=.18; mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'
    l.new(g.outputs['UV'],mp.inputs[0]); l.new(mp.outputs[0],ns.inputs['Vector']); l.new(ns.outputs[0],r.inputs[0])
    l.new(g.outputs['UV'],sep.inputs[0]); l.new(sep.outputs[0],edge.inputs[0]); l.new(edge.outputs[0],em.inputs[0]); l.new(r.outputs[0],mu.inputs[0]); l.new(em.outputs[0],mu.inputs[1])
    tf_=n.new('ShaderNodeMapRange'); tf_.inputs[1].default_value=1.0; tf_.inputs[2].default_value=.90; mu3=n.new('ShaderNodeMath'); mu3.operation='MULTIPLY'   # the water comes out of the rock, no hard top edge
    l.new(sep.outputs[1],tf_.inputs[0]); l.new(mu.outputs[0],mu3.inputs[0]); l.new(tf_.outputs[0],mu3.inputs[1])
    e.inputs[0].default_value=(.92,.97,.96,1); e.inputs[1].default_value=.55; d.inputs[0].default_value=(.85,.9,.9,1)
    l.new(e.outputs[0],ad.inputs[0]); l.new(d.outputs[0],ad.inputs[1]); l.new(mu3.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(ad.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    return m,mp,th

def mist_mat(name,strength=.5):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=1.6; ns.inputs['Detail'].default_value=5
    sep=n.new('ShaderNodeSeparateXYZ'); band=n.new('ShaderNodeMath'); band.operation='PINGPONG'; band.inputs[1].default_value=.5
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.8; r.inputs[4].default_value=.55; mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu2=n.new('ShaderNodeMath'); mu2.operation='MULTIPLY'
    sep2=n.new('ShaderNodeMath'); sep2.operation='PINGPONG'; sep2.inputs[1].default_value=.5
    l.new(g.outputs['UV'],mp.inputs[0]); l.new(mp.outputs[0],ns.inputs['Vector']); l.new(ns.outputs[0],r.inputs[0])
    l.new(g.outputs['UV'],sep.inputs[0]); l.new(sep.outputs[1],band.inputs[0]); l.new(sep.outputs[0],sep2.inputs[0])
    l.new(r.outputs[0],mu.inputs[0]); l.new(band.outputs[0],mu.inputs[1]); l.new(mu.outputs[0],mu2.inputs[0]); l.new(sep2.outputs[0],mu2.inputs[1])
    l.new(mu2.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    e.inputs[0].default_value=(.80,.90,.86,1); e.inputs[1].default_value=strength; return m,mp

def card_mesh(s,name,c,w,h,m,rot=(math.pi/2,0,0)):
    o=mesh(s,name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m,False); o.data.uv_layers.new(); o.location=c; o.rotation_euler=rot; o.visible_shadow=False; return o

def leaf(length,width,n=9,curl=.25):
    V=[];F=[]
    for j in range(n):
        u=j/(n-1); w=width*math.sin(math.pi*min(1,u*1.05))**.8; z=-curl*u*u*length; y=length*u
        V+=[(-w,y,z+abs(w)*.15),(0,y,z),(w,y,z+abs(w)*.15)]
    for j in range(n-1):
        a=j*3; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return V,F

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=32; s.view_settings.exposure=.15
    bg=world(s)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.2; sun.energy=2.4; sun.color=(1,.97,.88); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so); so.rotation_euler=(math.radians(35),0,math.radians(160))
    # the cliff and the pool
    rock,rp,rn,rl=principled('rock',Roughness=.35,Coat_Weight=.5,Coat_Roughness=.1)
    nz=rn.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.4; nz.inputs['Detail'].default_value=10; tc=rn.new('ShaderNodeTexCoord'); rl.new(tc.outputs['Object'],nz.inputs['Vector'])
    cr=rn.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.03,.035,.03,1); cr.color_ramp.elements[1].color=(.08,.20,.04,1); cr.color_ramp.elements[0].position=.45; cr.color_ramp.elements[1].position=.62
    rl.new(nz.outputs[0],cr.inputs[0]); rl.new(cr.outputs[0],rp.inputs['Base Color']); bm=rn.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.6; rl.new(nz.outputs[0],bm.inputs['Height']); rl.new(bm.outputs[0],rp.inputs['Normal'])
    R=np.random.default_rng(4); nu,nv=110,40; V=[];F=[]
    for j in range(nv):
        for i in range(nu):
            x=(i/(nu-1)-.5)*150; z=j/(nv-1)*44-2; y=34+.012*x*x+R.normal(0,.5)+1.6*math.sin(z*.7+x*.3)+2.2*math.sin(x*.16)
            if abs(x)<4.5 and z>3: y+=2.5*(1-abs(x)/4.5)
            V.append((x,y,z))
    for j in range(nv-1):
        for i in range(nu-1): a=j*nu+i; F.append((a,a+1,a+nu+1,a+nu))
    cliff=mesh(s,'cliff',V,F,rock,True)
    for k in range(26):                                                             # boulders around the pool
        v,f=ico(2); sc=R.uniform(.8,3.2); o=mesh(s,'stone',v*[sc*1.3,sc,sc*.7]+R.normal(0,.08,v.shape)*sc,f,rock); a=R.uniform(-1.3,1.3); rr=R.uniform(9,18)
        o.location=(rr*math.sin(a)*1.4,30-rr*math.cos(a)*.9,-.4)
        if abs(o.location.x)<5.5 and o.location.y<27: o.location.x+=math.copysign(6,o.location.x or 1)
    water,wp,wn,wl=principled('pool',Base_Color=(.01,.04,.035,1),Roughness=.03,IOR=1.33)
    wz=wn.new('ShaderNodeTexNoise'); wz.inputs['Scale'].default_value=2.5; wz.inputs['Detail'].default_value=6; wb=wn.new('ShaderNodeBump'); wb.inputs['Strength'].default_value=.15
    wmp=wn.new('ShaderNodeMapping'); wtc=wn.new('ShaderNodeTexCoord'); wl.new(wtc.outputs['Object'],wmp.inputs[0]); wl.new(wmp.outputs[0],wz.inputs['Vector']); wl.new(wz.outputs[0],wb.inputs['Height']); wl.new(wb.outputs[0],wp.inputs['Normal'])
    mesh(s,'pool',[(-60,-20,0),(60,-20,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],water,False)
    # the waterfall: three sheets of falling water, the middle one wide
    FS=[]
    def falls_mesh(name,x,y,wd,top,m_):
        V=[];F=[];UV=[]; n=24
        for j in range(n):
            t=j/(n-1); z=top-(top+1)*t; dy=-.38*math.sqrt(max(0,top-z)); w=wd*(1+.35*t)/2
            V+=[(x-w,y+dy,z),(x+w,y+dy,z)]; UV+=[(0,1-t),(1,1-t)]
        for j in range(n-1): a=j*2; F.append((a,a+1,a+3,a+2))
        o=mesh(s,name,V,F,m_,False); uv=o.data.uv_layers.new()
        for poly in o.data.polygons:
            for li in poly.loop_indices: uv.data[li].uv=UV[o.data.loops[li].vertex_index]
        o.visible_shadow=False; return o
    for k,(x,wd,y,top) in enumerate(((0,4.2,33.6,30),(-5.0,1.4,32.6,19),(4.6,1.1,32.8,14))):
        m_,mp_,th=falls_mat(f'falls{k}'); falls_mesh('falls',x,y,wd,top,m_); FS.append((mp_,th,k))
    foam=mist_mat('foam',1.2)[0]; fo=card_mesh(s,'foam',(0,31.2,1.8),16,6,foam); card_mesh(s,'foam',(0,30.0,1.0),22,3.5,mist_mat('foam2',.8)[0])
    # mist in layers between us and the falls
    MI=[]
    for k,(y,z,wd,hh,st) in enumerate(((31,3,40,9,.55),(24,2.5,60,7,.35),(16,1.8,70,6,.25),(8,1.5,60,4,.18))):
        m_,mp_=mist_mat(f'mist{k}',st); card_mesh(s,'mist',(0,y,z),wd,hh,m_); MI.append(mp_)
    # the forest: dark trunks left and right, canopy blobs, ferns
    bark=principled('bark',Base_Color=(.03,.025,.02,1),Roughness=.8)[0]; canopy,cp_,cn_,cl_=principled('canopy',Roughness=.7,Subsurface_Weight=.1)
    cz=cn_.new('ShaderNodeTexNoise'); cz.inputs['Scale'].default_value=6; cz.inputs['Detail'].default_value=8; ctc=cn_.new('ShaderNodeTexCoord'); cl_.new(ctc.outputs['Object'],cz.inputs['Vector'])
    cc=cn_.new('ShaderNodeValToRGB'); cc.color_ramp.elements[0].color=(.01,.035,.012,1); cc.color_ramp.elements[1].color=(.06,.17,.04,1); cl_.new(cz.outputs[0],cc.inputs[0]); cl_.new(cc.outputs[0],cp_.inputs['Base Color'])
    cb=cn_.new('ShaderNodeBump'); cb.inputs['Strength'].default_value=1; cl_.new(cz.outputs[0],cb.inputs['Height']); cl_.new(cb.outputs[0],cp_.inputs['Normal'])
    tv,tf=ico(2)
    for k in range(40):
        side=-1 if k%2 else 1; x=side*R.uniform(6,26); y=R.uniform(2,34); hh=R.uniform(18,32)
        v,f=lathe([(R.uniform(.25,.6),0),(.2,hh)],8); o=mesh(s,'trunk',v,f,bark); o.location=(x,y,-.2); o.rotation_euler=(R.uniform(-.06,.06),R.uniform(-.06,.06),0)
        for q in range(6): sc=R.uniform(1.6,3.6); c=mesh(s,'crown',tv*[sc,sc,sc*.7]+R.normal(0,.14,tv.shape)*sc,tf,canopy); c.location=(x+R.uniform(-3,3),y+R.uniform(-3,3),hh+3-R.uniform(0,4))
    green=[principled(f'lf{i}',Base_Color=(*c,1),Roughness=.32,Coat_Weight=.6,Coat_Roughness=.05,Subsurface_Weight=.25)[0] for i,c in enumerate(((.03,.18,.03),(.05,.24,.04),(.02,.13,.03)))]
    LV=[[] for _ in green]; LF=[[] for _ in green]
    for k in range(1400):                                                           # ferns and broad leaves along the banks
        side=-1 if k%2 else 1; x=side*R.uniform(2.2,16); y=R.uniform(-2,28); ln=R.uniform(.5,1.6)
        if abs(x)<3.5 and y>10: continue
        v,f=leaf(ln,ln*.18,7,.3); v=np.array(v); a=R.uniform(0,TAU); tilt=R.uniform(.3,1.1)
        v=v@np.array([[1,0,0],[0,math.cos(tilt),math.sin(tilt)],[0,-math.sin(tilt),math.cos(tilt)]]); ca,sa=math.cos(a),math.sin(a)
        v=np.stack([v[:,0]*ca-v[:,1]*sa,v[:,0]*sa+v[:,1]*ca,v[:,2]],1)+[x,y,R.uniform(0,.5)]
        g=k%3; b=len(LV[g]); LV[g]+=v.tolist(); LF[g]+=[[b+q for q in p] for p in f]
    for g,m_ in enumerate(green): mesh(s,f'ferns{g}',LV[g],LF[g],m_,True)
    # the big wet leaves right in front of us, a drop gathering at each tip
    rig=bpy.data.objects.new('rig',None); s.collection.objects.link(rig)
    FL=[]; drop=principled('drop',Base_Color=(1,1,1,1),Roughness=.0,Transmission_Weight=.85,IOR=1.33,Emission_Color=(.8,.95,.9,1),Emission_Strength=.25)[0]
    for k,(x,y,z,a,ln) in enumerate(((-1.25,1.6,1.15,-.6,1.4),(1.15,2.3,.65,2.6,1.6),(-.6,3.4,.15,-1.0,1.2),(.9,1.2,1.75,2.2,1.0))):
        v,f=leaf(ln,ln*.28,11,.45); o=mesh(s,'bigleaf',v,f,green[k%3],True); o.location=(x,y,z); o.rotation_euler=(.35,0,a)
        d=mesh(s,'tipdrop',tv*.024,tf,drop); d.parent=o; d.location=(0,ln*.98,-.45*ln-.03); FL.append((o,d,ln,k))
    # the magic: drops that float up and glitter like fireflies
    glow,gn,gl=mat('glitter')[0:3]; gn.clear(); go=gn.new('ShaderNodeOutputMaterial'); ge=gn.new('ShaderNodeEmission'); ge.inputs[0].default_value=(.85,1,.9,1)
    goi=gn.new('ShaderNodeObjectInfo'); gns=gn.new('ShaderNodeTexNoise'); gns.noise_dimensions='1D'; gns.inputs['Scale'].default_value=3; gt=gn.new('ShaderNodeValue'); gad=gn.new('ShaderNodeMath'); gad.operation='MULTIPLY_ADD'; gad.inputs[1].default_value=50
    gmr=gn.new('ShaderNodeMapRange'); gmr.inputs[1].default_value=.35; gmr.inputs[2].default_value=.75; gmr.inputs[3].default_value=.3; gk=gn.new('ShaderNodeValue'); gmu=gn.new('ShaderNodeMath'); gmu.operation='MULTIPLY'
    gl.new(goi.outputs['Random'],gad.inputs[0]); gl.new(gt.outputs[0],gad.inputs[2]); gl.new(gad.outputs[0],gns.inputs['W']); gl.new(gns.outputs[0],gmr.inputs[0]); gl.new(gmr.outputs[0],gmu.inputs[0]); gl.new(gk.outputs[0],gmu.inputs[1]); gl.new(gmu.outputs[0],ge.inputs[1]); gl.new(ge.outputs[0],go.inputs[0])
    FIRE=[]
    for k in range(150):
        d=mesh(s,'firefly',tv*R.uniform(.03,.06),tf,glow); d.visible_shadow=False; FIRE.append((d,R.uniform(-4.5,4.5),R.uniform(4,20),R.uniform(0,1),R.uniform(.6,1.4),R.uniform(0,TAU)))
    cm=cam(s,(0,-3,1.6),(0,30,6),34 if WIDE else 26,2.8,6); c=cm.data

    def at(p):
        t=p*TAU*3.0                                                                 # three slow breaths across the film
        br=.5+.5*math.sin(t-math.pi/2)
        for mp_,th,k in FS:
            mp_.inputs['Location'].default_value=(0,p*9+k*.3,0); th.outputs[0].default_value=.50-.12*br-.04*(k==0)
        for k,mp_ in enumerate(MI): mp_.inputs['Location'].default_value=(p*(.25+.1*k),0,0)
        wmp.inputs['Location'].default_value=(0,0,p*3)
        # the camera walks in through the leaves, comes to the pool, then looks up as the drops rise
        walk=float(sst(0,.55,p)); up=float(sst(.52,.80,p))
        cm.location=(.4*math.sin(p*4),-3+15*walk,1.6+.5*walk+1.0*up)
        aim=Vector((0,30,6-3.5*walk*(1-up)+10*up)); cm.rotation_euler=(aim-Vector(cm.location)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=2.2+20*float(sst(.06,.22,p))*(1-up)+4*up; c.dof.aperture_fstop=2.4+3*float(sst(.06,.22,p))
        # drops gather at the leaf tips and fall, one after another
        for o,d,ln,k in FL:
            q=(p*6+k*.37)%1; d.scale=(1,1,1) if q<.8 else (0,0,0); grow=.5+.8*min(1,q/.8); d.scale=tuple(x*grow for x in d.scale)
            d.location=(0,ln*.98,-.45*ln-.03-(0 if q<.8 else (q-.8)*8))
            o.rotation_euler.x=.35+.05*math.sin(p*20+k)+(.08*(1-q/.8) if q<.8 else 0)
        # fireflies: from the pool and the leaves they rise, slowly, glittering
        gt.outputs[0].default_value=p*30; gk.outputs[0].default_value=12*float(sst(.42,.62,p))
        rise=float(sst(.40,1,p))
        for d,x,y,ph,sp,wob in FIRE:
            z=(ph+rise*sp*1.4)%1*16-1+rise*4; gs=float(sst(.38,.47,p)); d.scale=(gs,gs,gs); d.location=(x+.6*math.sin(p*9+wob),y+.4*math.cos(p*7+wob),z)
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'w_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_wongka'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
