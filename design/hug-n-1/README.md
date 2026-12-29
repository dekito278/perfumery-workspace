# HUG N°1 page: the journey and the music

The shop's version is `apps/web/src/scenes/hug-n-1/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 29 Dec 2026 (`design/CONCEPTS.md`): HUG is about the delivery room (his post on Samuel Rusli's
daughter's birth). No baby, no person and no blood is drawn. The words are his own description, cut by `hugLines` in
`apps/web/src/scenes/sceneLines.js`: the first embrace sentence is cut at its colon and after its second comma.

The journey (226 pictures, `public/brand/scenes/hug-n-1/j/` for phones, `jw/` for laptops):
1. a white delivery room at night, cold blue light, silent; the wall clock's hands stopped;
2. a steel tray of instruments, a cold glint (the metallic opening);
3. a sink, a white bar of soap and soft foam, baby powder drifting in a beam of light;
4. the infant warmer's lamp comes on orange over a folded white swaddle, and the room turns warm;
5. a drop of milk falls into a small bowl and rings out;
6. morning at the window, the clock moving again; then cream. No clean bottle photo yet; it joins the end once he sends one.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `hug.py run 14` (Blender, 200 frames into
`f_hug/`), then `hugpost.py run` (grade, cream).

The music, `hug.mp3`, is an original lullaby synthesised by `render/lagu.py` (he posted the perfume with a well-known song,
which we may not use): F major, in three, a music box carrying a simple tune over soft bowed strings, a slow soft heartbeat
at the start; a 60 s loop. `python lagu.py && ffmpeg -i hug.wav -b:a 96k hug.mp3`.
