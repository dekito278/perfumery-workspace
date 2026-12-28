// Animal Farm (Dekito agreed this concept, 26 Dec 2026): a misty morning, the camera low over muddy ground and wet grass, a
// wooden fence, heaps of hay, the pens; hens, and the shadow of a cow passing for a moment, feathers and straw in the air; then
// warm light on an old leather saddle on the stable wall; then cream and the bottle cut from his photo. Rendered in
// design/animal-farm.
const FRAMES = 226;

export default {
  slug: 'animal-farm',
  root: '/brand/scenes/animal-farm',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/animal-farm/animal-farm.mp3',
  loop: 60,
  specks: { small: [[240, 230, 210], [220, 200, 150]], big: [[230, 214, 180], [255, 220, 160]] },
  warm: [4.9, 5.7],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.0, say: 'walk' },
    { from: 1.15, to: 1.85, say: 'earth' },
    { from: 2.0, to: 2.65, say: 'wild' },
    { from: 2.8, to: 3.4, say: 'idea' },
    { from: 3.55, to: 4.15, say: 'real' },
    { from: 4.3, to: 4.9, say: 'green' },
    { from: 5.05, to: 5.7, say: 'leather' },
    { from: 6.15, to: 6.95, say: 'honest', day: true },
  ],
};
