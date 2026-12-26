# Lintang Asmoro page: the journey and the music

The shop's version is `apps/web/src/scenes/lintang-asmoro/scene.js` (pace, colours, where each sentence stands), played by
the shared `apps/web/src/scenes/journey/` (also Ayang-ayang's). Dekito chose this concept on 26 Dec 2026. No person is drawn;
the words are his own description, cut by `lintangLines` in `apps/web/src/scenes/sceneLines.js` (the name; the woman and her
star; the washing, the yard and kantil; the late night).

The journey (226 pictures, `public/brand/scenes/lintang-asmoro/j/` for phones, `jw/` for laptops):
1. A pale night sky with one star brighter than the rest (its light is drawn in `lintangpost.py`, where `lintang.py` says it stands).
2. White washing on lines, swinging out in the night air; the camera passes close beside it.
3. Jasmine, lily of the valley and kantil falling from the yard.
4. The night grows late and warm, like sandalwood; the star comes down,
5. and stays as a glint on the bottle, on cream (`render/bottle_lintang.png`, cut out of his photo `2-samping-label`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, run inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; put `WIDE=1` in front for the laptop pictures:
`lintang.py run 24` (Blender, 200 frames into `f_lintang/` plus `star.json`, about 12 s a frame on 4 cores), then
`lintangpost.py run` (writes `j_lintang/` or `jw_lintang/`).

The music, `lintang.mp3`, is an original tune synthesised by `render/lagu.py` (celesta over felt piano and a warm pad,
D major, a 60 s loop): `python lagu.py && ffmpeg -i lintang.wav -b:a 96k lintang.mp3`.
