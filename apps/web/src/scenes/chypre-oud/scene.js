// Chypre Oud (Dekito agreed this concept, 26 Dec 2026): a moss forest after rain. Thick moss on the ground and up the
// trunks, late-afternoon light falling in shafts through the trees, wild roses wet with rain, moss up close on a big
// trunk, then the light goes and a cool darkness comes, then cream. There is no bottle photo of Chypre Oud in
// /brand/products yet, so none is shown; it joins the end once there is one. Rendered in design/chypre-oud.
const FRAMES = 226;

export default {
  slug: 'chypre-oud',
  root: '/brand/scenes/chypre-oud',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 20,
  music: '/brand/scenes/chypre-oud/chypre-oud.mp3',
  loop: 60,
  specks: { small: [[255, 228, 180], [190, 215, 235]], big: [[255, 210, 150], [170, 200, 230]] },
  warm: [4.7, 5.5],
  nightEnds: [5.9, 6.3],
  beats: [
    { from: 0.45, to: 1.2, say: 'classic' },
    { from: 1.45, to: 2.4, say: 'opening' },
    { from: 2.65, to: 3.7, say: 'heart' },
    { from: 3.95, to: 4.75, say: 'base' },
    { from: 5.0, to: 5.85, say: 'deep' },
    { from: 6.15, to: 6.95, say: 'when', day: true },
  ],
};
