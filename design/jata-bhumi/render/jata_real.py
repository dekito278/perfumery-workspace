# Jata Bhumi, realistic re-render (Dekito, 2 Jan 2027: "gas terus … seluruh halaman detail produk satu-satu"). The same
# agreed journey and camera as jata.py, so the words land on the same pictures: from the bow of a painted wooden boat
# rocking at sea during Nadran, a raft of offerings just let go drifting away, decorated boats with strings of pennants far
# off, a sun shower on a sky that stays bright (the rain, rings, lens drops and rainbow stay in jatapost_real.py), nobody
# drawn. Now a real sea (ocean spectrum with foam), scanned painted planks, real fruit and flowers, an HDRI sky.
#   PH=<assets> Blender -b --factory-startup --python jata_real.py -- still 48 0 0.3 0.6 0.9      (WIDE=1 for laptops)
#   PH=<assets> Blender -b --factory-startup --python jata_real.py -- run 80
# Assets (design/realkit/fetch.py): hdri:kloofendal_48d_partly_cloudy_puresky hdri:kloofendal_overcast_puresky
#   tex:wood_peeling_paint_weathered tex:weathered_brown_planks tex:blue_painted_planks tex:bamboo_veneer model:bananas
#   model:lemon model:food_lime_01 model:food_pomegranate_01 model:flower_gazania model:flower_ursinia model:metal_jerrycan
#   model:wooden_bucket_01
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'realkit'))
from realkit import *

R = np.random.default_rng(3)

def hull(length, width, height, n=28):
    """A pointed wooden hull, open at the top, the bow at +y (the old film's shape, more sections)."""
    V = []; F = []
    for j in range(n):
        v = j / (n - 1); y = length * (v - .5)
        w = width * math.sqrt(max(0, 1 - max(0, v - .35) / .65)) * (.75 + .25 * math.sin(math.pi * min(1, v / .35)))
        w = max(w, .01); z0 = height * (.15 + .6 * max(0, v - .6) ** 1.5)
        for x, z in ((-w, height + z0 * .6), (-w * .97, height * .8), (-w * .8, height * .45), (-w * .4, height * .1), (0, 0),
                     (w * .4, height * .1), (w * .8, height * .45), (w * .97, height * .8), (w, height + z0 * .6)):
            V.append((x, y, z + .25 * height * max(0, v - .7) / .3))
    for j in range(n - 1):
        for k in range(8): a = j * 9 + k; F.append((a, a + 1, a + 10, a + 9))
    return V, F

def band_paint(name, bands, scale=.6):
    """Weathered painted planks, painted in horizontal bands the way Indramayu boats are (z in the hull's own space)."""
    def extra(m, n, l, p, tc):
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
        rp = n.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation = 'CONSTANT'; el = rp.color_ramp.elements
        el[0].position = 0; el[0].color = (*bands[0][1], 1); el[1].position = bands[1][0]; el[1].color = (*bands[1][1], 1)
        for z, c in bands[2:]: e = el.new(z); e.color = (*c, 1)
        mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 1.6; l.new(sep.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], rp.inputs[0])
        base = p.inputs['Base Color'].links[0].from_socket
        lum = n.new('ShaderNodeRGBToBW'); l.new(base, lum.inputs[0]); lr = n.new('ShaderNodeMapRange'); lr.inputs[3].default_value = .55; lr.inputs[4].default_value = 1.25; l.new(lum.outputs[0], lr.inputs[0])
        mx = n.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; l.new(rp.outputs[0], mx.inputs[0]); l.new(lr.outputs[0], mx.inputs['Scale'])
        # the paint is worn where it is touched most: brighter wood showing through, taken from the scan's own light/dark
        g = n.new('ShaderNodeRGBToBW'); l.new(base, g.inputs[0]); wr = n.new('ShaderNodeMapRange'); wr.inputs[1].default_value = .72; wr.inputs[2].default_value = .95
        l.new(g.outputs[0], wr.inputs[0]); wood = n.new('ShaderNodeMix'); wood.data_type = 'RGBA'; wood.inputs[7].default_value = (.32, .22, .13, 1)
        l.new(wr.outputs[0], wood.inputs[0]); l.new(mx.outputs[0], wood.inputs[6])
        gn = n.new('ShaderNodeTexNoise'); gn.inputs['Scale'].default_value = 7; gn.inputs['Detail'].default_value = 10; gn.inputs['Roughness'].default_value = .7; l.new(tc.outputs['Object'], gn.inputs['Vector'])
        gr = n.new('ShaderNodeMapRange'); gr.inputs[1].default_value = .45; gr.inputs[2].default_value = .75; gr.inputs[3].default_value = 1; gr.inputs[4].default_value = .55; l.new(gn.outputs[0], gr.inputs[0])
        dirt = n.new('ShaderNodeMix'); dirt.data_type = 'RGBA'; dirt.blend_type = 'MULTIPLY'; dirt.inputs[7].default_value = (.55, .5, .42, 1)
        inv = n.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; l.new(gr.outputs[0], inv.inputs[1]); l.new(inv.outputs[0], dirt.inputs[0])
        l.new(wood.outputs[2], dirt.inputs[6]); l.new(dirt.outputs[2], p.inputs['Base Color'])
        setp(p, Coat_Weight=.12, Coat_Roughness=.5)
    return tex_mat(name, 'wood_peeling_paint_weathered', scale, tint=None, rough_mul=.9, extra=extra)

