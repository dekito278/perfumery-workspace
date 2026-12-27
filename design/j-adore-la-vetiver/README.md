# J'adore la Vetiver page: the journey and the music

The shop's version is `apps/web/src/scenes/j-adore-la-vetiver/scene.js`, played by the shared `apps/web/src/scenes/journey/`.
Dekito agreed this concept on 26 Dec 2026 (`design/CONCEPTS.md`): "Turun ke akar". Nobody is drawn; the words are his own
description, cut by `vetiverLines` in `apps/web/src/scenes/sceneLines.js` (the tribute; lime; down into the earth; amber
holding it; clean but near the ground, on cream).

The journey (226 pictures, `public/brand/scenes/j-adore-la-vetiver/j/` for phones, `jw/` for laptops):
1. a field of tall vetiver clumps in rows under the afternoon sun;
2. at the foot of one, a lime and a cut half catching the light;
3. the camera tips down and goes into the soil (a short fall to dark);
4. below, fine dry roots like golden threads, crumbs of earth falling past them;
5. amber light rising from beneath, until it becomes the cream.
No bottle photo of it exists yet (its main picture is a label card); the bottle joins the end once he sends one, the way
La rose's does (`la-rose/render/rosepost.py`).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, inside `render/` next to `lib.py` and `sambac.py` from
`design/maskumambang/render/`; `WIDE=1` in front for the laptop pictures: `vetiver.py run 14` (Blender, 200 frames into
`f_vet/`), then `vetpost.py run` (grade, the dive, the amber bloom, cream).

The music, `j-adore-la-vetiver.mp3`, is an original tune synthesised by `render/lagu.py`, in the manner of Sundanese kacapi
suling (Garut is vetiver country): a plucked zither and a bamboo flute in a salendro-like scale (five equal steps to the
octave) over a low earth drone; a 60 s loop. `python lagu.py && ffmpeg -i vet.wav -b:a 96k j-adore-la-vetiver.mp3`.
