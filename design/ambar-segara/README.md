# Ambar Sagara page: the journey and the music

The shop's version is `apps/web/src/scenes/ambar-segara/scene.js` (the slug is still `ambar-segara`; the bottle and the site
say "Ambar Sagara"), played by the shared `apps/web/src/scenes/journey/`. Dekito agreed this concept on 26 Dec 2026
(`design/CONCEPTS.md`); it is of the Prive line, which he asked to be more special than the others. The words are his own
description, cut by `ambarLines` in `apps/web/src/scenes/sceneLines.js`, one line per sentence.

The journey (226 pictures, `public/brand/scenes/ambar-segara/j/` for phones, `jw/` for laptops):
1. above a real ocean (Blender's ocean modifier), the sun glittering on it; a grey lump floating;
2. through the surface into the water, light shafts, deepening blue; the lump sinks with us;
3. while it drifts down the light above runs through days and seasons (the sun swings, the light pulses);
4. it settles on the sandy floor six metres down and glows gold from within, threads of saffron drifting by;
5. the gold light becomes cream, and the bottle cut from his own photo (`render/bottle_ambar.png`, from
   `public/brand/products/ambar-segara/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `ambar.py run 14` (Blender, 200 frames into
`f_ambar/`), then `ambarpost.py run` (grade, gold bloom, cream, bottle).

The music, `ambar-segara.mp3`, is an original piece synthesised by `render/lagu.py`: slow and wide in D (lydian colour), harp
arpeggios like light on water, a wordless choir pad, a low cello, the sea's swell and a small bell when the gold is found;
a 60 s loop. `python lagu.py && ffmpeg -i ambar.wav -b:a 96k ambar-segara.mp3`.
