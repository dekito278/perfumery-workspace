# Pantura, realistic re-render (Dekito, 1 Jan 2027: "kesannya masih animasi banget, tolong buat realistis").
# Same agreed journey and the same camera path as pantura.py (so the words still land on the same pictures), but built
# from scanned Poly Haven ground, plants, trees and skies (fetch_assets.py, CC0), vehicles modelled with rounded edges,
# real glass, chrome, tyres, lamps and road dust, rendered on the Mac's GPU with AgX. Post (grade, heat shimmer, bloom,
# lens, grain, cream and the bottle) stays in panturapost.py.
#   PH=<assets> Blender -b --factory-startup --python pantura_real.py -- still 64 0.05 0.3 0.5 0.7   (WIDE=1 for laptops)
#   PH=<assets> Blender -b --factory-startup --python pantura_real.py -- run 64
import bpy, bmesh, math, os, sys, json, time, glob
import numpy as np
from mathutils import Vector

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PH = os.environ.get('PH', 'ph')
WIDE = bool(os.environ.get('WIDE')); SUF = '_w' if WIDE else ''
RW, RH = (1280, 720) if WIDE else (540, 1172)
B = int(os.environ.get('B', 200))
TAU = 2 * math.pi
sst = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(min(1.0, max(0.0, (x - a) / (b - a))))
R = np.random.default_rng(5)

# ---------------------------------------------------------------------------------------------------------- setup
def reset(w, h, spp):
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

def nodes_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    return m, nt.nodes, nt.links, nt.nodes['Principled BSDF']

def setp(p, **k):
    for a, b in k.items(): p.inputs[a.replace('_', ' ')].default_value = b

def plain(name, **k):
    m, n, l, p = nodes_mat(name); setp(p, **k); return m

def tex_mat(name, asset, scale=1.0, disp=0.0, tint=None, rough_mul=1.0, extra=None):
    """A scanned Poly Haven surface: colour, normal and roughness maps, tiled by `scale` metres."""
    m, n, l, p = nodes_mat(name); d = f'{PH}/tex/{asset}/{asset}'
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale, 1 / scale, 1 / scale)
    l.new(tc.outputs['Object'], mp.inputs[0])
    def img(kind, non_color):
        f = (glob.glob(d + f'_{kind}.*') or [None])[0]
        if not f: return None
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True)
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        t.projection = 'BOX'; t.projection_blend = .3; l.new(mp.outputs[0], t.inputs[0]); return t
    col = img('Diffuse', False); nor = img('nor_gl', True); rgh = img('Rough', True)
    if col:
        if tint:
            mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            mx.inputs[7].default_value = (*tint, 1); l.new(col.outputs[0], mx.inputs[6]); l.new(mx.outputs[2], p.inputs['Base Color'])
        else: l.new(col.outputs[0], p.inputs['Base Color'])
    if nor: nm = n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1.0; l.new(nor.outputs[0], nm.inputs[1]); l.new(nm.outputs[0], p.inputs['Normal'])
    if rgh:
        mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = rough_mul; l.new(rgh.outputs[0], mu.inputs[0]); l.new(mu.outputs[0], p.inputs['Roughness'])
    if disp:
        dt = img('Displacement', True)
        if dt: dn = n.new('ShaderNodeDisplacement'); dn.inputs['Scale'].default_value = disp; l.new(dt.outputs[0], dn.inputs['Height']); l.new(dn.outputs[0], n['Material Output'].inputs['Displacement']); m.displacement_method = 'BOTH'
    if extra: extra(m, n, l, p, tc)
    return m

# ---------------------------------------------------------------------------------------------------------- assets
HIDDEN = None
def hidden(s):
    global HIDDEN
    if HIDDEN is None:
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

def scatter(s, surface, cols, density, seed, scale=(1, 1), yaw=True, tilt=.08, name='scatter'):
    """Geometry-nodes scatter: instances of the given collections over `surface` (kept, drawn only as instances)."""
    gn = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    gn.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    gn.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n, l = gn.nodes, gn.links; gi = n.new('NodeGroupInput'); go = n.new('NodeGroupOutput')
    dist = n.new('GeometryNodeDistributePointsOnFaces'); dist.inputs['Density'].default_value = density; dist.inputs['Seed'].default_value = seed
    l.new(gi.outputs[0], dist.inputs['Mesh'])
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
    join2 = n.new('GeometryNodeJoinGeometry'); l.new(gi.outputs[0], join2.inputs[0]); l.new(inst.outputs[0], join2.inputs[0]); l.new(join2.outputs[0], go.inputs[0])
    md = surface.modifiers.new(name, 'NODES'); md.node_group = gn
    return md

def plane(s, name, x0, x1, y0, y1, z, mat, nx=1, ny=1, col=None):
    V = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z) for j in range(ny + 1) for i in range(nx + 1)]
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return mesh_obj(s, name, V, F, mat, col=col)

# ---------------------------------------------------------------------------------------------------------- sky
def hdr_sun(path):
    """Azimuth and elevation of the brightest spot of an equirect HDRI (the sun)."""
    im = bpy.data.images.load(path, check_existing=True); w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)[..., :3].sum(2)
    y, x = np.unravel_index(np.argmax(px), px.shape)
    return (x / w) * TAU - math.pi, (y / h - .5) * math.pi, im   # blender: u=0 at -x... (see sky())

