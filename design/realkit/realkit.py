# Shared toolkit for the realistic re-renders of the designed perfume pages (Dekito, 1–2 Jan 2027: "kesannya masih
# animasi banget, tolong buat realistis … gas terus, seluruh halaman satu-satu"). Taken from pantura/render/pantura_real.py,
# the first one he approved: Blender 5 Cycles on the Mac's GPU, AgX, scanned Poly Haven surfaces, plants and skies
# (fetch.py, CC0, never committed), motion blur and depth of field. A page's script does `from realkit import *`, defines
# build(spp, w, h) -> (scene, at(p)) keeping the old film's camera beats (the words land on the same pictures), and ends
# with main(build, 'name'). Post (grade, lens, grain, cream, the bottle from his photo) is in finish.py.
#   PH=<assets> Blender -b --factory-startup --python x_real.py -- still 64 0.1 0.5 0.9   (WIDE=1 for laptops, PCT=50 smaller)
#   PH=<assets> Blender -b --factory-startup --python x_real.py -- run 80                  (200 frames into f_<name>[_w]/)
import bpy, bmesh, math, os, sys, json, time, glob
import numpy as np
from mathutils import Vector, Euler

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PH = os.environ.get('PH', 'ph')
WIDE = bool(os.environ.get('WIDE')); SUF = '_w' if WIDE else ''
RW, RH = (1280, 720) if WIDE else (540, 1172)
B = int(os.environ.get('B', 200))
TAU = 2 * math.pi
sst = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(min(1.0, max(0.0, (x - a) / (b - a))))
lerp = lambda a, b, t: tuple(x * (1 - t) + y * t for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a * (1 - t) + b * t

def reset(w, h, spp, volume=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == 'METAL'
        c.device = 'GPU'
    except Exception as e:
        print('GPU off:', e)
    c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 10; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 8; c.transparent_max_bounces = 32
    c.volume_bounces = 1 if volume else 0; c.volume_step_rate = 4
    c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.seed = 7
    r = s.render; r.resolution_x = w; r.resolution_y = h; r.image_settings.file_format = 'PNG'; r.use_persistent_data = True
    r.use_motion_blur = True; r.motion_blur_shutter = .35; r.film_transparent = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = 0
    w_ = bpy.data.worlds.new('w'); s.world = w_; w_.use_nodes = True
    return s

def link(s, o, col=None): (col or s.collection).objects.link(o); return o

def mesh_obj(s, name, verts, faces, mat=None, smooth=False, col=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); m.update()
    o = bpy.data.objects.new(name, m); link(s, o, col)
    if mat: m.materials.append(mat)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o

def setv(o, v): o.data.vertices.foreach_set('co', np.asarray(v, dtype=np.float32).ravel()); o.data.update()

def nodes_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    return m, nt.nodes, nt.links, nt.nodes['Principled BSDF']

def setp(p, **k):
    for a, b in k.items(): p.inputs[a.replace('_', ' ')].default_value = b

def plain(name, **k):
    m, n, l, p = nodes_mat(name); setp(p, **k); return m

def tex_mat(name, asset, scale=1.0, disp=0.0, tint=None, rough_mul=1.0, extra=None, coord='Object'):
    """A scanned Poly Haven surface: colour, normal and roughness maps, tiled by `scale` metres."""
    m, n, l, p = nodes_mat(name); d = f'{PH}/tex/{asset}/{asset}'
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale, 1 / scale, 1 / scale)
    l.new(tc.outputs[coord], mp.inputs[0])
    def img(kind, non_color):
        f = (glob.glob(d + f'_{kind}.*') or [None])[0]
        if not f: return None
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True)
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        if coord == 'Object': t.projection = 'BOX'; t.projection_blend = .3
        l.new(mp.outputs[0], t.inputs[0]); return t
    col = img('Diffuse', False) or img('diff', False); nor = img('nor_gl', True); rgh = img('Rough', True) or img('rough', True)
    if col:
        if tint:
            mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            mx.inputs[7].default_value = (*tint, 1); l.new(col.outputs[0], mx.inputs[6]); l.new(mx.outputs[2], p.inputs['Base Color'])
        else: l.new(col.outputs[0], p.inputs['Base Color'])
    if nor: nm = n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1.0; l.new(nor.outputs[0], nm.inputs[1]); l.new(nm.outputs[0], p.inputs['Normal'])
    if rgh:
        mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = rough_mul; l.new(rgh.outputs[0], mu.inputs[0]); l.new(mu.outputs[0], p.inputs['Roughness'])
    if disp:
        dt = img('Displacement', True) or img('disp', True)
        if dt: dn = n.new('ShaderNodeDisplacement'); dn.inputs['Scale'].default_value = disp; l.new(dt.outputs[0], dn.inputs['Height']); l.new(dn.outputs[0], n['Material Output'].inputs['Displacement']); m.displacement_method = 'BOTH'
    if extra: extra(m, n, l, p, tc)
    return m

