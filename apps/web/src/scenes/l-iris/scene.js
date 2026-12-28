// L'iris (Dekito agreed this concept, 26 Dec 2026): a pale violet iris flower in cold light; down to its rhizomes drying and
// ageing on a wooden rack; fine powder drifting up from an opened lid, small violets; everything softens into warm white suede;
// then cream and the bottle cut from his photo. Rendered in design/l-iris.
const FRAMES = 226;

export default {
  slug: 'l-iris',
  root: '/brand/scenes/l-iris',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/l-iris/l-iris.mp3',
  loop: 60,
  specks: { small: [[244, 240, 255], [255, 250, 244]], big: [[230, 224, 250], [255, 240, 226]] },
  warm: [4.0, 5.2],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.1, say: 'root' },
    { from: 1.3, to: 2.1, say: 'dried' },
    { from: 2.3, to: 3.0, say: 'powder' },
    { from: 3.15, to: 3.85, say: 'pallida' },
    { from: 4.0, to: 4.5, say: 'suede' },
    { from: 4.6, to: 5.2, say: 'glove' },
    { from: 5.3, to: 5.85, say: 'stay' },
    { from: 6.15, to: 6.95, say: 'quiet', day: true },
  ],
};
