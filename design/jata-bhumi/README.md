# Jata Bhumi page: the journey and the music

The shop's version is `apps/web/src/scenes/jata-bhumi/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `jataLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/jata-bhumi/j/` for phones, `jw/` for laptops):
1. From the bow of a painted wooden boat rocking at sea during Nadran, a raft of offerings just let go;
2. it drifts away; decorated boats with strings of pennants far off; the sky is bright;
3. a sun shower (he asked for rain): streaks, rings on the water, drops on the lens, then a faint rainbow as it passes;
4. the sea light becomes cream and the bottle rises, cut from his photo `1-depan.webp` (`bottle_jata.png`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/` and `bottle_jata.png`; `WIDE=1` in front for the laptop pictures:
`jata.py run 24` (Blender, 200 frames into `f_jata/`), then `jatapost.py run`.

The music, `jata.mp3`, is an original tune synthesised by `render/lagu.py` in the spirit of Indramayu's coastal
guitar-and-flute music (plucked guitar, a bamboo flute on a pelog-like scale, a soft hand drum, the hush of waves; a 60 s
loop): `python lagu.py && ffmpeg -i jata.wav -b:a 96k jata.mp3`.
