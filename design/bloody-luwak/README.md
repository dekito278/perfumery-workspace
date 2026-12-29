# Bloody Luwak page: the journey and the music

The shop's version is `apps/web/src/scenes/bloody-luwak/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). No whole animal is drawn; the words are his own
description, cut by `luwakLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/bloody-luwak/j/` for phones, `jw/` for laptops):
1. night in a coffee garden, moonlight on glossy leaves, dark red cherries glistening;
2. between the leaves a civet's eyes glow for a moment, then are gone;
3. down to an iron pan on a clay stove at the garden's edge, the beans roasting from pale to near black, smoke rising,
   an ember under the pan;
4. small white jasmine rise between the beans and open one after another, damp with dew; then the cream.
No bottle photo of it exists yet (its main picture is a name card); the bottle joins the end once he sends one, the way
La rose's does (`la-rose/render/rosepost.py`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `luwak.py run 14` (Blender, 200 frames into
`f_luwak/`), then `luwakpost.py run` (grade, cream).

The music, `bloody-luwak.mp3`, is an original piece synthesised by `render/lagu.py`: slow and dark, a metallophone in a
pelog-like scale (paired keys that shimmer), a low gong every four bars, a soft hand drum, night insects and beans crackling;
a 60 s loop. `python lagu.py && ffmpeg -i luwak.wav -b:a 96k bloody-luwak.mp3`.
