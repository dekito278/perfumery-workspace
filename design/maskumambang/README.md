# Maskumambang page: approved-in-progress sample

A sample of the first per-perfume page. NOT in the shop yet: Dekito must see it and say "gas" first.
`index.html` plays four 5-second loops (`drop`, `flower`, `calm`, `silk`), each also as a `.jpg` for before it loads.
Private sample: https://claude.ai/artifact/PQp7BY8fRPZqHzeA6De48o

Agreed with Dekito (26 Dec 2026): inside the womb, from dark to light; no picture of an unborn child; no sung tembang, a
background sound instead (made in the page with Web Audio, only after a tap); the story is his own product copy.
He turned down two lighter versions (drawn live with WebGL) as choppy and "basic"; the rendered films are what he liked.

Re-render: Python 3.11 with `bpy==4.5.18 numpy scipy pillow`, plus ffmpeg, run inside `render/`:
`drop.py run 12`, `flower.py run 12`, `silk.py run 12`, `drop.py run 12 calm` (about an hour on 4 cores), then
`smoke.py`, then `post.py <drop|flower|calm|silk> run 24`.

Still to do: a landscape render for laptops, the English shop, and the working cart button.
