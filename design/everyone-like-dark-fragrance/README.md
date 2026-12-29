# Everyone Like Dark Fragrance page: the journey and the music

The shop's version is `apps/web/src/scenes/everyone-like-dark-fragrance/scene.js`, played by the shared
`apps/web/src/scenes/journey/`. Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). No corpse and no person
are drawn; the words are his own description, cut by `eldfLines` in `apps/web/src/scenes/sceneLines.js` (the long last
sentence in three lines).

The journey (226 pictures, `public/brand/scenes/everyone-like-dark-fragrance/j/` for phones, `jw/` for laptops):
1. the comfortable dark: a candle on a polished table, plums, a glass of rum glowing amber;
2. the camera keeps going, past the table, through a doorway into a dark barn lit by cold moonlight;
3. wilted roses lying on hay; a honeycomb and a beeswax candle melting; a fleece of wool and a soft suede hide;
4. earth and moss, a pot of tar smoking; then the cream.
No bottle photo of it exists yet (its main picture is a name card); the bottle joins the end once he sends one, the way
La rose's does (`la-rose/render/rosepost.py`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `eldf.py run 14` (Blender, 200 frames into
`f_eldf/`), then `eldfpost.py run` (grade, cream).

The music, `everyone-like-dark-fragrance.mp3`, is an original piece synthesised by `render/lagu.py`: a slow lounge in
B-flat minor (electric piano, upright bass) with a low cello drone that rubs a semitone underneath and an old room's
crackle; a 60 s loop. `python lagu.py && ffmpeg -i eldf.wav -b:a 96k everyone-like-dark-fragrance.mp3`.