def add_scan(m, asset, scale=1.0, tint=(1, 1, 1), normal=1.0, mix=1.0):
    """Lay a Poly Haven scan's colour (times tint, blended over what is there by `mix`) and its normal map into an existing
    Principled material, so an old hand-built material keeps its logic (emission, attributes) and gains a real surface."""
    n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; d = f'{PH}/tex/{asset}/{asset}'
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale,) * 3; l.new(tc.outputs['Object'], mp.inputs[0])
    def img(kind, nc):
        fs = glob.glob(d + f'_{kind}.*')
        if not fs: return None
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(fs[0], check_existing=True); t.projection = 'BOX'; t.projection_blend = .3
        if nc: t.image.colorspace_settings.name = 'Non-Color'
        l.new(mp.outputs[0], t.inputs[0]); return t
    col = img('Diffuse', False); nor = img('nor_gl', True)
    if col:
        tm = n.new('ShaderNodeMix'); tm.data_type = 'RGBA'; tm.blend_type = 'MULTIPLY'; tm.inputs[0].default_value = 1; tm.inputs[7].default_value = (*tint, 1); l.new(col.outputs[0], tm.inputs[6])
        old = p.inputs['Base Color'].links[0].from_socket if p.inputs['Base Color'].links else None
        if old is not None and mix < 1:
            bl = n.new('ShaderNodeMix'); bl.data_type = 'RGBA'; bl.inputs[0].default_value = mix; l.new(old, bl.inputs[6]); l.new(tm.outputs[2], bl.inputs[7]); l.new(bl.outputs[2], p.inputs['Base Color'])
        else: l.new(tm.outputs[2], p.inputs['Base Color'])
    if nor:
        nm = n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = normal; l.new(nor.outputs[0], nm.inputs[1]); l.new(nm.outputs[0], p.inputs['Normal'])
    return m

HIDDEN = None
def hidden(s):
    global HIDDEN
    if HIDDEN is None or HIDDEN.name not in bpy.data.collections:
        HIDDEN = bpy.data.collections.new('library'); s.collection.children.link(HIDDEN)
        HIDDEN.hide_render = True; HIDDEN.hide_viewport = True
    return HIDDEN

def load_asset(s, asset, pick=None, lod='LOD0'):
    """Append an asset's meshes into one collection (kept out of render) and return it for instancing."""
    f = f'{PH}/models/{asset}/{asset}.blend'
    with bpy.data.libraries.load(f, link=False) as (src, dst): dst.objects = list(src.objects)
    objs = [o for o in dst.objects if o is not None]
    ms = [o for o in objs if o.type == 'MESH']
    if pick: use = [o for o in ms if pick(o.name)]
    else:
        use = [o for o in ms if lod in o.name and 'geonodes' not in o.name] or \
              [o for o in ms if 'geometry_nodes' not in o.name and not o.name.endswith('_geo')] or ms
    col = bpy.data.collections.new(asset); hidden(s).children.link(col)
    for o in use:
        o.parent = None; o.location = (0, 0, 0); o.modifiers.clear(); col.objects.link(o)
    for o in objs:
        if o not in use and o.users == 0: bpy.data.objects.remove(o)
    return col

def instance(s, col, loc, rot=(0, 0, 0), scale=1.0, parent=None):
    e = bpy.data.objects.new(col.name, None); e.instance_type = 'COLLECTION'; e.instance_collection = col; link(s, e)
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3 if np.isscalar(scale) else scale
    if parent: e.parent = parent
    return e