def water_mat():
    m, n, l, p = nodes_mat('sea')
    setp(p, Base_Color=(.004, .028, .034, 1), Roughness=.06, IOR=1.333, Specular_IOR_Level=.55)
    at = n.new('ShaderNodeAttribute'); at.attribute_name = 'foam'; at.attribute_type = 'GEOMETRY'
    fr = n.new('ShaderNodeMapRange'); fr.inputs[1].default_value = .6; fr.inputs[2].default_value = 1.0; l.new(at.outputs['Fac'], fr.inputs[0])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9; nz.inputs['Detail'].default_value = 12
    tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], nz.inputs['Vector'])
    fm = n.new('ShaderNodeMath'); fm.operation = 'MULTIPLY'; l.new(fr.outputs[0], fm.inputs[0]); l.new(nz.outputs[0], fm.inputs[1])
    fc = n.new('ShaderNodeMath'); fc.operation = 'MULTIPLY'; fc.inputs[1].default_value = 1.8; fc.use_clamp = True; l.new(fm.outputs[0], fc.inputs[0])
    col = n.new('ShaderNodeMix'); col.data_type = 'RGBA'; col.inputs[6].default_value = (.004, .028, .034, 1); col.inputs[7].default_value = (.75, .80, .80, 1)
    l.new(fc.outputs[0], col.inputs[0]); l.new(col.outputs[2], p.inputs['Base Color'])
    rg = n.new('ShaderNodeMapRange'); rg.inputs[3].default_value = .06; rg.inputs[4].default_value = .5; l.new(fc.outputs[0], rg.inputs[0]); l.new(rg.outputs[0], p.inputs['Roughness'])
    # wind ripples finer than the ocean mesh can carry
    rip = n.new('ShaderNodeTexNoise'); rip.inputs['Scale'].default_value = 1.1; rip.inputs['Detail'].default_value = 10; rip.inputs['Roughness'].default_value = .65
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.2, 1); l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], rip.inputs['Vector'])
    bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = .45; bm.inputs['Distance'].default_value = .08; l.new(rip.outputs[0], bm.inputs['Height']); l.new(bm.outputs[0], p.inputs['Normal'])
    return m

def fabric(name, c):
    return plain(name, Base_Color=(*c, 1), Roughness=.7, Sheen_Weight=.6, Sheen_Tint=(1, 1, 1, 1), Subsurface_Weight=.15, Subsurface_Radius=(.2, .05, .05))

