# La tulipe page: the journey and the music

The shop's version is `apps/web/src/scenes/la-tulipe/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `tulipeLines` in `apps/web/src/scenes/sceneLines.js` (the Indonesian says the shadow and the notes in two sentences, the
English in one; both give the same five lines).

The journey (226 pictures, `public/brand/scenes/la-tulipe/j/` for phones, `jw/` for laptops):
1. a cold, pale, empty space; one tulip standing alone, two broad leaves at its foot;
2. the camera circles slowly and comes down to the lily-of-the-valley below it, small white bells, dew on the leaves;
3. it rises again to the tulip's pale cup, dew on the petals, the morning light warming a little as the sun climbs;
4. nothing moves but the light; then the cream.
No bottle photo of it exists yet (its main picture is a label card); the bottle joins the end once he sends one, the way
La rose's does (`la-rose/render/rosepost.py`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `tulipe.py run 14` (Blender, 200 frames into
`f_tul/`), then `tulpost.py run` (grade, cream).

The music, `la-tulipe.mp3`, is an original tune synthesised by `render/lagu.py`: very sparse, a glassy celesta-like bell and a
soft high string pad in E major, much silence between the notes; a 60 s loop.
`python lagu.py && ffmpeg -i tul.wav -b:a 96k la-tulipe.mp3`.
