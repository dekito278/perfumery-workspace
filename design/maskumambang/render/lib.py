import bpy, math, sys, os, time
import numpy as np
from mathutils import Vector
WIDE=bool(os.environ.get('WIDE')); RW,RH=(960,540) if WIDE else (450,976); SUF='_w' if WIDE else ''
def reset(w=540,h=1170,spp=40):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=8; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=8; c.transparent_max_bounces=8; c.volume_bounces=0; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.seed=7
    r=s.render; r.resolution_x=w; r.resolution_y=h; r.image_settings.file_format='PNG'; r.use_persistent_data=True
    s.view_settings.view_transform='Khronos PBR Neutral'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(.02,.002,.002,1); return s
def cam(s,loc=(0,-10,0),look=(0,0,0),lens=70,fstop=1.6,focus=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36
    c.dof.use_dof=True; c.dof.focus_distance=focus or (Vector(look)-Vector(loc)).length; c.dof.aperture_fstop=fstop; s.camera=o; return o
def area(s,loc,look,size,power,color,sy=None):
    l=bpy.data.lights.new('l','AREA'); l.energy=power; l.color=color; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def mesh(s,name,v,f,mat,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in v],[],f); m.update(); o=bpy.data.objects.new(name,m); s.collection.objects.link(o); m.materials.append(mat)
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    return o
def setv(o,v): o.data.vertices.foreach_set('co',np.asarray(v,dtype=np.float32).ravel()); o.data.update()
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; return m,m.node_tree.nodes,m.node_tree.links
def principled(name,**k):
    m,n,l=mat(name); p=n['Principled BSDF']
    for a,b in k.items(): p.inputs[a.replace('_',' ')].default_value=b
    return m,p,n,l
def ico(sub):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); v=np.array([x.co[:] for x in b.verts]); f=[[q.index for q in p.verts] for p in b.faces]; b.free(); return v,f
def backdrop(s,c0,c1,glow,y=9,strength=1.):
    m,n,l=mat('bg'); n.clear(); out=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); q=n.new('ShaderNodeTexGradient'); q.gradient_type='SPHERICAL'; r=n.new('ShaderNodeValToRGB')
    mp.inputs['Scale'].default_value=(.088 if WIDE else .15,1,.085); mp.inputs['Location'].default_value=glow
    l.new(g.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],q.inputs[0]); l.new(q.outputs[0],r.inputs[0]); r.color_ramp.elements[0].color=(*c0,1); r.color_ramp.elements[1].color=(*c1,1); r.color_ramp.elements[1].position=.95; r.color_ramp.interpolation='EASE'
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.35; ns.inputs['Detail'].default_value=4; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.6; l.new(g.outputs['Object'],ns.inputs['Vector']); l.new(r.outputs[0],mx.inputs[6]); l.new(ns.outputs[1],mx.inputs[7]); l.new(mx.outputs[2],e.inputs[0]); e.inputs[1].default_value=strength*2; l.new(e.outputs[0],out.inputs[0])
    o=mesh(s,'bg',[(-14,0,-18),(14,0,-18),(14,0,18),(-14,0,18)],[(0,1,2,3)],m,False); o.rotation_euler=(0,0,0); o.location=(0,y,0); return o
def out(s,p): s.render.filepath=p; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',os.path.basename(p),round(time.time()-t,1),flush=True)

def card(s,loc,rad,c0,c1,strength,rot=(0,0,0)):
    """A glowing gradient seen only through glass, never directly."""
    m,n,l=mat('card'); n.clear(); o_=n.new('ShaderNodeOutputMaterial'); e=n.new('ShaderNodeEmission'); g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/rad,1/rad,1/rad); q=n.new('ShaderNodeTexGradient'); q.gradient_type='SPHERICAL'; r=n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='EASE'
    l.new(g.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],q.inputs[0]); l.new(q.outputs[0],r.inputs[0]); r.color_ramp.elements[0].color=(0,0,0,1); r.color_ramp.elements[1].color=(*c1,1); k=r.color_ramp.elements.new(.4); k.color=(*c0,1); l.new(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=strength; l.new(e.outputs[0],o_.inputs[0])
    if WIDE: tp=n.new('ShaderNodeBsdfTransparent'); ad=n.new('ShaderNodeAddShader'); l.new(e.outputs[0],ad.inputs[0]); l.new(tp.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],o_.inputs[0])
    o=mesh(s,'card',[(-rad,0,-rad),(rad,0,-rad),(rad,0,rad),(-rad,0,rad)],[(0,1,2,3)],m,False); o.location=loc; o.rotation_euler=rot; o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False; return o
