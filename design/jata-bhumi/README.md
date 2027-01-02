# Jata Bhumi page: the journey and the music

The shop's version is `apps/web/src/scenes/jata-bhumi/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `jataLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/jata-bhumi/j/` for phones, `jw/` for laptops):
1. From the bow of a painted wooden boat rocking at sea during Nadran, a raft of offerings just let go;
2. it drifts away; decorated boats with strings of pennants far off; the sky is bright;
3. a sun shower (he asked for rain): streaks, rings on the water, drops on the lens, then a faint rainbow as it passes;
4. the sea light becomes cream and the bottle rises, cut from his photo `1-depan.webp` (`bottle_jata.png`).

Re-render (realistic, 2 Jan 2027; Dekito: "tampilan 3D … masih animasi banget, tolong buat realistis"): Blender 5 on the
Mac's GPU with the shared kit in `design/realkit/`. Fetch the assets listed at the top of `render/jata_real.py` with
`python3 design/realkit/fetch.py <dir> …`, then in a work folder: `PH=<dir> Blender -b --factory-startup --python
render/jata_real.py -- run 80` (200 frames into `f_jata/`, a few seconds each; `WIDE=1` in front for laptops), then
`python render/jatapost_real.py run` (finish, sun shower, rainbow, cream, the bottle from `bottle_jata.png`; writes `j_jata/`
or `jw_jata/` inside the film budget) and copy those into `public/brand/scenes/jata-bhumi/j/` and `jw/`. The first,
hand-built version stays in `render/jata.py` and `render/jatapost.py` for reference.

The music, `jata.mp3`, is an original tune synthesised by `render/lagu.py` in the spirit of Indramayu's coastal
guitar-and-flute music (plucked guitar, a bamboo flute on a pelog-like scale, a soft hand drum, the hush of waves; a 60 s
loop): `python lagu.py && ffmpeg -i jata.wav -b:a 96k jata.mp3`.
