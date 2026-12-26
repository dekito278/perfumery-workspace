# Ayang-ayang page: the journey and the music

The shop's version is `apps/web/src/scenes/ayang-ayang/scene.js`, played by the shared `apps/web/src/scenes/journey/`. Agreed with Dekito (26 Dec 2026, "gas"):
sad, but warming. No face and no person is drawn; the words are his own product description, cut by `ayangLines` in
`apps/web/src/scenes/sceneLines.js` (a question; where it came from; the scent in three sentences). Same pattern as
Maskumambang: a journey the scroll plays above the ordinary product page, with the page's own buy button.

The journey (226 pictures, `public/brand/scenes/ayang-ayang/j/` for phones, `jw/` for laptops):
1. A mint-green night seen through a misted window; the name clears out of the mist (CSS), the mist clears with the scroll.
2. White petals (tuberose, jasmine, orange blossom) fall in moonlight; the camera goes towards one white flower, which
   keeps drifting away and is never reached.
3. The light warms from cold mint to amber, and the petals turn into gold dust.
4. Cream, and the new bottle from Dekito's own photo (`render/bottle.png`, cut out of IMG_2172; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, run inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; put `WIDE=1` in front for the laptop pictures:
`ayang.py run 24` (Blender, 200 frames into `f_ayang/`, about 15 s a frame on 4 cores), then `ayangpost.py run`
(mist, grade, cream ending, bottle; writes `j/` or `jw/`).

The music, `ayang.mp3`, is an original tune written and synthesised by `render/lagu.py` (felt piano over a warm pad,
A minor turning to C major, a 58.18 s loop): `python lagu.py && ffmpeg -i lagu.wav -b:a 96k ayang.mp3`.
