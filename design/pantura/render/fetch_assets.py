# Poly Haven assets (CC0) for the realistic Pantura re-render (1 Jan 2027). Nothing here is committed: run
# `python3 fetch_assets.py <dir>` and point PH at that dir. Scanned ground, plants, poles and skies replace the
# hand-built boxes and balls that made the first film look like an animation.
import json, os, sys, urllib.request
D = sys.argv[1] if len(sys.argv) > 1 else 'ph'
HDRIS = {'kloofendal_48d_partly_cloudy_puresky': '4k', 'evening_road_01_puresky': '4k'}
TEXTURES = ['asphalt_02', 'asphalt_03', 'dirt', 'coast_sand_01', 'gravelly_sand', 'weathered_planks', 'rusty_painted_metal',
            'bamboo_veneer', 'wood_planks_dirt', 'rust_coarse_01', 'sparse_grass', 'withered_grass']
MODELS = ['grass_medium_01', 'grass_medium_02', 'grass_bermuda_01', 'flower_gazania', 'flower_ursinia', 'flower_empodium',
          'dandelion_01', 'celandine_01', 'periwinkle_plant', 'shrub_sorrel_01', 'weed_plant_02', 'nettle_plant',
          'island_tree_01', 'island_tree_02', 'island_tree_03', 'modular_electricity_poles', 'old_tyre', 'plastic_crate_01']
UA = {'User-Agent': 'blender-render-script'}
def get(url, path):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(path + '.part', 'wb') as f: f.write(r.read())
    os.rename(path + '.part', path); print('got', path, flush=True)
def files(asset): return json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{asset}', headers=UA)))
for k, res in HDRIS.items(): get(files(k)['hdri'][res]['hdr']['url'], f'{D}/hdri/{k}.hdr')
for k in TEXTURES:
    f = files(k)
    for m in ('Diffuse', 'nor_gl', 'Rough', 'Displacement'):
        if m in f: e = f[m]['2k']; fmt = 'jpg' if 'jpg' in e else 'png'; get(e[fmt]['url'], f'{D}/tex/{k}/{k}_{m}.{fmt}')
for k in MODELS:
    b = files(k)['blend']['2k']['blend']; get(b['url'], f'{D}/models/{k}/{k}.blend')
    for rel, inc in b.get('include', {}).items(): get(inc['url'], f'{D}/models/{k}/{rel}')
