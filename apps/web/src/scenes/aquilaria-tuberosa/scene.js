// Aquilaria tuberosa (Dekito agreed this concept, 26 Dec 2026): night; a stem of white tuberose in full bloom under the
// moon; the camera goes down to the trunk of an old agarwood tree, dark with black veins of resin; thin smoke rises and wraps
// the flowers, which keep glowing in the dark; then cream and the bottle cut from his photo. Rendered in
// design/aquilaria-tuberosa.
const FRAMES = 226;

export default {
  slug: 'aquilaria-tuberosa',
  root: '/brand/scenes/aquilaria-tuberosa',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/aquilaria-tuberosa/aquilaria-tuberosa.mp3',
  loop: 60,
  specks: { small: [[220, 230, 255], [255, 250, 235]], big: [[200, 215, 250], [255, 240, 220]] },
  warm: [5.0, 5.8],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.2, say: 'two' },
    { from: 1.45, to: 2.3, say: 'tuberose' },
    { from: 2.55, to: 3.25, say: 'cool' },
    { from: 3.4, to: 4.1, say: 'oud' },
    { from: 4.3, to: 4.95, say: 'meeting' },
    { from: 5.1, to: 5.7, say: 'dark' },
    { from: 6.15, to: 6.95, say: 'mystery', day: true },
  ],
};
