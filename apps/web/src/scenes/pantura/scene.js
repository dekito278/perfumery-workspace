// Pantura (Dekito agreed this concept, 26 Dec 2026): low on the hot asphalt of the north-coast road in a jam (trucks,
// buses, cars, far motorbikes, brake lights; riders only as small far silhouettes), the sea on the left, salted fish
// drying on bamboo racks, wild flowers on the verge, a fierce midday sun going down to a shaded dusk, then cream and the
// bottle from his photo. Rendered in design/pantura.
const FRAMES = 226;

export default {
  slug: 'pantura',
  root: '/brand/scenes/pantura',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 20,
  music: '/brand/scenes/pantura/pantura.mp3',
  loop: 60,
  specks: { small: [[255, 236, 200], [250, 225, 190]], big: [[255, 214, 160], [240, 200, 170]] },
  warm: [3.6, 5.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.25, say: 'road' },
    { from: 1.5, to: 2.6, say: 'salt' },
    { from: 2.9, to: 4.1, small: 'verge', say: 'plain' },
    { from: 4.4, to: 5.3, small: 'drydown', say: 'home' },
    { from: 6.15, to: 6.95, say: 'blend', day: true },
  ],
};