def sky(s):
    nt = s.world.node_tree; n, l = nt.nodes, nt.links; n.clear(); out = n.new('ShaderNodeOutputWorld')
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['Generated'], mp.inputs[0])
    az1, el1, im1 = hdr_sun(f'{PH}/hdri/kloofendal_48d_partly_cloudy_puresky.hdr'); az2, el2, im2 = hdr_sun(f'{PH}/hdri/evening_road_01_puresky.hdr')
    e1 = n.new('ShaderNodeTexEnvironment'); e1.image = im1; e2 = n.new('ShaderNodeTexEnvironment'); e2.image = im2
    mp2 = n.new('ShaderNodeMapping'); l.new(tc.outputs['Generated'], mp2.inputs[0])
    l.new(mp.outputs[0], e1.inputs[0]); l.new(mp2.outputs[0], e2.inputs[0])
    # the sun ahead and to the left, over the sea (+y ahead, -x the sea). Blender's equirect lookup: u = atan2(d.y, -d.x)/2pi + .5,
    # so an HDRI sun at u sits at world angle pi - (u-.5)*2pi; a mapping rotation r moves it to that angle minus r.
    want = math.atan2(.83, -.55)
    rot = lambda az: (math.pi - az) - want
    mp.inputs['Rotation'].default_value = (0, 0, rot(az1)); mp2.inputs['Rotation'].default_value = (0, 0, rot(az2))
    b1 = n.new('ShaderNodeBackground'); b2 = n.new('ShaderNodeBackground'); l.new(e1.outputs[0], b1.inputs[0]); l.new(e2.outputs[0], b2.inputs[0])
    mx = n.new('ShaderNodeMixShader'); l.new(b1.outputs[0], mx.inputs[1]); l.new(b2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    print('SUN midday el', round(math.degrees(el1), 1), 'dusk el', round(math.degrees(el2), 1))
    sky.want = want; sky.el = (el1, el2)
    return b1, b2, mx

# ---------------------------------------------------------------------------------------------------------- vehicles
def beveled(s, name, prof, width, mat, bevel=.06, seg=3, parent=None, loc=(0, 0, 0), col=None):
    """A solid from a side profile (y, z points, counter-clockwise) extruded across x, its edges rounded."""
    n = len(prof); V = [(-width / 2, y, z) for y, z in prof] + [(width / 2, y, z) for y, z in prof]
    F = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh_obj(s, name, V, F, mat, col=col)
    bv = o.modifiers.new('bevel', 'BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'; bv.harden_normals = False
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if parent: o.parent = parent
    o.location = loc; return o

def box(s, name, c, size, mat, parent=None, bevel=.02, col=None):
    x, y, z = size[0] / 2, size[1] / 2, size[2] / 2
    V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh_obj(s, name, V, F, mat, col=col); o.location = c
    if bevel:
        bv = o.modifiers.new('bevel', 'BEVEL'); bv.width = bevel; bv.segments = 2
    if parent: o.parent = parent
    return o

def cyl(s, name, r, depth, mat, n=24, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=depth)
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); link(s, o)
    m.materials.append(mat); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if parent: o.parent = parent
    o.location = loc; o.rotation_euler = rot; return o

class Mats: pass
def vehicle_mats():
    M = Mats()
    def paint(name, c, metal=.3):
        m, n, l, p = nodes_mat(name); setp(p, Base_Color=(*c, 1), Metallic=metal, Roughness=.32, Coat_Weight=1, Coat_Roughness=.03)
        # road dust settles low on the body and in the creases
        tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
        mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .9; mr.inputs[2].default_value = .15; l.new(sep.outputs[2], mr.inputs[0])
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6; nz.inputs['Detail'].default_value = 10; l.new(tc.outputs['Object'], nz.inputs['Vector'])
        mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(mr.outputs[0], mu.inputs[0]); l.new(nz.outputs[0], mu.inputs[1])
        cr = n.new('ShaderNodeMapRange'); cr.inputs[1].default_value = .25; cr.inputs[2].default_value = .55; l.new(mu.outputs[0], cr.inputs[0])
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*c, 1); mx.inputs[7].default_value = (.32, .27, .20, 1)
        l.new(cr.outputs[0], mx.inputs[0]); l.new(mx.outputs[2], p.inputs['Base Color'])
        inv = n.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; l.new(cr.outputs[0], inv.inputs[1]); l.new(inv.outputs[0], p.inputs['Coat Weight'])
        rg = n.new('ShaderNodeMapRange'); rg.inputs[3].default_value = .3; rg.inputs[4].default_value = .85; l.new(cr.outputs[0], rg.inputs[0]); l.new(rg.outputs[0], p.inputs['Roughness'])
        return m
    cols = [(.78, .55, .04), (.06, .30, .10), (.62, .06, .03), (.82, .82, .80), (.05, .17, .45), (.45, .46, .48), (.03, .03, .035), (.86, .86, .84), (.80, .36, .03), (.55, .70, .72)]
    M.paint = [paint(f'paint{i}', c) for i, c in enumerate(cols)]
    M.glass = plain('glass', Base_Color=(.012, .014, .016, 1), Roughness=.07, Specular_IOR_Level=.45)
    M.chrome = plain('chrome', Base_Color=(.85, .85, .85, 1), Metallic=1, Roughness=.12)
    M.rubber = plain('rubber', Base_Color=(.018, .018, .018, 1), Roughness=.75)
    M.rim = plain('rim', Base_Color=(.55, .55, .56, 1), Metallic=1, Roughness=.35)
    M.plastic = plain('black_plastic', Base_Color=(.02, .02, .02, 1), Roughness=.55)
    M.plate = plain('plate', Base_Color=(.015, .015, .015, 1), Roughness=.5)           # Indonesian plates: black, no legible text
    M.wood = tex_mat('truckbed', 'weathered_planks', 1.2)
    M.rust = tex_mat('chassis', 'rust_coarse_01', .8, tint=(.5, .45, .42))
    def tarp(name, c):
        m, n, l, p = nodes_mat(name); setp(p, Base_Color=(*c, 1), Roughness=.82, Sheen_Weight=.5)
        tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.6; w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 3
        l.new(tc.outputs['Object'], w.inputs['Vector']); bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .35; l.new(w.outputs[1], bm.inputs['Height']); l.new(bm.outputs[0], p.inputs['Normal'])
        return m
    M.tarp = [tarp('tarp_blue', (.03, .14, .42)), tarp('tarp_orange', (.75, .30, .04)), tarp('tarp_green', (.05, .22, .12))]
    def lamp(name, color, lens):
        m, n, l, p = nodes_mat(name); setp(p, Base_Color=(*lens, 1), Roughness=.08, Transmission_Weight=.6, Emission_Color=(*color, 1), Emission_Strength=0)
        return m, p
    M.brake, M.brake_p = lamp('brake', (1, .03, .01), (.55, .02, .01))
    M.head, M.head_p = lamp('head', (1, .9, .7), (.9, .9, .88))
    M.amber = plain('amber', Base_Color=(.9, .35, .0, 1), Roughness=.1, Transmission_Weight=.5)
    # red-and-white reflective tape, on the back of nearly every truck on that road
    m, n, l, p = nodes_mat('tape'); setp(p, Roughness=.25, Coat_Weight=.6)
    tc = n.new('ShaderNodeTexCoord'); wv = n.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'; wv.wave_profile = 'SAW'; wv.inputs['Scale'].default_value = 1.6
    l.new(tc.outputs['Object'], wv.inputs['Vector']); cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; e = cr.color_ramp.elements
    e[0].color = (.75, .02, .02, 1); e[1].position = .5; e[1].color = (.85, .85, .82, 1); l.new(wv.outputs[1], cr.inputs[0]); l.new(cr.outputs[0], p.inputs['Base Color'])
    M.tape = m
    M.frame = plain('frame', Base_Color=(.03, .03, .03, 1), Roughness=.4)
    return M

