# Pantura page: the journey and the music

The shop's version is `apps/web/src/scenes/pantura/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn up close (riders only as small far
silhouettes); the words are his own description, cut by `panturaLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/pantura/j/` for phones, `jw/` for laptops):
1. Low on the hot asphalt of the north-coast road, in a jam: trucks, buses, cars, motorbikes, brake lights, heat shimmer
   over the far road, a fierce midday sun;
2. off to the left shoulder: salted fish drying on bamboo racks, the sea beyond;
3. down among the wild flowers on the verge, the queue blurred behind;
4. the sun goes down to a shaded dusk, the brake lights glow along the road;
5. cream, and the bottle rises, cut from his photo `1-depan.webp` (`bottle_pantura.png`).

Re-render (realistic, 1 Jan 2027: Dekito found the first film "masih animasi banget"): the same journey and camera path,
built in Blender 5 (Cycles on the Mac's GPU, AgX) from scanned CC0 Poly Haven skies, ground, grass, wild flowers, trees and
poles, with the vehicles, racks and salted fish modelled in `render/pantura_real.py`. Inside a work folder:
1. `python3 render/fetch_assets.py ph` (about 800 MB, not committed);
2. `PH=ph Blender -b --factory-startup --python pantura_real.py -- clip` (vehicles the camera would pass through), then
   `-- horizon` and `-- run 80` (200 frames into `f_pantura/`); again with `WIDE=1` for the laptop pictures;
3. `python panturapost.py run` with `bottle_pantura.png` next to it (cut from `1-depan.webp` by `cut_bottle.py`:
   `python cut_bottle.py <1-depan.webp> bottle_pantura.png`), again with `WIDE=1`; copy `j_pantura/` and `jw_pantura/`
   into `public/brand/scenes/pantura/j/` and `jw/`.
The first, stylised film's script `pantura.py` stays for reference.

The music, `pantura.mp3`, is an original tune synthesised by `render/lagu.py` with a nod to the slow dangdut and tarling
heard from roadside stalls on that road (a hand-drum "tak-dut", a round bass, picked guitar in A minor with its raised
seventh, a tremolo mandolin melody; a 60 s loop): `python lagu.py && ffmpeg -i pantura.wav -b:a 96k pantura.mp3`.
