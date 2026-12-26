# Maskumambang page: the journey, the music and the samples

The shop's version is `apps/web/src/scenes/maskumambang/` (engine.js plays it). Agreed with Dekito (26 Dec 2026): inside
the womb, from dark to light; no picture of an unborn child; no sung tembang, a slow, clean Udan Mas instead; the story is
his own product copy. He turned down two lighter versions (drawn live with WebGL) as choppy and "basic", and asked for
more after the first rendered version ("masih belum keren"): it is now one unbroken journey that the scroll plays.

The journey (234 pictures, `public/brand/scenes/maskumambang/j/` for phones, `jw/` for laptops):
1. `fall.mp4` plays once: a gold drop falls through the water; its ripple brings the name. Then `drop.mp4` loops.
2. The camera swims into the drop (`arrive.py dive`), the gold thins like honey in water,
3. a jasmine sambac bud opens with the scroll and closes again going back (`sambac.py` builds the flower, `bloom.py` the shot),
4. the scent rises as smoke (`rise.py`, a small fluid simulation) and turns into cream cloth (`silk.py`).
A bottle is to come at the end of it, once Dekito sends photos of Maskumambang's bottle (none is drawn without them).

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, plus ffmpeg, run inside `render/`; put `WIDE=1` in front of
every command for the laptop pictures:
`drop.py run 12` (the loop, then `smoke.py` and `post.py drop run 24`), `silk.py run 12`, `bloom.py run 14`, `spot.py`,
`arrive.py dive run 12`, `arrive.py fall run 12`, `rise.py` (once, no WIDE), then `journey.py run` (writes `j/` or `jw/`)
and `fallenc.py` (`fall.mp4`). About an hour per size on 4 cores.

The music is synthesised by `render/gending.py` from the traditional balungan (gamelan.org, `udanmasbonang.pdf`), so no one's
recording is used. Text sits on a soft dark pool; keep its contrast well above 4.5:1 (he found the first version too faint).

Samples (private): first version https://claude.ai/artifact/PQp7BY8fRPZqHzeA6De48o (`index.html` here),
the journey https://claude.ai/artifact/6zL4UzewLSw4uDmc8tLM39.