def build(spp, w=RW, h=RH):
    s = reset(w, h, spp, volume=True)
    sky = Sky(s, ['kloofendal_48d_partly_cloudy_puresky', 'kloofendal_overcast_puresky'], want=math.atan2(.74, -.27))
    # ---- the sea: an ocean spectrum with foam on the crests, then a flat sea on to the horizon
    me = bpy.data.meshes.new('sea'); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); sea = bpy.data.objects.new('sea', me); link(s, sea)
    oc = sea.modifiers.new('o', 'OCEAN'); oc.geometry_mode = 'GENERATE'; oc.resolution = 16 if WIDE else 14; oc.size = 1; oc.spatial_size = 60; oc.repeat_x = 5; oc.repeat_y = 5
    oc.wave_scale = .8; oc.wind_velocity = 10; oc.choppiness = 1.15; oc.wave_alignment = .3; oc.wave_direction = math.radians(80); oc.random_seed = 4
    oc.use_foam = True; oc.foam_layer_name = 'foam'; oc.foam_coverage = .08
    sea.location = (-150, -30, 0); water = water_mat(); me.materials.append(water)
    plane(s, 'farsea', -60000, 60000, 250, 60000, -.05, water)
    # ---- the boat we stand on, painted in bands, a worn plank deck
    rig = bpy.data.objects.new('rig', None); link(s, rig)
    red, white, green, yellow, blue, dark = (.55, .05, .04), (.85, .84, .78), (.03, .32, .14), (.88, .62, .06), (.03, .12, .45), (.10, .03, .02)
    paint = band_paint('hullpaint', [(0, dark), (.28, white), (.40, green), (.50, yellow), (.58, blue), (.66, white), (.72, red)])
    v, f = hull(6.5, 1.15, 1.0); ho = mesh_obj(s, 'hull', v, f, paint, True); ho.parent = rig; ho.location = (0, -1.2, -.05)
    so_ = ho.modifiers.new('t', 'SOLIDIFY'); so_.thickness = .05; so_.offset = 1; sd = ho.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = 1
    deckm = tex_mat('deck', 'weathered_brown_planks', .9, tint=(.8, .72, .62), rough_mul=1.1)
    dv, df = hull(6.2, 1.05, .0); d = mesh_obj(s, 'deck', [(x * .95, y, .78 + z) for x, y, z in dv], df, deckm, True); d.parent = rig; d.location = (0, -1.2, -.05)
    # the gunwale: a thick painted rail along each top edge
    railm = band_paint('rail', [(0, (.36, .035, .03)), (.5, (.36, .035, .03))], .4)
    for side in (0, 8):
        pts = [tuple(Vector(v[j * 9 + side]) + Vector((0, -1.2, -.05 + .03))) for j in range(0, 28, 2)]
        t = tube(s, 'gunwale', pts, .045, railm, 8); t.parent = rig
    pole = tex_mat('pole', 'weathered_brown_planks', .3, tint=(.45, .35, .25))
    pl = cyl(s, 'prow', .03, 2.6, pole, 10, rig, (0, 1.95 + .3, .95 + 1.2), (.25, 0, 0), r2=.02)
    FL = []
    for k, (c, zz) in enumerate((((.75, .03, .03), 1.2), ((.9, .9, .86), 1.05))):
        nq = 14; V = [(u / (nq - 1) * .45, 0, z2) for u in range(nq) for z2 in (0, .15)]; F_ = [(2 * u, 2 * u + 2, 2 * u + 3, 2 * u + 1) for u in range(nq - 1)]
        fo = mesh_obj(s, 'flag', V, F_, fabric(f'flag{k}', c), True); fo.parent = pl; fo.location = (0, 0, zz); fo.rotation_euler = (-.25, 0, 0); FL.append((fo, np.array(V), k))
    # what lies on the deck near the bow: a jerrycan, a wooden bucket, a coil of rope
    instance(s, load_asset(s, 'metal_jerrycan'), (.42, .55, .80), (0, 0, .5), 1.0, rig)
    instance(s, load_asset(s, 'wooden_bucket_01'), (-.38, 1.15, .80), (0, 0, 1.2), 1.0, rig)
    # ---- the offerings: a bamboo raft, a cone of banana leaf, fruit and flowers
    raft = bpy.data.objects.new('raft', None); link(s, raft); raft.scale = (1.6, 1.6, 1.6)
    bam = tex_mat('bamboo', 'bamboo_veneer', .2, tint=(.78, .62, .36), rough_mul=.9)
    for i in range(7): cyl(s, 'b', .035, .9, bam, 12, raft, (-.27 + i * .09, 0, .04), (math.pi / 2, 0, 0))
    for yy in (-.36, .36): cyl(s, 'tie', .02, .64, bam, 8, raft, (0, yy, .085), (0, math.pi / 2, 0))
    leaf, ln, ll, lp = nodes_mat('leaf'); setp(lp, Base_Color=(.035, .11, .025, 1), Roughness=.42, Subsurface_Weight=.2, Subsurface_Radius=(.05, .3, .04), Coat_Weight=.5, Coat_Roughness=.2)
    vw = ln.new('ShaderNodeTexWave'); vw.wave_type = 'BANDS'; vw.bands_direction = 'Z'; vw.inputs['Scale'].default_value = 90; vw.inputs['Distortion'].default_value = 2.5
    tcl = ln.new('ShaderNodeTexCoord'); ll.new(tcl.outputs['Object'], vw.inputs['Vector']); vb = ln.new('ShaderNodeBump'); vb.inputs['Strength'].default_value = .5; ll.new(vw.outputs[1], vb.inputs['Height']); ll.new(vb.outputs[0], lp.inputs['Normal'])
    # the cone is wrapped from leaf panels, each fold a little proud of the last
    v, f = lathe([(.23, 0), (.2, .08), (.15, .19), (.09, .32), (.04, .43), (.001, .5)], 48)
    v = [(x * (1 + .05 * (k % 48 % 6 == 0) - .02 * math.sin(k % 48 / 48 * TAU * 8)), y * (1 + .05 * (k % 48 % 6 == 0) - .02 * math.sin(k % 48 / 48 * TAU * 8)), z) for k, (x, y, z) in enumerate(v)]
    cone = mesh_obj(s, 'cone', v, f, leaf, True); cone.parent = raft; cone.location = (0, 0, .08)
    fruit = [load_asset(s, a) for a in ('bananas', 'lemon', 'food_lime_01', 'food_pomegranate_01')]
    flowers = [load_asset(s, a) for a in ('flower_gazania', 'flower_ursinia')]
    for i in range(16):
        a = i / 16 * TAU + R.uniform(-.1, .1); rr = .27 + R.uniform(-.03, .03)
        instance(s, fruit[i % 4] if i % 2 else flowers[(i // 2) % 2], (rr * math.cos(a), rr * math.sin(a) * 1.35, .085), (R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(0, TAU)),
                 (.55 if i % 2 == 0 else (.45 if i % 4 == 1 else .8)) * R.uniform(.9, 1.1), raft)
    for i in range(26):
        zc = R.uniform(.03, .4); rc = .23 * (1 - zc / .5) + .005; a = R.uniform(0, TAU)
        instance(s, flowers[i % 2], (rc * math.cos(a), rc * math.sin(a), .08 + zc), (math.cos(a + math.pi / 2) * .9, math.sin(a + math.pi / 2) * .9, R.uniform(0, TAU)), .28 * R.uniform(.8, 1.2), raft)
    for i in range(6): instance(s, flowers[i % 2], (R.uniform(-.06, .06), R.uniform(-.06, .06), .42 + .02 * i), (R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, TAU)), .35, raft)
    # ---- decorated boats far off, each with a cabin, a mast and a string of pennants
    far = []
    cols = [(.6, .05, .05), (.05, .25, .5), (.05, .35, .12), (.8, .55, .05), (.6, .05, .3), (.05, .4, .45)]
    cabin = tex_mat('cabin', 'blue_painted_planks', .5, rough_mul=1.0)
    for i, (x, y, r) in enumerate(((-14, 42, .4), (12, 58, -.6), (-4, 95, 1.2), (28, 110, .2), (-34, 130, -.3), (8, 170, .8), (-22, 70, 2.6), (38, 80, -1.0))):
        bo = bpy.data.objects.new('boat', None); link(s, bo); bo.location = (x * (1.3 if WIDE else 1), y, 0); bo.rotation_euler = (0, 0, r)
        c1, c2, c3 = cols[i % 6], cols[(i + 2) % 6], cols[(i + 4) % 6]
        v, f = hull(9, 1.6, 1.4); o = mesh_obj(s, 'h', v, f, band_paint(f'bh{i}', [(0, dark), (.3, white), (.42, c1), (.56, c2), (.68, white), (.78, c3)]), True); o.parent = bo
        o.modifiers.new('t', 'SOLIDIFY').thickness = .06
        box(s, 'cab', (0, -1.6, 1.75), (1.6, 2.2, 1.0), cabin, bo, .03)
        m_ = cyl(s, 'm', .06, 7, pole, 8, bo, (0, 1, 4.5), r2=.04)
        for k in range(9):
            fo = mesh_obj(s, 'ff', [(0, 0, 0), (.5, 0, -.35), (0, 0, -.7)], [(0, 1, 2)], fabric(f'bf{i}{k}', cols[(i + k + 2) % 6])); fo.parent = m_; fo.location = (0, -.9 * k, 3.3 - .62 * k)
        fo = mesh_obj(s, 'flag', [(0, 0, 0), (1.2, 0, 0), (1.2, 0, .8), (0, 0, .8)], [(0, 1, 2, 3)], fabric(f'bfl{i}', (.75, .03, .03))); fo.parent = m_; fo.location = (0, 0, 3.4)
        far.append(bo)
    # ---- thin smoke from the stove on board, drifting off to the left
    sm = box(s, 'smoke', (-1.6, 3.2, 2.6), (3.6, 2.2, 3.6), None, rig, 0)
    m, n, l, p = nodes_mat('smoke'); n.remove(p); vs = n.new('ShaderNodeVolumePrincipled'); vs.inputs['Color'].default_value = (.85, .85, .83, 1)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['Generated'], mp.inputs[0]); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 6
    l.new(mp.outputs[0], nz.inputs['Vector']); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sep.inputs[0])
    fall = n.new('ShaderNodeMath'); fall.operation = 'PINGPONG'; fall.inputs[1].default_value = .5; l.new(sep.outputs[0], fall.inputs[0])
    dr = n.new('ShaderNodeMapRange'); dr.inputs[1].default_value = .6; dr.inputs[2].default_value = .85; dr.inputs[4].default_value = .22; l.new(nz.outputs[0], dr.inputs[0])
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(dr.outputs[0], mu.inputs[0]); l.new(fall.outputs[0], mu.inputs[1])
    l.new(mu.outputs[0], vs.inputs['Density']); l.new(vs.outputs[0], n['Material Output'].inputs['Volume']); sm.data.materials.append(m); sm.visible_shadow = False
    # ---- camera on the boat
    cm, cd = camera(s, 24, 26); cm.parent = rig

    def at(p):
        t = p * TAU * 2.2
        oc.time = 4 + p * 18
        rig.rotation_euler = (.035 * math.sin(t * .8 + 1) + .02 * math.sin(t * 1.9), .05 * math.sin(t * .6) + .02 * math.sin(t * 1.7 + 2), 0); rig.location = (0, 0, .12 * math.sin(t * .9))
        look_down = 1 - sst(.12, .48, p); up = sst(.70, 1, p)
        cz = 2.0 + 1.4 * sst(.05, .5, p); cm.location = (0, -3.2 + .6 * sst(0, .5, p), cz)
        aim(cm, (0, 10, cz - 2.6 * look_down + 3.2 * up))
        cd.dof.focus_distance = 4.5 + 40 * sst(.15, .55, p); cd.dof.aperture_fstop = 2.8 + 5 * sst(.15, .55, p)
        rp_ = sst(0, .65, p); raft.location = (1.5 + 2.5 * rp_, 4.6 + 34 * rp_ ** 1.3, .10 + .07 * math.sin(t * 1.3)); raft.rotation_euler = (.06 * math.sin(t * 1.1), .07 * math.sin(t * .9 + 1), .3 + .5 * rp_)
        for k, bo in enumerate(far): bo.location.z = .15 * math.sin(t * .7 + k); bo.rotation_euler.y = .04 * math.sin(t * .8 + k * 2)
        for fo, V0, k in FL:
            u = V0[:, 0] / .45; V = V0.copy(); V[:, 1] = .12 * u * np.sin(t * 3.1 + u * 5 + k) + .05 * u; V[:, 2] += -.05 * u; setv(fo, V)
        mp.inputs['Location'].default_value = (p * .8, 0, -p * 1.6)
        rain = sst(.30, .45, p) * (1 - sst(.72, .86, p))                     # the shower: a duller sky that never stops being bright
        sky.mix(.5 * rain)
        sky.place_sun(sky.el[0], 4.2 * (1 - .5 * rain) + 1.0 * up, (1, .96, .9))
    return s, at

main(build, 'jata')
