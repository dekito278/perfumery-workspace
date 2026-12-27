// La rose (Dekito agreed this concept, 26 Dec 2026): a garden full of Javanese roses in the morning sun; the camera goes
// close to one rose and right in among its petals, where the nectar shows; a bee comes in and settles, the nectar turns
// to honey and honey hangs from a petal's edge; down the wet green stem; back out into the light, then cream and the
// bottle from his photo. Rendered in design/la-rose.
const FRAMES = 226;

export default {
  slug: 'la-rose',
  root: '/brand/scenes/la-rose',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 20,
  music: '/brand/scenes/la-rose/la-rose.mp3',
  loop: 60,
  specks: { small: [[255, 236, 214], [255, 226, 170]], big: [[255, 214, 200], [255, 208, 140]] },
  warm: [2.4, 4.0],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.7, say: 'nectar' },
    { from: 2.0, to: 3.6, say: 'honey' },
    { from: 3.85, to: 4.75, say: 'cut' },
    { from: 6.15, to: 6.95, say: 'musk', day: true },
  ],
};
