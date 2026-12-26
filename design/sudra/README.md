# Sudra page: the journey and the music

The shop's version is `apps/web/src/scenes/sudra/scene.js`, played by the shared `apps/web/src/scenes/journey/`. Dekito
chose this concept on 26 Dec 2026. No person is drawn (the cart stands on the dyke, its pusher not shown); the words are
his own description, cut by `sudraLines` in `apps/web/src/scenes/sceneLines.js`. The look follows his own mood photo of
the field on the product page: green young rice, misty hills, coconut palms, a gold dawn.

The journey (226 pictures, `public/brand/scenes/sudra/j/` for phones, `jw/` for laptops):
1. Before sunrise, down among the young rice, dew on the blades;
2. up over the field along the dyke, mist on the hills, a wooden cart full of rice far ahead;
3. the sun comes up behind the hills, cold air turns warm, everything goes gold,
4. and the sun's bloom becomes the cream of the product page.
No photo of Sudra's bottle exists yet (only the label card and the mood photo): it joins the end once he sends one.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, run inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; put `WIDE=1` in front for the laptop pictures:
`sudra.py run 24` (Blender, 200 frames into `f_sudra/`, about 20 s a frame on 4 cores), then `sudrapost.py run`.

The music, `sudra.mp3`, is an original tune synthesised by `render/lagu.py` (a breathy bamboo flute over soft metallophone
notes and a low drone, on a pelog-like five-note scale, a 64 s loop): `python lagu.py && ffmpeg -i sudra.wav -b:a 96k sudra.mp3`.
