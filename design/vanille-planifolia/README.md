# Vanille Planifolia page: the journey and the music

The shop's version is `apps/web/src/scenes/vanille-planifolia/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). Nobody is drawn; the words are his own description, cut
by `planifoliaLines` in `apps/web/src/scenes/sceneLines.js` (the bean; the whisky tincture; never even; spice and rum;
cream; musk and vanilla that stay; how long it lasts, by the bottle).

The journey (226 pictures, `public/brand/scenes/vanille-planifolia/j/` for phones, `jw/` for laptops):
1. a pale green-yellow vanilla flower on its vine, a blurred garden behind;
2. the flower fades, the green pod grows long beneath it, turns brown, then black and glistening, and splits;
3. it drops into a glass of whisky on a wooden table and comes to rest at a slant;
4. bubbles rise from it and its seeds drift out, swirling unevenly through the gold;
5. the whisky turns creamy; then the cream and the bottle cut from his own photo (`render/bottle_plan.png`, from
   `public/brand/products/vanille-planifolia/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `planifolia.py run 14` (Blender, 200 frames into
`f_plan/`), then `planpost.py run` (grade, cream, bottle).

The music, `vanille-planifolia.mp3`, is an original tune synthesised by `render/lagu.py`: unhurried, in F major, a
fingerpicked nylon guitar (plucked-string synthesis), a vibraphone carrying the tune, a soft upright bass; a 60 s loop.
`python lagu.py && ffmpeg -i plan.wav -b:a 96k vanille-planifolia.mp3`.
