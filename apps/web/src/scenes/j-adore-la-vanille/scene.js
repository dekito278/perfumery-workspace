// J'adore la Vanille (Dekito agreed this concept, 26 Dec 2026): a dark, closed wooden room; one ember of benzoin in a
// censer, its smoke rising slowly and curling around an old black, glistening vanilla pod; a thin light through a crack;
// the smoke grows thicker and warmer; then cream and the bottle cut from his photo. Rendered in design/j-adore-la-vanille.
const FRAMES = 226;

export default {
  slug: 'j-adore-la-vanille',
  root: '/brand/scenes/j-adore-la-vanille',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/j-adore-la-vanille/j-adore-la-vanille.mp3',
  loop: 60,
  specks: { small: [[255, 200, 140], [255, 176, 110]], big: [[240, 190, 130], [255, 160, 90]] },
  warm: [4.4, 5.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.2, say: 'tribute' },
    { from: 1.45, to: 2.3, say: 'cake' },
    { from: 2.55, to: 3.5, say: 'old' },
    { from: 3.75, to: 4.6, say: 'dark' },
    { from: 4.8, to: 5.6, say: 'burn' },
    { from: 6.15, to: 6.95, say: 'held', day: true },
  ],
};
