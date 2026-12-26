# Wongka! page: the journey and the music

The shop's version is `apps/web/src/scenes/wongka/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description,
cut by `wongkaLines` in `apps/web/src/scenes/sceneLines.js` (the name ends in "!", so it is joined back to its sentence).

The journey (226 pictures, `public/brand/scenes/wongka/j/` for phones, `jw/` for laptops):
1. Walking in through big wet leaves, drops gathering at their tips and falling;
2. a misty pool under three waterfalls whose flow swells and settles like breathing (three breaths), the mist with it;
3. the camera looks up as drops rise from the pool and the leaves and glitter like fireflies;
4. cream. There is no clean photo of the Wongka! bottle yet (the only one is held in hands), so no bottle is shown;
   it joins the end, the way Pantura's does, once he sends one.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `wongka.py run 24` (Blender, 200 frames into
`f_wongka/`), then `wongkapost.py run` (mist, glow, cream).

The music, `wongka.mp3`, is an original tune synthesised by `render/lagu.py`: kalimba-like plucks in G major pentatonic
with a lydian C# for the magic, a pad that swells like a breath every two bars, soft falling water and a few chimes
(64 bpm, a 60 s loop): `python lagu.py && ffmpeg -i wongka.wav -b:a 96k wongka.mp3`.
