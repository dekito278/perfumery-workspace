# Jason Voorhees page: the journey and the music

The shop's version is `apps/web/src/scenes/jason-voorhees/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). No person, no character or mask, no violence is drawn; the
words are his own description, cut by `jasonLines` in `apps/web/src/scenes/sceneLines.js`.

The journey (226 pictures, `public/brand/scenes/jason-voorhees/j/` for phones, `jw/` for laptops):
1. dusk on a misty lake ringed by pines, an old wooden jetty;
2. darkness falls; a thin drift of gunpowder smoke along the jetty;
3. at its end a rusted chain hangs into the water, something dark red drips from it and spreads;
4. on the shore a dead campfire, charred logs, one small ember; ash rises into the night;
5. the cream and the bottle cut from his own photo (`render/bottle_jason.png`, from
   `public/brand/products/jason-voorhees/1-depan.webp`; nothing of it is drawn).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `jason.py run 14` (Blender, 200 frames into
`f_jason/`), then `jasonpost.py run` (grade, cream, bottle).

The music, `jason-voorhees.mp3`, is an original piece synthesised by `render/lagu.py`: slow and uneasy, in E minor, a low
bowed drone, a detuned old upright piano, a distant metallic chime, water lapping; a 60 s loop.
`python lagu.py && ffmpeg -i jason.wav -b:a 96k jason-voorhees.mp3`.
