# Poly Haven assets (CC0) for the realistic re-renders. Nothing fetched is committed.
#   python3 fetch.py <dir> hdri:<name> tex:<name> model:<name> …   (already fetched files are skipped)
import json, os, sys, urllib.request
D = sys.argv[1]; UA = {'User-Agent': 'blender-render-script'}
def get(url, path):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(path + '.part', 'wb') as f: f.write(r.read())
    os.rename(path + '.part', path); print('got', path, flush=True)
def files(asset): return json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{asset}', headers=UA)))
for arg in sys.argv[2:]:
    kind, k = arg.split(':', 1)
    if kind == 'hdri': get(files(k)['hdri']['4k']['hdr']['url'], f'{D}/hdri/{k}.hdr')
    elif kind == 'tex':
        f = files(k)
        for m in ('Diffuse', 'nor_gl', 'Rough', 'Displacement'):
            if m in f: e = f[m]['2k']; fmt = 'jpg' if 'jpg' in e else 'png'; get(e[fmt]['url'], f'{D}/tex/{k}/{k}_{m}.{fmt}')
    else:
        b = files(k)['blend']['2k']['blend']; get(b['url'], f'{D}/models/{k}/{k}.blend')
        for rel, inc in b.get('include', {}).items(): get(inc['url'], f'{D}/models/{k}/{rel}')