def scatter(s, surface, cols, density, seed, scale=(1, 1), yaw=True, tilt=.08, name='scatter', mask=None, keep=True):
    """Geometry-nodes scatter: instances of the given collections over `surface`. `mask` is a vertex-group name whose
    weights thin the density (0 = none there)."""
    gn = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    gn.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    gn.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n, l = gn.nodes, gn.links; gi = n.new('NodeGroupInput'); go = n.new('NodeGroupOutput')
    dist = n.new('GeometryNodeDistributePointsOnFaces'); dist.inputs['Density'].default_value = density; dist.inputs['Seed'].default_value = seed
    l.new(gi.outputs[0], dist.inputs['Mesh'])
    if mask:
        na = n.new('GeometryNodeInputNamedAttribute'); na.data_type = 'FLOAT'; na.inputs['Name'].default_value = mask
        mf = n.new('ShaderNodeMath'); mf.operation = 'MULTIPLY'; mf.inputs[1].default_value = density
        l.new(na.outputs['Attribute'], mf.inputs[0]); l.new(mf.outputs[0], dist.inputs['Density'])
    joined = n.new('GeometryNodeJoinGeometry')
    for c in cols:
        ci = n.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = c; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
        l.new(ci.outputs[0], joined.inputs[0])
    inst = n.new('GeometryNodeInstanceOnPoints'); inst.inputs['Pick Instance'].default_value = True
    l.new(dist.outputs['Points'], inst.inputs['Points']); l.new(joined.outputs[0], inst.inputs['Instance'])
    ri = n.new('FunctionNodeRandomValue'); ri.data_type = 'INT'; ri.inputs['Min'].default_value = 0; ri.inputs['Max'].default_value = 999; ri.inputs['Seed'].default_value = seed + 1
    l.new(ri.outputs[0], inst.inputs['Instance Index'])
    rr = n.new('FunctionNodeRandomValue'); rr.data_type = 'FLOAT_VECTOR'; rr.inputs['Seed'].default_value = seed + 2
    rr.inputs['Min'].default_value = (-tilt, -tilt, 0); rr.inputs['Max'].default_value = (tilt, tilt, TAU if yaw else 0)
    l.new(rr.outputs[0], inst.inputs['Rotation'])
    rs = n.new('FunctionNodeRandomValue'); rs.data_type = 'FLOAT'; rs.inputs['Min'].default_value = scale[0]; rs.inputs['Max'].default_value = scale[1]; rs.inputs['Seed'].default_value = seed + 3
    l.new(rs.outputs[0], inst.inputs['Scale'])
    join2 = n.new('GeometryNodeJoinGeometry'); l.new(inst.outputs[0], join2.inputs[0]); l.new(join2.outputs[0], go.inputs[0])
    if keep: l.new(gi.outputs[0], join2.inputs[0])                       # keep=False: only the instances are drawn
    md = surface.modifiers.new(name, 'NODES'); md.node_group = gn
    return md

def plane(s, name, x0, x1, y0, y1, z, mat, nx=1, ny=1, col=None, zf=None):
    V = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z) for j in range(ny + 1) for i in range(nx + 1)]
    if zf: V = [(x, y, z + zf(x, y)) for x, y, z in V]
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return mesh_obj(s, name, V, F, mat, col=col, smooth=bool(zf))

def box(s, name, c, size, mat, parent=None, bevel=.02, col=None):
    x, y, z = size[0] / 2, size[1] / 2, size[2] / 2
    V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh_obj(s, name, V, F, mat, col=col); o.location = c
    if bevel:
        bv = o.modifiers.new('bevel', 'BEVEL'); bv.width = bevel; bv.segments = 2
    if parent: o.parent = parent
    return o

def cyl(s, name, r, depth, mat, n=24, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); link(s, o)
    m.materials.append(mat); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if parent: o.parent = parent
    o.location = loc; o.rotation_euler = rot; return o

def lathe(prof, n=24):
    """A solid of revolution around z from (radius, z) points."""
    V = [(r * math.cos(TAU * k / n), r * math.sin(TAU * k / n), z) for r, z in prof for k in range(n)]
    F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(prof) - 1) for k in range(n)]
    return V, F

