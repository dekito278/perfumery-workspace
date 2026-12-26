# Maskumambang page: films, music and the first sample

Dekito said "gas" on 26 Dec 2026. The shop's version is `apps/web/src/scenes/maskumambang/`; this folder keeps the first
sample and what the films and the music are made with.
`index.html` plays four 5-second loops (`drop`, `flower`, `calm`, `silk`), each also as a `.jpg` for before it loads.
Private sample: https://claude.ai/artifact/PQp7BY8fRPZqHzeA6De48o

Agreed with Dekito (26 Dec 2026): inside the womb, from dark to light; no picture of an unborn child; no sung tembang, a
slow, clean Udan Mas instead (`gending.mp3`, only after a tap, no water or heartbeat noise); the story is his own product copy.
He turned down two lighter versions (drawn live with WebGL) as choppy and "basic"; the rendered films are what he liked.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, plus ffmpeg, run inside `render/`:
`drop.py run 12`, `flower.py run 12`, `silk.py run 12`, `drop.py run 12 calm` (about an hour on 4 cores), then
`smoke.py`, then `post.py <drop|flower|calm|silk> run 24`.

The music is synthesised by `render/gending.py` from the traditional balungan (gamelan.org, `udanmasbonang.pdf`), so no one's
recording is used. Text sits on a soft dark pool; keep its contrast well above 4.5:1 (he found the first version too faint).

Laptop films: the same commands with `WIDE=1` in front (also for `smoke.py` and `post.py`), about an hour; they come out as
`<name>_w.mp4` and ship as `<name>-wide.mp4`.
