# Jata Bhumi (Dekito agreed, 26 Dec 2026): from the bow of a wooden boat rocking at sea during Nadran. Open sea, bright
# sky, thin smoke from the stove on board, a small raft of offerings drifting away, decorated boats with flags far off,
# nobody drawn. The sun shower he asked for (rain on a bright sky) and the cream are added in jatapost.py.
from sambac import *
B=int(os.environ.get('B',200))

def sky(s):
    w=s.world.node_tree; n=w.nodes; l=w.links; n.clear(); o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); t=n.new('ShaderNodeTexSky')
    t.sky_type='NISHITA'; t.sun_elevation=math.radians(38); t.sun_rotation=math.radians(200); t.altitude=20; t.air_density=1.2; t.dust_density=.8; t.sun_intensity=.6
    l.new(t.outputs[0],b.inputs[0]); b.inputs[1].default_value=.16; l.new(b.outputs[0],o.inputs[0]); return t,b

def cloud_mat(name):
    m,n,l=mat(name); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    g=n.new('ShaderNodeTexCoord'); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=2.2; ns.inputs['Detail'].default_value=8; ns.inputs['Roughness'].default_value=.62
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.50; r.inputs[2].default_value=.75; r.interpolation_type='SMOOTHSTEP'
    l.new(g.outputs['Generated'],ns.inputs['Vector']); l.new(ns.outputs[0],r.inputs[0]); l.new(r.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    return m,e,r

def smoke_mat():
    m,n,l=mat('smoke'); n.clear(); o=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader')
    g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3; ns.inputs['Detail'].default_value=6
    sep=n.new('ShaderNodeSeparateXYZ'); band=n.new('ShaderNodeMapRange'); band.inputs[1].default_value=0; band.inputs[2].default_value=1; band.inputs[3].default_value=0; band.inputs[4].default_value=1
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.52; r.inputs[2].default_value=.78; r.inputs[4].default_value=.35; mul=n.new('ShaderNodeMath'); mul.operation='MULTIPLY'
    tri=n.new('ShaderNodeMath'); tri.operation='PINGPONG'; tri.inputs[1].default_value=.5
    l.new(g.outputs['Generated'],mp.inputs[0]); l.new(mp.outputs[0],ns.inputs['Vector']); l.new(ns.outputs[0],r.inputs[0])
    l.new(g.outputs['Generated'],sep.inputs[0]); l.new(sep.outputs[2],tri.inputs[0]); l.new(tri.outputs[0],band.inputs[0])
    l.new(r.outputs[0],mul.inputs[0]); l.new(band.outputs[0],mul.inputs[1]); l.new(mul.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    e.inputs[0].default_value=(.82,.82,.80,1); e.inputs[1].default_value=1.2; return m,mp

def hull(length,width,height,n=18):
    """A pointed wooden boat hull, open at the top: the bow at +y."""
    V=[];F=[]
    for j in range(n):
        v=j/(n-1); y=length*(v-.5); w=width*math.sqrt(max(0,1-max(0,v-.35)/.65*1.0))*(.75+.25*math.sin(math.pi*min(1,v/.35)))
        w=max(w,.01); z0=height*(.15+.6*max(0,v-.6)**1.5)
        for k,(x,z) in enumerate(((-w,height+z0*.6),(-w*.8,height*.45),(0,0),(w*.8,height*.45),(w,height+z0*.6))): V.append((x,y,z+.25*height*max(0,v-.7)/.3))
    for j in range(n-1):
        for k in range(4): a=j*5+k; F.append((a,a+1,a+6,a+5))
    return V,F

def build(spp,w=RW,h=RH):
    s=reset(w,h,spp); s.cycles.transparent_max_bounces=24; s.cycles.glossy_bounces=2
    st,sb=sky(s)
    sun=bpy.data.lights.new('sun','SUN'); sun.angle=.02; sun.energy=3.2; sun.color=(1,.96,.9); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so)
    so.rotation_euler=(math.radians(52),0,math.radians(200))
    # the sea
    me=bpy.data.meshes.new('sea'); me.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[],[(0,1,2,3)]); sea=bpy.data.objects.new('sea',me); s.collection.objects.link(sea)
    oc=sea.modifiers.new('o','OCEAN'); oc.geometry_mode='GENERATE'; oc.resolution=14 if WIDE else 12; oc.size=1; oc.spatial_size=60; oc.repeat_x=5; oc.repeat_y=5; oc.wave_scale=.55; oc.wind_velocity=9; oc.choppiness=.9; oc.wave_alignment=.3; oc.wave_direction=math.radians(80); oc.random_seed=4
    sea.location=(-150,-30,0)
    water=principled('water',Base_Color=(.01,.06,.07,1),Roughness=.04,IOR=1.33,Specular_IOR_Level=.6)[0]
    p=water.node_tree.nodes['Principled BSDF']; p.inputs['Subsurface Weight'].default_value=.0
    me.materials.append(water); me.polygons.foreach_set('use_smooth',[True])
    flat=mesh(s,'farsea',[(-60000,250,-.05),(60000,250,-.05),(60000,60000,-.05),(-60000,60000,-.05)],[(0,1,2,3)],water,False)   # the sea goes on to the horizon
    # the boat we stand on: its bow at the bottom of the picture, painted the way Indramayu boats are
    rig=bpy.data.objects.new('rig',None); s.collection.objects.link(rig)
    v,f=hull(6.5,1.15,1.0); ho=mesh(s,'hull',v,f,principled('paint',Base_Color=(.55,.05,.04,1),Roughness=.45,Coat_Weight=.6)[0],True); ho.parent=rig; ho.location=(0,-1.2,-.05)
    for m_,c in (('green',(.02,.30,.12)),('blue',(.02,.10,.42)),('yellow',(.85,.62,.05)),('white',(.85,.85,.8))): ho.data.materials.append(principled(m_,Base_Color=(*c,1),Roughness=.45,Coat_Weight=.6)[0])
    for i,pf in enumerate(ho.data.polygons): pf.material_index=[0,2,4,3][(i//4)%4] if i%4 in (0,3) else 1
    deck,dp,dn,dl=principled('deck',Roughness=.55)
    wv=dn.new('ShaderNodeTexWave'); wv.wave_type='BANDS'; wv.bands_direction='X'; wv.inputs['Scale'].default_value=6; wv.inputs['Distortion'].default_value=3; wv.inputs['Detail'].default_value=4
    cr=dn.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.06,.03,.015,1); cr.color_ramp.elements[1].color=(.20,.11,.05,1); dl.new(wv.outputs[1],cr.inputs[0]); dl.new(cr.outputs[0],dp.inputs['Base Color'])
    dv,df=hull(6.2,1.05,.0); d=mesh(s,'deck',[(x*.95,y,.78+z) for x,y,z in dv],df,deck); d.parent=rig; d.location=(0,-1.2,-.05)
    pole=principled('pole',Base_Color=(.12,.07,.03,1),Roughness=.6)[0]
    v,f=lathe([(.03,0),(.02,2.6)],8); pl=mesh(s,'prow',v,f,pole); pl.parent=rig; pl.location=(0,1.95,.95); pl.rotation_euler=(.25,0,0); pl.scale=(1,1,.8)
    flag=principled('flag',Base_Color=(.75,.03,.03,1),Roughness=.6,Sheen_Weight=.5)[0]; flag2=principled('flag2',Base_Color=(.9,.9,.86,1),Roughness=.6)[0]
    FL=[]
    for k,(fm,zz) in enumerate(((flag,2.42),(flag2,2.27))):
        q=[(0,0,0),(0,0,.3),(.75,0,.3),(.75,0,0)]; nq=12; V=[(u/(nq-1)*.45,0,zz2) for u in range(nq) for zz2 in (0,.15)]; F_=[(2*u,2*u+2,2*u+3,2*u+1) for u in range(nq-1)]
        fo=mesh(s,'flag',V,F_,fm,True); fo.parent=pl; fo.location=(0,0,zz); fo.rotation_euler=(-.25,0,0); FL.append((fo,np.array(V),k))
    # the offerings: a bamboo raft with a cone of banana leaf, flowers and fruit
    raft=bpy.data.objects.new('raft',None); s.collection.objects.link(raft); raft.scale=(1.6,1.6,1.6)
    bam=principled('bamboo',Base_Color=(.55,.42,.18,1),Roughness=.55)[0]; leaf=principled('leaf',Base_Color=(.06,.30,.05,1),Roughness=.4,Sheen_Weight=.3)[0]
    for i in range(7):
        v,f=lathe([(.035,-.45),(.035,.45)],10); o=mesh(s,'b',v,f,bam); o.parent=raft; o.rotation_euler=(math.pi/2,0,0); o.location=(-.27+i*.09,0,.04)
    v,f=lathe([(.24,0),(.16,.18),(.06,.42),(.001,.5)],20); c=mesh(s,'cone',v,f,leaf); c.parent=raft; c.location=(0,0,.08)
    R=np.random.default_rng(3); fv,ff=ico(2)
    for i in range(34):
        col=[(.9,.75,.05),(.85,.08,.05),(.92,.9,.85),(.9,.35,.05)][i%4]; a=R.uniform(0,TAU); rr=R.uniform(.18,.34); zz=R.uniform(.05,.12)
        if i>24: a=R.uniform(0,TAU); rr=R.uniform(0,.12); zz=R.uniform(.3,.48)
        o=mesh(s,'fl',fv*R.uniform(.025,.045),ff,principled(f'f{i}',Base_Color=(*col,1),Roughness=.5,Sheen_Weight=.4)[0]); o.parent=raft; o.location=(rr*math.cos(a),rr*math.sin(a)*1.4,zz+.04)
    # decorated boats far off
    far=[]
    cols=[(.6,.05,.05),(.05,.25,.5),(.05,.35,.12),(.8,.55,.05),(.6,.05,.3),(.05,.4,.45)]
    for i,(x,y,r) in enumerate(((-14,42,.4),(12,58,-.6),(-4,95,1.2),(28,110,.2),(-34,130,-.3),(8,170,.8),(-22,70,2.6),(38,80,-1.0))):
        bo=bpy.data.objects.new('boat',None); s.collection.objects.link(bo); bo.location=(x*(1.3 if WIDE else 1),y,0); bo.rotation_euler=(0,0,r)
        v,f=hull(9,1.6,1.4); o=mesh(s,'h',v,f,principled(f'bh{i}',Base_Color=(*cols[i%6],1),Roughness=.5)[0]); o.parent=bo
        v,f=lathe([(.06,0),(.04,7)],6); o=mesh(s,'m',v,f,pole); o.parent=bo; o.location=(0,1,1)
        for k in range(9):                                                                 # a string of small pennants from the mast
            fo=mesh(s,'ff',[(0,0,0),(.5,0,-.35),(0,0,-.7)],[(0,1,2)],principled(f'bf{i}{k}',Base_Color=(*cols[(i+k+2)%6],1),Roughness=.6)[0],False); fo.parent=o; fo.location=(0,-.9*k,6.8-.62*k)
        far.append(bo)
    # clouds, the shower's darker ones, smoke
    clouds=[]
    for y,z,sc,seed in ((600,160,900,0),(400,120,700,1)):
        m_,e,r=cloud_mat(f'cl{y}'); mp_=m_.node_tree.nodes.new('ShaderNodeMapping'); mp_.inputs['Scale'].default_value=(3.3,1,1); nd=m_.node_tree.nodes; lk=m_.node_tree.links; lk.new(nd['Texture Coordinate'].outputs['Generated'],mp_.inputs[0]); lk.new(mp_.outputs[0],nd['Noise Texture'].inputs['Vector']); o=mesh(s,'cloud',[(-sc,y,z),(sc,y,z),(sc,y+sc*.6,z+sc*.25),(-sc,y+sc*.6,z+sc*.25)],[(0,1,2,3)],m_,False); o.data.uv_layers.new(); o.visible_shadow=False; clouds.append((e,r))
    sm,smap=smoke_mat(); smk=mesh(s,'smoke',[(-6,0,0),(2,0,0),(2,0,5),(-6,0,5)],[(0,1,2,3)],sm,False); smk.parent=rig; smk.location=(-.2,3.5,.8); smk.rotation_euler=(0,0,-.35); smk.visible_shadow=False
    cm=cam(s,(0,-3.2,2.0),(0,10,1),26 if WIDE else 24,4.0,8); cm.parent=rig; c=cm.data

    def at(p):
        t=p*TAU*2.2
        oc.time=4+p*18
        # the boat rocks: a slow roll and pitch, a little heave
        rig.rotation_euler=(.035*math.sin(t*.8+1)+.02*math.sin(t*1.9),.05*math.sin(t*.6)+.02*math.sin(t*1.7+2),0); rig.location=(0,0,.12*math.sin(t*.9))
        # from looking down at the offerings just let go, out over the sea and up to the bright sky
        look_down=1-float(sst(.12,.48,p)); up=float(sst(.70,1,p))
        cz=2.0+1.4*float(sst(.05,.5,p)); cm.location=(0,-3.2+.6*float(sst(0,.5,p)),cz)
        aim=Vector((0,10,cz-2.6*look_down+3.2*up)); cm.rotation_euler=(aim-Vector(cm.location)).to_track_quat('-Z','Y').to_euler()
        c.dof.focus_distance=4.5+40*float(sst(.15,.55,p)); c.dof.aperture_fstop=2.8+5*float(sst(.15,.55,p))
        # the raft drifts away and bobs
        rp=float(sst(0,.65,p)); raft.location=(1.5+2.5*rp,4.6+34*rp**1.3,.10+.07*math.sin(t*1.3)); raft.rotation_euler=(.06*math.sin(t*1.1),.07*math.sin(t*.9+1),.3+.5*rp)
        for k,bo in enumerate(far): bo.location.z=.15*math.sin(t*.7+k); bo.rotation_euler.y=.04*math.sin(t*.8+k*2)
        for fo,V0,k in FL:
            u=V0[:,0]/.45; V=V0.copy(); V[:,1]=.12*u*np.sin(t*3.1+u*5+k)+.05*u; V[:,2]+=-.05*u; setv(fo,V)
        smap.inputs['Location'].default_value=(p*.8,0,-p*1.6)
        # the shower comes in the middle: darker clouds, softer sun, the sky never stops being bright
        rain=float(sst(.30,.45,p))*(1-float(sst(.72,.86,p)))
        sun.energy=3.2*(1-.45*rain)+1.2*up; sb.inputs[1].default_value=.16*(1-.25*rain)+.06*up
        for e,r in clouds:
            g=.95-.45*rain; e.inputs[0].default_value=(g,g,g*1.02,1); e.inputs[1].default_value=1.6*(1-.3*rain)
            r.inputs[1].default_value=.50-.12*rain
    return s,at

if __name__=='__main__':
    if sys.argv[1]=='still':
        pct=int(os.environ.get('PCT',60)); s,at=build(int(sys.argv[2]),RW*pct//100,RH*pct//100)
        for p in map(float,sys.argv[3:]): at(p); out(s,os.path.abspath(f'j_{p}{SUF}.png'))
    else:
        s,at=build(int(sys.argv[2])); D='f_jata'+SUF; os.makedirs(D,exist_ok=True)
        for i in [*range(0,B,4),*range(2,B,4),*range(1,B,2)]:
            f=f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i/(B-1)); out(s,os.path.abspath(f))