def arches(s, M, body, parent, axles, r, W, depth=.42):
    """Cut a wheel well into `body` over each wheel (side cutters only, so nothing can be seen through the car)."""
    for y in axles:
        for sx in (-1, 1):
            c = cyl(s, 'arch', r + .07, depth, M.rubber, 24, parent, (sx * (W / 2 - depth / 2 + .06), y, r), (0, math.pi / 2, 0))
            c.hide_render = True; c.display_type = 'WIRE'
            md = body.modifiers.new('arch', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c
            try: md.solver = 'MANIFOLD'
            except TypeError: md.solver = 'EXACT'

def wheel(s, M, parent, x, y, r, w):
    t = cyl(s, 'tyre', r, w, M.rubber, 28, parent, (x, y, r), (0, math.pi / 2, 0))
    bv = t.modifiers.new('b', 'BEVEL'); bv.width = r * .25; bv.segments = 4
    cyl(s, 'rim', r * .62, w + .01, M.rim, 24, parent, (x + (.004 if x > 0 else -.004), y, r), (0, math.pi / 2, 0))

def car(s, M, c, parent):
    """A small MPV, the commonest car on that road: rounded body, glasshouse, lamps, plate, bumpers."""
    L, W = 4.2, 1.7
    body = [(-L / 2, .28), (L / 2, .28), (L / 2, .72), (L / 2 - .55, .95), (L / 2 - 1.3, 1.02), (-L / 2 + .1, 1.05), (-L / 2, .9)]
    b = beveled(s, 'body', body, W, c, .09, 4, parent); arches(s, M, b, parent, (-L * .31, L * .31), .31, W)
    top = [(L / 2 - 1.3, 1.0), (L / 2 - 2.0, 1.55), (-L / 2 + .25, 1.57), (-L / 2 + .08, 1.03)]
    beveled(s, 'pillars', top, W - .16, c, .05, 3, parent)
    beveled(s, 'glass_l', [(L / 2 - 1.42, 1.06), (L / 2 - 2.02, 1.5), (-L / 2 + .35, 1.52), (-L / 2 + .2, 1.08)], W - .12, M.glass, .03, 2, parent)
    beveled(s, 'rear_glass', [(-L / 2 + .08, 1.1), (-L / 2 + .12, 1.1), (-L / 2 + .28, 1.5), (-L / 2 + .24, 1.5)], W - .42, M.glass, .02, 2, parent)
    beveled(s, 'roof', [(L / 2 - 2.0, 1.53), (-L / 2 + .25, 1.55), (-L / 2 + .25, 1.66), (L / 2 - 2.0, 1.62)], W - .14, c, .05, 3, parent)
    for sx in (-1, 1): box(s, 'mirror', (sx * (W / 2 + .08), L / 2 - 1.35, 1.05), (.1, .16, .12), c, parent, .03)
    for yy in (-L * .31, L * .31):
        for xx in (-W / 2 + .12, W / 2 - .12): wheel(s, M, parent, xx, yy, .31, .2)
    box(s, 'bumper_r', (0, -L / 2 - .02, .42), (W - .02, .14, .2), M.plastic, parent, .05)
    box(s, 'bumper_f', (0, L / 2 + .02, .42), (W - .02, .14, .2), M.plastic, parent, .05)
    box(s, 'plate', (0, -L / 2 - .1, .5), (.42, .01, .12), M.plate, parent, .005)
    for sx in (-1, 1):
        box(s, 'brake', (sx * (W / 2 - .11), -L / 2 - .005, .9), (.2, .04, .3), M.brake, parent, .03)
        box(s, 'brake_wrap', (sx * (W / 2 - .01), -L / 2 + .1, .9), (.03, .18, .28), M.brake, parent, .02)
        box(s, 'head', (sx * (W / 2 - .2), L / 2 + .005, .74), (.3, .04, .12), M.head, parent, .02)
        box(s, 'rail', (sx * (W / 2 - .2), -.35, 1.69), (.04, 2.0, .04), M.plastic, parent, .015)
        for yy in (L * .08, -L * .2): box(s, 'door_seam', (sx * (W / 2 + .002), yy, .72), (.004, .008, .62), M.frame, parent, 0)
        box(s, 'trim', (sx * (W / 2 - .05), -.2, 1.05), (.012, L - 1.6, .03), M.plastic, parent, 0)
    box(s, 'hatch_seam', (0, -L / 2 - .002, .66), (W - .5, .004, .008), M.frame, parent, 0)
    box(s, 'garnish', (0, -L / 2 - .006, .72), (.6, .01, .05), M.chrome, parent, .005)
    box(s, 'wiper', (.1, -L / 2 + .14, 1.16), (.5, .02, .015), M.plastic, parent, 0)
    box(s, 'diffuser', (0, -L / 2 - .09, .34), (W - .3, .02, .06), M.frame, parent, 0)
    return L, W

def truck(s, M, c, parent):
    """A Colt-diesel style truck: short cab, wooden bed with a tarpaulin lashed over the load, dusty chassis."""
    L, W = 6.6, 2.2
    cab = [(L / 2 - 1.75, .55), (L / 2, .55), (L / 2, 1.2), (L / 2 - .15, 2.35), (L / 2 - 1.75, 2.45)]
    cb = beveled(s, 'cab', cab, W, c, .12, 4, parent); arches(s, M, cb, parent, (L / 2 - 1.1,), .45, W)
    beveled(s, 'ws', [(L / 2 - .02, 1.45), (L / 2 - .14, 2.25), (L / 2 - .3, 2.25), (L / 2 - .2, 1.45)], W - .2, M.glass, .02, 2, parent)
    box(s, 'chassis', (0, -.3, .62), (1.7, L - .6, .22), M.rust, parent, .02)
    bed_l = L - 2.0; cy = -L / 2 + bed_l / 2
    box(s, 'floor', (0, cy, .8), (W + .04, bed_l, .1), M.wood, parent, .01)
    for sx in (-1, 1): box(s, 'side', (sx * (W / 2 + .02), cy, 1.25), (.06, bed_l, .8), M.wood, parent, .01)
    box(s, 'tail', (0, -L / 2 + .03, 1.25), (W + .04, .06, .8), M.wood, parent, .01)
    box(s, 'front', (0, cy + bed_l / 2 - .03, 1.45), (W + .04, .06, 1.2), M.wood, parent, .01)
    # the tarpaulin: a subdivided sheet over the load, sagging between the lashings
    nx, ny = 24, 40; V = []; F = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny; x = (u - .5) * (W + .1); y = cy + (v - .5) * (bed_l - .05)
            dome = 1 - (2 * u - 1) ** 6; z = 1.6 + .75 * dome * (1 - (2 * v - 1) ** 8) + .05 * math.sin(j * 1.9) * dome - .05 * abs(math.sin(v * 7 * math.pi)) * dome
            z = max(z, 1.3 + .3 * (1 - abs(2 * u - 1)))
            V.append((x, y, z))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    tp = mesh_obj(s, 'tarp', V, F, M.tarp[int(R.integers(len(M.tarp)))], True); tp.parent = parent
    sd = tp.modifiers.new('s', 'SOLIDIFY'); sd.thickness = .01
    for k in range(5):
        y = cy - bed_l / 2 + .3 + k * (bed_l - .6) / 4
        box(s, 'rope', (0, y, 2.0), (W + .12, .025, .02), M.plastic, parent, 0)
    for yy in (-L / 2 + 1.0, L / 2 - 1.1):
        for xx in (-W / 2 + .2, W / 2 - .2): wheel(s, M, parent, xx, yy, .45, .28 if yy < 0 else .22)
    for sx in (-1, 1): box(s, 'mudflap', (sx * (W / 2 - .3), -L / 2 + .55, .42), (.5, .02, .5), M.rubber, parent, .005)
    box(s, 'bumper', (0, -L / 2 - .05, .6), (W, .12, .14), M.rust, parent, .02)
    box(s, 'tape', (0, -L / 2 - .115, .6), (W - .1, .005, .08), M.tape, parent, 0)
    box(s, 'tape2', (0, -L / 2 - .005, 1.58), (W, .005, .06), M.tape, parent, 0)
    for sx in (-1, 1):
        box(s, 'mirror', (sx * (W / 2 + .2), L / 2 - .3, 1.9), (.06, .12, .32), M.frame, parent, .02)
        box(s, 'mirror_arm', (sx * (W / 2 + .1), L / 2 - .3, 1.9), (.2, .02, .02), M.frame, parent, 0)
    box(s, 'plate', (0, -L / 2 - .12, .78), (.44, .01, .13), M.plate, parent, .005)
    for sx in (-1, 1):
        box(s, 'brake', (sx * (W / 2 - .15), -L / 2 - .1, .68), (.22, .05, .12), M.brake, parent, .02)
        box(s, 'amber', (sx * (W / 2 - .4), -L / 2 - .1, .68), (.14, .05, .1), M.amber, parent, .02)
        box(s, 'head', (sx * (W / 2 - .25), L / 2 + .005, .9), (.3, .04, .16), M.head, parent, .02)
    return L, W

def bus(s, M, c, parent):
    """An intercity bus: long rounded body, tinted window band, livery stripe, big rear lamps."""
    L, W = 11.8, 2.5
    body = [(-L / 2, .45), (L / 2, .45), (L / 2, 1.2), (L / 2 - .1, 3.2), (L / 2 - .4, 3.45), (-L / 2 + .2, 3.45), (-L / 2, 3.2)]
    b = beveled(s, 'body', body, W, c, .18, 5, parent); arches(s, M, b, parent, (-L * .3, L * .33), .52, W)
    beveled(s, 'band', [(-L / 2 + .3, 2.0), (L / 2 - .15, 2.0), (L / 2 - .12, 2.95), (-L / 2 + .3, 2.95)], W + .02, M.glass, .05, 2, parent)
    for k in range(9): box(s, 'post', (0, -L / 2 + .9 + k * (L - 1.4) / 8, 2.47), (W + .04, .08, 1.0), M.frame, parent, .01)
    beveled(s, 'rear_glass', [(-L / 2 - .01, 2.2), (-L / 2 + .02, 2.2), (-L / 2 + .02, 3.1), (-L / 2 - .01, 3.1)], W - .4, M.glass, .02, 2, parent)
    beveled(s, 'stripe', [(-L / 2 + .05, 1.3), (L / 2 - .05, 1.3), (L / 2 - .05, 1.55), (-L / 2 + .05, 1.55)], W + .03, M.paint[int(R.integers(len(M.paint)))], .02, 2, parent)
    for yy in (-L * .3, L * .33):
        for xx in (-W / 2 + .2, W / 2 - .2): wheel(s, M, parent, xx, yy, .52, .3)
    box(s, 'plate', (0, -L / 2 - .09, .62), (.46, .01, .13), M.plate, parent, .005)
    box(s, 'aircon', (0, -L * .12, 3.56), (1.5, 2.8, .24), c, parent, .08)
    box(s, 'bumper', (0, -L / 2 - .05, .6), (W - .04, .16, .3), M.plastic, parent, .05)
    box(s, 'grille', (0, -L / 2 - .012, 1.35), (W - .7, .02, .55), M.frame, parent, .01)
    for k in range(7): box(s, 'louvre', (0, -L / 2 - .025, 1.12 + k * .075), (W - .76, .012, .02), M.chrome, parent, 0)
    for sx in (-1, 1):
        for yy in (-L * .12, L * .05, L * .2): box(s, 'seam', (sx * (W / 2 + .004), yy, .85), (.006, .012, .7), M.frame, parent, 0)
        box(s, 'sill', (sx * (W / 2 + .004), 0, .5), (.01, L - .6, .05), M.frame, parent, 0)
        box(s, 'ear', (sx * (W / 2 + .1), L / 2 + .25, 2.6), (.06, .14, .35), M.frame, parent, .02)
        box(s, 'ear_arm', (sx * (W / 2 + .05), L / 2 + .12, 3.0), (.04, .3, .03), M.frame, parent, 0)
    for sx in (-1, 1):
        box(s, 'brake', (sx * (W / 2 - .18), -L / 2 - .02, 1.1), (.2, .04, .45), M.brake, parent, .03)
        box(s, 'head', (sx * (W / 2 - .3), L / 2 + .005, .9), (.35, .04, .15), M.head, parent, .02)
    return L, W

def bike(s, M, c, parent, rider):
    L = 1.9
    box(s, 'frame', (0, 0, .6), (.3, 1.2, .35), c, parent, .08)
    box(s, 'seat', (0, -.3, .85), (.28, .7, .1), M.plastic, parent, .04)
    for yy in (-.65, .65): wheel(s, M, parent, 0, yy, .3, .1)
    box(s, 'brake', (0, -.95, .8), (.12, .04, .08), M.brake, parent, .01)
    box(s, 'head', (0, .9, .95), (.14, .04, .1), M.head, parent, .01)
    if rider:
        sil = M.rubber
        box(s, 'rider', (0, -.15, 1.25), (.42, .32, .8), sil, parent, .12)
        h = cyl(s, 'helm', .15, .25, sil, 16, parent, (0, -.1, 1.82))
    return L, .4

# ---------------------------------------------------------------------------------------------------------- the world
def salted_fish_mesh(s, M):
    """One dried fish: a flattened, tapering body with a forked tail; silver-brown with a salt bloom."""
    m, n, l, p = nodes_mat('ikan_asin'); setp(p, Metallic=.35, Roughness=.35, Specular_IOR_Level=.7, Subsurface_Weight=.1)
    tc = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nz.inputs['Detail'].default_value = 6; l.new(tc.outputs['Object'], nz.inputs['Vector'])
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 260; l.new(tc.outputs['Object'], vo.inputs['Vector'])
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
    back = n.new('ShaderNodeMapRange'); back.inputs[1].default_value = -.004; back.inputs[2].default_value = .008; l.new(sep.outputs[2], back.inputs[0])
    cr = n.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = (.62, .60, .55, 1); e[1].color = (.30, .24, .16, 1); l.new(back.outputs[0], cr.inputs[0])
    salt = n.new('ShaderNodeMapRange'); salt.inputs[1].default_value = .55; salt.inputs[2].default_value = .72; l.new(nz.outputs[0], salt.inputs[0])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (.85, .84, .80, 1); l.new(salt.outputs[0], mx.inputs[0]); l.new(cr.outputs[0], mx.inputs[6])
    at = n.new('ShaderNodeAttribute'); at.attribute_name = 'fv'; tone = n.new('ShaderNodeValToRGB'); te = tone.color_ramp.elements
    te[0].color = (.52, .45, .36, 1); te[1].color = (1, 1, 1, 1); te.new(.5).color = (.82, .80, .76, 1); l.new(at.outputs['Fac'], tone.inputs[0])
    tm = n.new('ShaderNodeMix'); tm.data_type = 'RGBA'; tm.blend_type = 'MULTIPLY'; tm.inputs[0].default_value = 1
    l.new(mx.outputs[2], tm.inputs[6]); l.new(tone.outputs[0], tm.inputs[7]); l.new(tm.outputs[2], p.inputs['Base Color'])
    rg = n.new('ShaderNodeMapRange'); rg.inputs[3].default_value = .3; rg.inputs[4].default_value = .8; l.new(salt.outputs[0], rg.inputs[0]); l.new(rg.outputs[0], p.inputs['Roughness'])
    bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .25; bm.inputs['Distance'].default_value = .0005; l.new(vo.outputs[0], bm.inputs['Height']); l.new(bm.outputs[0], p.inputs['Normal'])
    V = []; F = []; nu, nv = 18, 10; Lf = .22
    for i in range(nu + 1):
        u = i / nu; x = (u - .5) * Lf
        hw = .032 * math.sin(math.pi * min(1, u * 1.15 + .04)) ** .7 * (1 if u < .8 else 1) + (.018 * (u - .82) / .18 if u > .82 else 0)
        th = .006 * math.sin(math.pi * min(1, u * 1.2)) ** .8 + .0008
        for j in range(nv + 1):
            a = j / nv * TAU; y = hw * math.cos(a); z = th * math.sin(a) + .002 * (1 - (2 * u - 1) ** 2)
            if u > .82: y *= 1 + .6 * abs(math.cos(a * 1)) * (u - .82) / .18
            V.append((x, y, z))
    for i in range(nu):
        for j in range(nv): a = i * (nv + 1) + j; F.append((a, a + 1, a + nv + 2, a + nv + 1))
    o = mesh_obj(s, 'fish_proto', V, F, m, True, col=hidden(s)); return o

def build(spp, w=RW, h=RH):
    s = reset(w, h, spp)
    b1, b2, skymix = sky(s)
    # a sun lamp on the HDRI's own sun, so the midday shadows are hard and there is one shadow, not two
    sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = math.radians(.55); so = bpy.data.objects.new('sun', sun); link(s, so)
    def place_sun(el, energy, color):
        d = Vector((math.cos(sky.want) * math.cos(el), math.sin(sky.want) * math.cos(el), math.sin(el)))
        so.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sun.energy = energy; sun.color = color
    M = vehicle_mats()
    # ---- ground: road along +y, our side on the left (x<0), the sea beyond the left shoulder
    def road_extra(m, n, l, p, tc):
        # tyre-polished, oil-darkened strips down the middle of each lane
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
        md = n.new('ShaderNodeMath'); md.operation = 'PINGPONG'; md.inputs[1].default_value = 1.775; l.new(sep.outputs[0], md.inputs[0])
        band = n.new('ShaderNodeMapRange'); band.inputs[1].default_value = .35; band.inputs[2].default_value = .9; l.new(md.outputs[0], band.inputs[0])
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .6; nz.inputs['Detail'].default_value = 6; l.new(tc.outputs['Object'], nz.inputs['Vector'])
        mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; l.new(band.outputs[0], mul.inputs[0]); l.new(nz.outputs[0], mul.inputs[1])
        base = p.inputs['Base Color'].links[0].from_socket
        dk = n.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'; dk.inputs[7].default_value = (.55, .55, .56, 1)
        l.new(mul.outputs[0], dk.inputs[0]); l.new(base, dk.inputs[6]); l.new(dk.outputs[2], p.inputs['Base Color'])
    asph = tex_mat('asphalt', 'asphalt_02', 2.5, tint=(.42, .42, .44), extra=road_extra)
    plane(s, 'road', -7.5, 7.5, -40, 1500, 0, asph)
    dirt = tex_mat('shoulder', 'gravelly_sand', 1.6, tint=(.86, .80, .70))
    plane(s, 'shoulderR', 7.5, 11, -40, 1500, -.02, dirt)
    sand = tex_mat('beach', 'coast_sand_01', 3.0)
    plane(s, 'beach', -21, -11, -40, 1500, -.05, sand)
    field = tex_mat('field', 'sparse_grass', 2.0)
    plane(s, 'field', 11, 800, -40, 1500, -.04, field)
    # the sea: Fresnel water with two scales of ripple, glittering under the sun
    m, n, l, p = nodes_mat('sea'); setp(p, Base_Color=(.004, .04, .06, 1), Roughness=.04, IOR=1.33, Transmission_Weight=0)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 1.5, 1); l.new(tc.outputs['Object'], mp.inputs[0])
    w1 = n.new('ShaderNodeTexNoise'); w1.inputs['Scale'].default_value = .8; w1.inputs['Detail'].default_value = 12; w1.inputs['Roughness'].default_value = .62; l.new(mp.outputs[0], w1.inputs['Vector'])
    w1.inputs['Scale'].default_value = 3.5; bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .6; l.new(w1.outputs[0], bm.inputs['Height']); l.new(bm.outputs[0], p.inputs['Normal'])
    plane(s, 'sea', -8000, -21, -8000, 8000, -.25, m)
    # lane paint: worn white dashes and edge lines, the yellow double centre line
    def paint_mat(name, c):
        m, n, l, p = nodes_mat(name); setp(p, Base_Color=(*c, 1), Roughness=.6)
        tc = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 14; nz.inputs['Detail'].default_value = 10; l.new(tc.outputs['Object'], nz.inputs['Vector'])
        mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .26; mr.inputs[2].default_value = .34; l.new(nz.outputs[0], mr.inputs[0])
        mix = n.new('ShaderNodeMixShader'); tr = n.new('ShaderNodeBsdfTransparent'); l.new(mr.outputs[0], mix.inputs[0]); l.new(tr.outputs[0], mix.inputs[1])
        l.new(p.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], n['Material Output'].inputs[0]); return m
    white = paint_mat('white_paint', (.78, .77, .72)); yel = paint_mat('yellow_paint', (.82, .58, .06))
    for x in (-.12, .12): plane(s, 'centre', x - .06, x + .06, -40, 1500, .004, yel)
    V = []; F = []
    for x in (-3.55, 3.55):
        for y in range(-40, 1500, 9): k = len(V); V += [(x - .07, y, .004), (x + .07, y, .004), (x + .07, y + 4, .004), (x - .07, y + 4, .004)]; F.append((k, k + 1, k + 2, k + 3))
    for x in (-7.3, 7.3): k = len(V); V += [(x - .08, -40, .004), (x + .08, -40, .004), (x + .08, 1500, .004), (x - .08, 1500, .004)]; F.append((k, k + 1, k + 2, k + 3))
    mesh_obj(s, 'dashes', V, F, white)
    # ---- dust and heat in the air: a thin volume over the land, so the far queue fades into the glare
    hz, hn, hl, hp = nodes_mat('haze'); hn.remove(hp); vol = hn.new('ShaderNodeVolumePrincipled')
    vol.inputs['Color'].default_value = (.92, .86, .76, 1); vol.inputs['Density'].default_value = .0017; vol.inputs['Anisotropy'].default_value = .55
    hl.new(vol.outputs[0], hn['Material Output'].inputs['Volume'])
    box(s, 'haze', (0, 600, 7), (1600, 1400, 14), hz, None, 0)
    # ---- the left verge (where the camera crouches): scanned grass and wild flowers, thinning on the dusty edge
    grass = [load_asset(s, 'grass_medium_01'), load_asset(s, 'grass_medium_02'), load_asset(s, 'grass_bermuda_01', pick=lambda nm: 'small' in nm or 'large' in nm or 'medium' in nm)]
    flowers = [load_asset(s, a) for a in ('flower_ursinia', 'flower_empodium', 'dandelion_01', 'celandine_01', 'periwinkle_plant')]
    weeds = [load_asset(s, a) for a in ('weed_plant_02', 'nettle_plant', 'shrub_sorrel_01')]
    gaz = load_asset(s, 'flower_gazania')
    verge = plane(s, 'verge', -11, -7.55, -40, 160, -.01, dirt, 2, 60)
    scatter(s, verge, grass, 110, 11, (.8, 1.9), name='grass')
    near = plane(s, 'verge_near', -10.8, -7.7, 18, 112, -.008, dirt, 2, 40)
    scatter(s, near, flowers, 14, 21, (.8, 1.5), name='flowers')
    scatter(s, near, weeds, 6, 31, (.8, 1.6), name='weeds')
    scatter(s, near, [gaz], .35, 41, (.12, .22), name='gazania')
    far_v = plane(s, 'verge_far', -11, -7.55, 160, 1200, -.01, dirt, 1, 20)
    scatter(s, far_v, grass, 30, 51, (1, 2.2), name='grass_far')
    fieldgrass = plane(s, 'field_near', 11, 40, -40, 400, -.03, field, 4, 20)
    scatter(s, fieldgrass, grass, 20, 61, (1.2, 2.6), name='grass_field')
    tyre = load_asset(s, 'old_tyre'); crate = load_asset(s, 'plastic_crate_01')
    # ---- trees beyond the field on the right, and a thin line along the beach
    trees = [load_asset(s, 'island_tree_01', pick=lambda nm: nm == 'island_tree_01_LOD1'),
             load_asset(s, 'island_tree_02', pick=lambda nm: nm == 'island_tree_02_LOD1'),
             load_asset(s, 'island_tree_03', pick=lambda nm: nm == 'island_tree_03_LOD1')]
    for k in range(120):
        c = trees[k % 3]; e = bpy.data.objects.new('tree', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; link(s, e)
        e.location = (R.uniform(24, 300), R.uniform(-20, 1300), 0); sc = R.uniform(1.3, 2.6); e.scale = (sc, sc, sc * R.uniform(.9, 1.2)); e.rotation_euler = (0, 0, R.uniform(0, TAU))
    for k in range(30):
        c = trees[k % 3]; e = bpy.data.objects.new('tree_b', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; link(s, e)
        e.location = (R.uniform(-20, -18), R.uniform(150, 1300), 0); sc = R.uniform(1.0, 1.8); e.scale = (sc, sc, sc)
    # ---- electricity poles and sagging wires along the right shoulder
    with bpy.data.libraries.load(f'{PH}/models/modular_electricity_poles/modular_electricity_poles.blend', link=False) as (src, dst): dst.collections = [c for c in src.collections if c == 'preset_01']
    pc = dst.collections[0]; hidden(s).children.link(pc)
    for y in range(-20, 900, 40):
        e = bpy.data.objects.new('pole', None); e.instance_type = 'COLLECTION'; e.instance_collection = pc; link(s, e); e.location = (9.6, y, 0); e.rotation_euler = (0, 0, math.pi / 2)
    wire = plain('wire', Base_Color=(.01, .01, .01, 1), Roughness=.5)
    for x in (9.0, 9.6, 10.2):
        cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .008
        for k in range(23):
            y0 = -20 + k * 40; sp = cu.splines.new('POLY'); sp.points.add(10)
            for u in range(11): sp.points[u].co = (x, y0 + 4 * u, 8.55 - .55 * math.sin(math.pi * u / 10), 1)
        o = bpy.data.objects.new('wires', cu); link(s, o); cu.materials.append(wire)
    # ---- salted fish on bamboo racks (para-para) between the shoulder and the beach, a few crates and a tyre
    bamboo = tex_mat('bamboo', 'bamboo_veneer', .5, tint=(.31, .28, .22), rough_mul=1.5)
    def weave_extra(m, n, l, p, tc):
        wv = n.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.inputs['Scale'].default_value = 60; wv.inputs['Distortion'].default_value = .5; l.new(tc.outputs['Object'], wv.inputs['Vector'])
        wv2 = n.new('ShaderNodeTexWave'); wv2.wave_type = 'BANDS'; wv2.bands_direction = 'Y'; wv2.inputs['Scale'].default_value = 60; l.new(tc.outputs['Object'], wv2.inputs['Vector'])
        mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; l.new(wv.outputs[1], mx.inputs[0]); l.new(wv2.outputs[1], mx.inputs[1])
        bmp = n.new('ShaderNodeBump'); bmp.inputs['Strength'].default_value = .6; l.new(mx.outputs[0], bmp.inputs['Height']); l.new(bmp.outputs[0], p.inputs['Normal'])
    weave = tex_mat('weave', 'bamboo_veneer', .3, tint=(.52, .44, .32), rough_mul=1.4, extra=weave_extra)
    proto = salted_fish_mesh(s, M)
    FV = []; FF = []; FVAR = []; pv = np.array([v.co[:] for v in proto.data.vertices]); pf = [tuple(p_.vertices) for p_ in proto.data.polygons]
    for r in range(9):
        cx = -12.0 - (r % 3) * 2.3; cy = 16 + r // 3 * 7.5 + R.uniform(-1, 1); Lr = 6.0; Wr = 1.7; H = 1.0
        for dx in (-Wr / 2, Wr / 2):
            for dy in (-Lr / 2, 0, Lr / 2): cyl(s, 'leg', .035, H + .06, bamboo, 10, None, (cx + dx, cy + dy, H / 2), (R.normal(0, .04), R.normal(0, .04), 0))
        for dx in (-Wr / 2, Wr / 2): cyl(s, 'rail', .03, Lr + .1, bamboo, 10, None, (cx + dx, cy, H), (math.pi / 2, 0, 0))
        box(s, 'rack', (cx, cy, H + .01), (Wr, Lr, .02), weave, None, .005)
        rows = int(Lr / .068); cols = int(Wr / .235)
        for i in range(rows):
            for j in range(cols):
                if R.random() < .07: continue
                a = R.normal(0, .14) + (0 if (i // 2 + j) % 2 else math.pi)
                px = cx - Wr / 2 + .15 + j * (Wr - .3) / max(1, cols - 1) + R.normal(0, .02); py = cy - Lr / 2 + .06 + i * .068 + R.normal(0, .01)
                sc = R.uniform(.9, 1.3); ca, sa = math.cos(a), math.sin(a); v = pv * sc
                v = np.stack([v[:, 0] * ca - v[:, 1] * sa, v[:, 0] * sa + v[:, 1] * ca, v[:, 2]], 1) + [px, py, H + .022 + R.uniform(0, .004)]
                k = len(FV); FV += v.tolist(); FF += [[k + q for q in f] for f in pf]; FVAR.extend([R.random()] * len(pf))
        if r % 3 == 0:
            for q in range(3):
                e = bpy.data.objects.new('crate', None); e.instance_type = 'COLLECTION'; e.instance_collection = crate; link(s, e)
                e.location = (cx + R.uniform(-1.2, 1.2), cy + Lr / 2 + .6 + q * .45, .0); e.rotation_euler = (0, 0, R.uniform(-.3, .3))
    fish = mesh_obj(s, 'fish', FV, FF, proto.data.materials[0], True)
    fish.data.attributes.new('fv', 'FLOAT', 'FACE').data.foreach_set('value', FVAR)
    e = bpy.data.objects.new('tyre', None); e.instance_type = 'COLLECTION'; e.instance_collection = tyre; link(s, e); e.location = (-9.4, 44, .26); e.rotation_euler = (math.radians(80), 0, .4)
    # ---- the jam: two queues on our side, a thinner line coming the other way
    traffic = []
    def vehicle(kind, x, y, toward=1):
        o = bpy.data.objects.new(kind, None); link(s, o); o.location = (x, y, 0); o.rotation_euler = (0, 0, 0 if toward > 0 else math.pi)
        c = M.paint[int(R.integers(len(M.paint)))]
        L, W = (truck if kind == 'truck' else bus if kind == 'bus' else car if kind == 'car' else (lambda s_, M_, c_, p_: bike(s_, M_, c_, p_, y > 40)))(s, M, c, o)
        o['L'] = L; o['W'] = W; return o, L
    for x, start, gap in ((-1.75, 2.5, 1.6), (-5.3, 1, 1.4)):
        y = start
        while y < 700:
            kind = R.choice(['truck', 'bus', 'car', 'car', 'bike'], p=[.30, .14, .26, .18, .12])
            o, L = vehicle(kind, x + R.uniform(-.2, .2), y + 3.5, 1); traffic.append(o); y += L + gap + R.uniform(0, 2.5) + (y > 200) * R.uniform(0, 6)
    y = 10
    while y < 700:
        kind = R.choice(['truck', 'bus', 'car', 'bike'], p=[.3, .15, .35, .2]); o, L = vehicle(kind, R.choice([1.75, 5.3]), y, -1); traffic.append(o); y += L + R.uniform(14, 40)
    for k in range(40):
        o, L = vehicle('bike', -3.5 + R.uniform(-.3, .3), R.uniform(70, 500), 1); traffic.append(o)
    base = [o.location.y for o in traffic]
    clipf = 'clip_pantura_real.json'                                      # the camera slips through gaps, never through a car
    if os.path.exists(clipf):
        for k in json.load(open(clipf)):
            for ch in [traffic[k], *traffic[k].children_recursive]: ch.hide_render = True
    # ---- camera: the same path as the first film
    cd = bpy.data.cameras.new('cam'); cm = bpy.data.objects.new('cam', cd); link(s, cm); s.camera = cm
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.lens = 30 if WIDE else 22; cd.dof.use_dof = True; cd.clip_end = 20000

    def at(p):
        t = p * 30; dk = sst(.44, .76, p)
        skymix.inputs[0].default_value = dk
        b1.inputs[1].default_value = 1.0 * (1 - .3 * dk); b2.inputs[1].default_value = .45
        el = sky.el[0] * (1 - dk) + sky.el[1] * dk
        place_sun(el, 5.0 * (1 - dk) + 1.1 * dk, (1, .96 - .28 * dk, .90 - .50 * dk))
        M.brake_p.inputs['Emission Strength'].default_value = 2 + 28 * dk
        M.head_p.inputs['Emission Strength'].default_value = 20 * sst(.55, .8, p)
        for k, o in enumerate(traffic):
            d = 1 if o.rotation_euler.z == 0 else -1; o.location.y = base[k] + d * (1.8 * p * (1 + .6 * math.sin(k)) + .25 * math.sin(t * .4 + k))
        a = sst(.13, .30, p); v = sst(.33, .42, p) * (1 - sst(.56, .64, p)); up = sst(.56, .70, p)
        y = -6 + 38 * sst(0, .40, p) ** .9 + 10 * sst(.40, 1, p)
        x = -3.5 - 5.4 * a; z = 1.0 + .75 * a * (1 - sst(.30, .40, p)) - .55 * v + .7 * up
        yaw = math.radians(52 * a * (1 - sst(.30, .40, p)) + 14 * v - 10 * up)
        pitch = -.03 - .16 * a * (1 - sst(.30, .40, p)) - .10 * v + .02 * up
        cm.location = (x, y, z)
        dirv = Vector((-math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch))); cm.rotation_euler = dirv.to_track_quat('-Z', 'Y').to_euler()
        cd.dof.focus_distance = 12 * (1 - v) + 1.1 * v + 30 * up; cd.dof.aperture_fstop = 8 * (1 - v) + 2.2 * v
    at.traffic = traffic
    return s, at

def out(s, p):
    s.render.filepath = p; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', os.path.basename(p), round(time.time() - t, 1), flush=True)

if __name__ == '__main__':
    mode = ARGV[0]
    if mode == 'still':
        pct = int(os.environ.get('PCT', 100)); s, at = build(int(ARGV[1]), RW * pct // 100, RH * pct // 100)
        os.makedirs('stills', exist_ok=True)
        for p in map(float, ARGV[2:]):
            at(p); s.frame_set(1); out(s, os.path.abspath(f'stills/p_{p}{SUF}.png'))
    elif mode == 'horizon':
        from bpy_extras.object_utils import world_to_camera_view
        s, at = build(4); H = []
        for i in range(B):
            at(i / (B - 1)); bpy.context.view_layer.update(); cmo = s.camera; c = Vector(cmo.location)
            d = cmo.matrix_world.to_quaternion() @ Vector((0, 0, -1)); far = c + Vector((d.x, d.y, 0)).normalized() * 3000; far.z = 0
            H.append(1 - world_to_camera_view(s, cmo, far).y)
        json.dump(H, open(f'hz_pantura{SUF}.json', 'w'))
    elif mode == 'clip':
        s, at = build(4); hit = set()
        for i in range(B):
            at(i / (B - 1)); c = s.camera.location
            for k, o in enumerate(at.traffic):
                if abs(c.x - o.location.x) < o['W'] / 2 + .35 and abs(c.y - o.location.y) < o['L'] / 2 + .8 and c.z < 3.6: hit.add(k)
        json.dump(sorted(hit), open('clip_pantura_real.json', 'w')); print('CLIP', sorted(hit))
    else:
        s, at = build(int(ARGV[1])); D = 'f_pantura' + SUF; os.makedirs(D, exist_ok=True)
        for i in [*range(0, B, 4), *range(2, B, 4), *range(1, B, 2)]:
            f = f'{D}/{i:04d}.png'
            if os.path.exists(f): continue
            at(i / (B - 1)); out(s, os.path.abspath(f))
