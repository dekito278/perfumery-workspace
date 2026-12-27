# Chypre Oud page: the journey and the music

The shop's version is `apps/web/src/scenes/chypre-oud/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description,
cut by `chypreLines` in `apps/web/src/scenes/sceneLines.js` (one line per sentence: the classic, the opening, the flowers,
the chypre base, what lies down there, when to wear it).

The journey (226 pictures, `public/brand/scenes/chypre-oud/j/` for phones, `jw/` for laptops):
1. low over the moss of a forest after rain, the air misty, late sun falling in shafts between the trunks, drops still
   falling from the leaves and catching the light;
2. to a bush of wild roses in a patch of sun, rain drops on the petals;
3. close to a big trunk thick with moss (with its small stalks and capsules), the forest soft behind;
4. the camera rises and looks up as the light goes and a cool blue-green dark comes;
5. cream. There is no bottle photo of Chypre Oud in `/brand/products` yet, so no bottle is shown; it joins the end, the way
   Pantura's does, once there is one.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `chypre.py run 14` (Blender, 200 frames into
`f_chypre/`, a real volume of air for the haze), then `chypost.py run` (late gold, the cool dark, glow, cream).

The music, `chypre-oud.mp3`, is an original tune synthesised by `render/lagu.py`: a soft felt piano in D minor, slow and
in three, over a low bowed drone, with rain dripping from the leaves (60 bpm, 20 bars, a 60 s loop):
`python lagu.py && ffmpeg -i chypre-oud.wav -b:a 96k chypre-oud.mp3`.
