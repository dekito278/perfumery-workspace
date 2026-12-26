// Ayang-ayang (Dekito, 26 Dec 2026): a mint night through a misted window, one white flower never reached, amber and gold
// dust, then cream and the bottle. Rendered in design/ayang-ayang/render; played by scenes/journey/engine.js.
const FRAMES = 226;

export default {
  slug: 'ayang-ayang',
  root: '/brand/scenes/ayang-ayang',
  frames: FRAMES,
  // which picture stands at which depth of the page, in screens
  key: [[0, 0], [0.3, 6], [0.9, 26], [1.6, 50], [2.4, 80], [3.1, 98], [3.8, 120], [4.5, 145], [5.2, 170], [5.8, 196], [6.3, 212], [6.9, FRAMES - 1]],
  stillFrame: 40,
  music: '/brand/scenes/ayang-ayang/ayang.mp3',
  loop: 58.1818,
  specks: { small: [[222, 246, 238], [255, 214, 150]], big: [[170, 225, 210], [255, 170, 90]] },
  warm: [3.4, 4.6],
  nightEnds: [5.5, 6.0],
  // where each part of his description stands along the way (keys of ayangLines)
  beats: [
    { from: 0.5, to: 1.35, say: 'question' },
    { from: 1.75, to: 2.95, small: 'origin', say: 'daydream' },
    { from: 3.55, to: 4.95, small: 'scent', say: 'feeling' },
    { from: 6.15, to: 6.95, say: 'memory', day: true },
  ],
};
