// Sudra (Dekito chose this concept, 26 Dec 2026): a rice field before sunrise, mist on the hills, dew on young rice; a
// wooden cart of rice on the dyke, nobody drawn; the sun comes up and cold air turns warm, everything gold; then cream.
// No photo of the bottle exists yet: it joins the end once he sends one. Rendered in design/sudra/render.
const FRAMES = 226;

export default {
  slug: 'sudra',
  root: '/brand/scenes/sudra',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 60,
  music: '/brand/scenes/sudra/sudra.mp3',
  loop: 64,
  specks: { small: [[220, 228, 240], [255, 226, 170]], big: [[180, 195, 220], [255, 190, 110]] },
  warm: [3.2, 5.4],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.25, say: 'tribute' },
    { from: 1.5, to: 2.6, small: 'picture', say: 'field' },
    { from: 2.9, to: 4.1, small: 'spices', say: 'harvest' },
    { from: 4.4, to: 5.3, say: 'wood' },
    { from: 6.15, to: 6.95, say: 'quiet', day: true },
  ],
};
