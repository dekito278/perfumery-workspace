# Aquilaria tuberosa page: the journey and the music

The shop's version is `apps/web/src/scenes/aquilaria-tuberosa/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `aquilariaLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/aquilaria-tuberosa/j/` for phones, `jw/` for laptops):
1. night, a deep blue sky and the moon; a tall stem of tuberose in full bloom beside an old tree;
2. close on the waxy white florets and their pink-tipped buds;
3. the camera goes down to the trunk of the agarwood tree, grey bark with black veins of resin;
4. thin smoke rises from the bark, leans over to the tuberose and wraps its flowers, which keep a soft glow;
5. then the cream and the bottle cut from his own photo (`render/bottle_aq.png`, from
   `public/brand/products/aquilaria-tuberosa/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `aquilaria.py run 14` (Blender, 200 frames into
`f_aq/`), then `aqpost.py run` (grade, cream, bottle).

The music, `aquilaria-tuberosa.mp3`, is an original tune synthesised by `render/lagu.py`: a plucked lute in a Hijaz-like mode
on D, unhurried, over a low bowed drone, with soft night insects; a 60 s loop.
`python lagu.py && ffmpeg -i aq.wav -b:a 96k aquilaria-tuberosa.mp3`.
