# Animal Farm page: the journey and the music

The shop's version is `apps/web/src/scenes/animal-farm/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `farmLines` in `apps/web/src/scenes/sceneLines.js` (the idea and the name are one line).

The journey (226 pictures, `public/brand/scenes/animal-farm/j/` for phones, `jw/` for laptops):
1. a misty morning, the camera low over mud and wet grass beside an old wooden fence; heaps of hay;
2. along the path to the pens; hens pecking in the mist, the shadow of a cow passing over the pen wall, feathers and straw
   drifting in the air;
3. the mist thins and a warm light falls on an old leather saddle on the stable wall;
4. the cream and the bottle cut from his own photo (`render/bottle_farm.png`, from
   `public/brand/products/animal-farm/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `farm.py run 14` (Blender, 200 frames into
`f_farm/`), then `farmpost.py run` (grade, cream, bottle).

The music, `animal-farm.mp3`, is an original tune synthesised by `render/lagu.py`: a loose, earthy front-porch groove in G,
fingerpicked steel strings, upright bass, brushes on a box and a bending reed like a harmonica; a 60 s loop.
`python lagu.py && ffmpeg -i farm.wav -b:a 96k animal-farm.mp3`.
