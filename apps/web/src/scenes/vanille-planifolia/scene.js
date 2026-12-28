// Vanille Planifolia (Dekito agreed this concept, 26 Dec 2026): a green-yellow vanilla flower on its vine; the pod
// lengthens and blackens; the split pod sinks slowly into golden whisky in a glass, bubbles and seeds swirling; the whisky
// turns creamy; then cream and the bottle cut from his photo. Rendered in design/vanille-planifolia.
const FRAMES = 226;

export default {
  slug: 'vanille-planifolia',
  root: '/brand/scenes/vanille-planifolia',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/vanille-planifolia/vanille-planifolia.mp3',
  loop: 60,
  specks: { small: [[255, 236, 190], [255, 214, 150]], big: [[240, 220, 170], [255, 196, 120]] },
  warm: [3.0, 4.5],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.35, say: 'bean' },
    { from: 2.4, to: 3.2, say: 'tincture' },
    { from: 3.35, to: 3.95, say: 'uneven' },
    { from: 4.05, to: 4.5, say: 'spice' },
    { from: 4.6, to: 5.05, say: 'cream' },
    { from: 5.15, to: 5.7, say: 'stay' },
    { from: 6.15, to: 6.95, say: 'lasts', day: true },
  ],
};
