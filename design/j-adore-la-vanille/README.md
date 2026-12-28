# J'adore la Vanille page: the journey and the music

The shop's version is `apps/web/src/scenes/j-adore-la-vanille/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `vanilleLines` in `apps/web/src/scenes/sceneLines.js` (the tribute; not a cake's vanilla; but old; dark, resinous, with
frankincense and sandalwood; until it burns slowly in a closed room; the sweetness held back, on cream).

The journey (226 pictures, `public/brand/scenes/j-adore-la-vanille/j/` for phones, `jw/` for laptops):
1. a dark, closed room of old planks; a brass censer on a low table, one ember breathing in the ash;
2. the camera comes close to the ember and follows its smoke up;
3. the smoke curls round an old black vanilla pod hung on twine, glistening, beads of oil on it;
4. a thin light through a crack in the planks;
5. the smoke grows thicker and warmer, the room fills with a warm haze, then the cream and the bottle cut from his own
   photo (`render/bottle_van.png`, from `public/brand/products/j-adore-la-vanille/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `vanille.py run 14` (Blender, 200 frames into
`f_van/`), then `vanpost.py run` (grade, warm bloom, cream, bottle).

The music, `j-adore-la-vanille.mp3`, is an original tune synthesised by `render/lagu.py`: a slow waltz in C minor, two bowed
cellos holding the harmony, a felt piano carrying the tune, the faint crackle of an ember; a 60 s loop.
`python lagu.py && ffmpeg -i van.wav -b:a 96k j-adore-la-vanille.mp3`.
