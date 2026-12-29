// Everyone Like Dark Fragrance (Dekito agreed this concept, 26 Dec 2026): the comfortable dark first (plums, a glass of rum,
// polished wood by candlelight); the camera keeps going past it, through a doorway into a dark barn: wilted roses on hay, a
// honeycomb and a beeswax candle melting, wool and suede, then earth, moss and tar smoke; no corpse, no person; then cream. No
// bottle photo of it exists yet (its picture is a name card); it joins the end once he sends one. Rendered in
// design/everyone-like-dark-fragrance.
const FRAMES = 226;

export default {
  slug: 'everyone-like-dark-fragrance',
  root: '/brand/scenes/everyone-like-dark-fragrance',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/everyone-like-dark-fragrance/everyone-like-dark-fragrance.mp3',
  loop: 60,
  specks: { small: [[255, 220, 180], [210, 220, 255]], big: [[255, 190, 120], [180, 200, 240]] },
  warm: [0.2, 2.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.0, say: 'says' },
    { from: 1.15, to: 1.8, say: 'means' },
    { from: 1.95, to: 2.55, say: 'comfy' },
    { from: 2.7, to: 3.3, say: 'past' },
    { from: 3.45, to: 4.05, say: 'open' },
    { from: 4.2, to: 4.85, say: 'warm' },
    { from: 5.0, to: 5.6, say: 'hold' },
    { from: 6.1, to: 6.95, say: 'low', day: true },
  ],
};
