# La rose page: the journey and the music

The shop's version is `apps/web/src/scenes/la-rose/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`): truly close up. Nobody is drawn; the words are his own
description, cut by `roseLines` in `apps/web/src/scenes/sceneLines.js` (the nectar; sweet like honey, the bees' rose; just
cut, wet and green at the stem; the musk that keeps it, on cream by the bottle).

The journey (226 pictures, `public/brand/scenes/la-rose/j/` for phones, `jw/` for laptops):
1. down a soil path through a garden full of rose bushes in the morning sun, to one Javanese rose standing above its bush;
2. close in, then right in among the petals to its heart: gold stamens, beads of nectar glinting, dew on the petals;
3. a bee comes in and settles on the stamens; the nectar warms to honey gold, and honey runs and hangs from the edges of
   the outer petals;
4. down the wet green stem, thorns and dew, the garden soft behind;
5. back out into the light, then cream, and the bottle rises, cut from his photo `1-depan.webp` (`render/bottle_larose.png`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `rose.py run 14` (Blender, 200 frames into
`f_rose/`), then `rosepost.py run` (grade, glow, cream and the bottle).

The music, `la-rose.mp3`, is an original tune synthesised by `render/lagu.py` (a plucked harp in E major, in three, under
a soft flute, a light string pad and a few birds in the garden; a 60 s loop): `python lagu.py && ffmpeg -i rose.wav -b:a 96k
la-rose.mp3`.