def tube(s, name, pts, radius, mat, res=8, taper=None, parent=None):
    """A bevelled curve through pts (a stem, a vine, a rope); taper(u) scales the radius along it."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = res // 4; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    for k, p in enumerate(pts):
        sp.points[k].co = (*p, 1); sp.points[k].radius = taper(k / max(1, len(pts) - 1)) if taper else 1
    o = bpy.data.objects.new(name, cu); link(s, o); cu.materials.append(mat)
    if parent: o.parent = parent
    return o

# ---------------------------------------------------------------------------------------------------------- sky
def hdr_sun(path):
    """Azimuth and elevation of the brightest spot of an equirect HDRI (the sun), and the image."""
    im = bpy.data.images.load(path, check_existing=True); w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)[..., :3].sum(2)
    y, x = np.unravel_index(np.argmax(px), px.shape)
    return (x / w) * TAU - math.pi, (y / h - .5) * math.pi, im

class Sky:
    """One or more HDRIs blended in order by sky.mix(t) (0..len-1), each turned so its sun stands at world azimuth `want`
    (radians, 0 = +x, pi/2 = +y ahead), plus a sun lamp on that sun for one sharp shadow. strength scales all of it."""
    def __init__(self, s, names, want=math.pi / 2, sun=True, strength=1.0):
        nt = s.world.node_tree; n, l = nt.nodes, nt.links; n.clear(); out = n.new('ShaderNodeOutputWorld')
        tc = n.new('ShaderNodeTexCoord'); self.bg = []; self.el = []; self.mixers = []; self.want = want; last = None
        for k, nm in enumerate(names):
            az, el, im = hdr_sun(f'{PH}/hdri/{nm}.hdr'); self.el.append(el)
            mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['Generated'], mp.inputs[0]); mp.inputs['Rotation'].default_value = (0, 0, (math.pi - az) - want)
            e = n.new('ShaderNodeTexEnvironment'); e.image = im; l.new(mp.outputs[0], e.inputs[0])
            b = n.new('ShaderNodeBackground'); b.inputs[1].default_value = strength; l.new(e.outputs[0], b.inputs[0]); self.bg.append(b)
            if last is None: last = b.outputs[0]
            else:
                mx = n.new('ShaderNodeMixShader'); l.new(last, mx.inputs[1]); l.new(b.outputs[0], mx.inputs[2]); last = mx.outputs[0]; self.mixers.append(mx)
        l.new(last, out.inputs[0]); self.sun = None
        if sun:
            self.sun = bpy.data.lights.new('sun', 'SUN'); self.sun.angle = math.radians(.55); self.so = bpy.data.objects.new('sun', self.sun); link(s, self.so)
        print('SKY', [(nm, round(math.degrees(e), 1)) for nm, e in zip(names, self.el)])
    def mix(self, t):
        for k, mx in enumerate(self.mixers, 1): mx.inputs[0].default_value = min(1.0, max(0.0, t - (k - 1)))
    def place_sun(self, el, energy, color=(1, .96, .9), az=None):
        if not self.sun: return
        a = self.want if az is None else az
        d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)))
        self.so.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); self.sun.energy = energy; self.sun.color = color

def fog(s, density, center, size, color=(1, 1, 1), anis=.2):
    """A box of low haze (volume scatter), out of shadows, so the air has depth."""
    o = box(s, 'fog', center, size, None, bevel=0)
    m, n, l, p = nodes_mat('fog'); n.remove(p); vs = n.new('ShaderNodeVolumePrincipled'); vs.inputs['Density'].default_value = density
    vs.inputs['Color'].default_value = (*color, 1); vs.inputs['Anisotropy'].default_value = anis
    l.new(vs.outputs[0], n['Material Output'].inputs['Volume']); o.data.materials.append(m); o.visible_shadow = False
    s.cycles.volume_bounces = max(s.cycles.volume_bounces, 1); return o, vs

def camera(s, lens, wide_lens=None):
    cd = bpy.data.cameras.new('cam'); cm = bpy.data.objects.new('cam', cd); link(s, cm); s.camera = cm
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.lens = (wide_lens or lens * 1.35) if WIDE else lens; cd.dof.use_dof = True; cd.clip_end = 20000
    return cm, cd

def aim(cm, at_pt, roll=0.0):
    d = Vector(at_pt) - Vector(cm.location); cm.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if roll: cm.rotation_euler.rotate_axis('Z', roll)

def area(s, loc, look, size, power, color=(1, 1, 1), sy=None):
    l_ = bpy.data.lights.new('l', 'AREA'); l_.energy = power; l_.color = color; l_.size = size
    if sy: l_.shape = 'RECTANGLE'; l_.size_y = sy
    o = bpy.data.objects.new('l', l_); link(s, o); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def point(s, loc, power, color=(1, .6, .3), radius=.05):
    l_ = bpy.data.lights.new('p', 'POINT'); l_.energy = power; l_.color = color; l_.shadow_soft_size = radius
    o = bpy.data.objects.new('p', l_); link(s, o); o.location = loc; return o

# ---------------------------------------------------------------------------------------------------------- driver
def out(s, p):
    s.render.filepath = p; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', os.path.basename(p), round(time.time() - t, 1), flush=True)

def main(build, name):
    """still <spp> p p …  |  run <spp>  (frames already there are kept, so a stopped run resumes)."""
    mode = ARGV[0]
    if mode == 'still':
        pct = int(os.environ.get('PCT', 100)); s, at = build(int(ARGV[1]), RW * pct // 100, RH * pct // 100)
        os.makedirs('stills', exist_ok=True)
        for p in map(float, ARGV[2:]):
            at(p); s.frame_set(1); out(s, os.path.abspath(f'stills/{name}_{p}{SUF}.png'))
    else:
        s, at = build(int(ARGV[1])); D = f'f_{name}{SUF}'; os.makedirs(D, exist_ok=True)
        for i in [*range(0, B, 4), *range(2, B, 4), *range(1, B, 2)]:
            f = f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i / (B - 1)); s.frame_set(1); out(s, os.path.abspath(f))
