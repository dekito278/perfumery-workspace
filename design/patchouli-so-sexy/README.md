# Patchouli so sexy page: the journey and the music

The shop's version is `apps/web/src/scenes/patchouli-so-sexy/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`). The words are his own description, cut by
`patchouliLines` in `apps/web/src/scenes/sceneLines.js`: paragraphs 1, 3 and 4. Paragraph 2 names the perfume this one
reconstructs; it is never shown on the page, and a line that would name it turns the designed page off (Dekito: name
Chanel only in the story).

The journey (226 pictures, `public/brand/scenes/patchouli-so-sexy/j/` for phones, `jw/` for laptops):
1. an old sea chart of Sumatra and Java on a dark table, cold and dim ("old, heavy and dark");
2. candlelight comes in and a gold line runs from Aceh down to Java;
3. a patchouli grows out of the paper at each: Aceh broad and rounded, Java narrower with the lilac flower spikes the Java
   patchouli has; past the chart's edge, white chocolate;
4. amber that holds the light, then a balsamic resin (benzoin) that softens and runs;
5. black vanilla pods; up into warm light, then cream and the bottle cut from his photo `1-depan.webp`
   (`render/bottle_patch.png`).

The chart is drawn by `render/mapgen.py` from Natural Earth 1:10m land (public domain; `archi.json` is the land of the
region cut from `ne_10m_land.geojson`), in ink on parchment, with no words on it.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`: `mapgen.py`, then (`WIDE=1` in front for the laptop pictures) `patch.py run 14` (Blender,
200 frames into `f_patch/`), then `patchpost.py run` (grade, glow, cream and the bottle).

The music, `patchouli-so-sexy.mp3`, is an original tune synthesised by `render/lagu.py` (a slow late-night ballad in D minor,
swung: electric piano, upright bass, brushes and a low clarinet, a faint record crackle; a 60 s loop):
`python lagu.py && ffmpeg -i patch.wav -b:a 96k patchouli-so-sexy.mp3`.
