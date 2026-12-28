# L'iris page: the journey and the music

The shop's version is `apps/web/src/scenes/l-iris/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `irisLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/l-iris/j/` for phones, `jw/` for laptops):
1. a pale violet iris in cold light, its sword leaves, a yellow beard on each fall;
2. down its stem to the rhizome in the soil, then along a wooden rack of rhizomes drying and ageing;
3. a powder box with its lid lifted, fine powder drifting up from it, small violets beside it;
4. the light warms and everything softens into white suede; then the cream and the bottle cut from his own photo
   (`render/bottle_iris.png`, from `public/brand/products/l-iris/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `iris.py run 14` (Blender, 200 frames into
`f_iris/`), then `irispost.py run` (grade, softening, cream, bottle).

The music, `l-iris.mp3`, is an original tune synthesised by `render/lagu.py`: soft and powdery, in G major, a reed (oboe
d'amore-like) carrying the tune over plucked strings and a warm low pad; a 60 s loop.
`python lagu.py && ffmpeg -i iris.wav -b:a 96k l-iris.mp3`.
