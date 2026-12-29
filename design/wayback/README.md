# .Wayback page: the journey and the music

The shop's version is `apps/web/src/scenes/wayback/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 29 Dec 2026 (`design/CONCEPTS.md`), drawn from the photos of his own post for it: red flares at
night, a crowd, smoke over an overpass, a road sign with an arrow. People are faceless black silhouettes only; the banner is
blank (no club name, no logo). The words are his own description, cut by `waybackLines` in
`apps/web/src/scenes/sceneLines.js`: one line per sentence, the long second sentence cut at its commas.

The journey (226 pictures, `public/brand/scenes/wayback/j/` for phones, `jw/` for laptops):
1. an empty wet road under an overpass at night, sodium lamps, red flare smoke glowing above the bridge;
2. a blue road sign whose white arrow points back; the camera turns away from it towards the red;
3. under the bridge: a flare burning on the asphalt, overripe cherries crushed beside it, dark juice;
4. pale almond petals falling through the red smoke;
5. the crowd, black silhouettes with arms and flares raised, seen under an old wooden beam and a blank banner;
6. the flares die, embers rise, an animal's eyes glow for a moment in the dark corner by the old post (no animal drawn);
7. the crowd is gone, the road is empty, a second arrow still points back; then cream. No clean bottle photo yet; it joins
   the end once he sends one.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `wayback.py run 14` (Blender, 200 frames into
`f_wayback/`), then `waybackpost.py run` (grade, cream).

The music, `wayback.mp3`, is an original piece synthesised by `render/lagu.py` (he posted the perfume with a well-known song,
which we may not use): slow, dark and lo-fi in B minor, a worn electric piano, a round sub bass, a muffled kick and rim like a
heartbeat, a wordless crowd chanting far off and the hiss of a flare; a 58 s loop.
`python lagu.py && ffmpeg -i wayback.wav -b:a 96k wayback.mp3`.
