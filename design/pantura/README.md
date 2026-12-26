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

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/` and `bottle_pantura.png`; `WIDE=1` in front for the laptop pictures:
`pantura.py run 24` (Blender, 200 frames into `f_pantura/`), `pantura.py horizon` (where the far road meets the sky,
for the heat shimmer), then `panturapost.py run`.

The music, `pantura.mp3`, is an original tune synthesised by `render/lagu.py` with a nod to the slow dangdut and tarling
heard from roadside stalls on that road (a hand-drum "tak-dut", a round bass, picked guitar in A minor with its raised
seventh, a tremolo mandolin melody; a 60 s loop): `python lagu.py && ffmpeg -i pantura.wav -b:a 96k pantura.mp3`.
