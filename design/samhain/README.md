# Samhain page: the journey and the music

The shop's version is `apps/web/src/scenes/samhain/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`); its formula's IFRA warnings are still to be checked before
it sells (the page changes nothing about that). The figures are faceless dark silhouettes only; the words are his own
description, cut by `samhainLines` in `apps/web/src/scenes/sceneLines.js`, one line per sentence.

The journey (226 pictures, `public/brand/scenes/samhain/j/` for phones, `jw/` for laptops):
1. a misty night field; far off, a ring of tall cloaked silhouettes around a fire;
2. in between them to the fire and the food on the ground: overripe apples, pumpkins, a tipped bottle and spilled rum;
3. the camera circles the ring from outside; when it has gone round, there is one figure more than before;
4. the fire sinks, the apples' sugar burns dark, old planks of coffin wood on the embers;
5. the cream and the bottle cut from his own photo (`render/bottle_samhain.png`, from
   `public/brand/products/samhain/1-terang.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `samhain.py run 14` (Blender, 200 frames into
`f_samhain/`), then `samhainpost.py run` (grade, cream, bottle).

The music, `samhain.mp3`, is an original piece synthesised by `render/lagu.py`: an old-folk feel in D dorian, a reedy drone,
a slow frame drum like a heartbeat, a wandering wooden flute, wind and the fire crackling; a 60 s loop.
`python lagu.py && ffmpeg -i samhain.wav -b:a 96k samhain.mp3`.
