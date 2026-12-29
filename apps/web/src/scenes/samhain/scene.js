// Samhain (Dekito agreed this concept, 26 Dec 2026; its IFRA warnings are still to be checked before it sells): a misty night
// field, a fire in the middle, a ring of standing figures as dark faceless silhouettes only; apples, pumpkins and spilled rum
// on the ground; the camera circles the ring and the silhouettes are one more than before; the fire shrinks, the sugar burns,
// coffin wood; then cream and the bottle cut from his photo. Rendered in design/samhain.
const FRAMES = 226;

export default {
  slug: 'samhain',
  root: '/brand/scenes/samhain',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/samhain/samhain.mp3',
  loop: 60,
  specks: { small: [[255, 200, 140], [200, 210, 240]], big: [[255, 160, 80], [190, 200, 235]] },
  warm: [1.0, 5.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.0, say: 'door' },
    { from: 1.15, to: 1.8, say: 'field' },
    { from: 1.95, to: 2.6, say: 'circle' },
    { from: 2.75, to: 3.35, say: 'food' },
    { from: 3.5, to: 4.1, say: 'apples' },
    { from: 4.25, to: 4.95, say: 'count' },
    { from: 5.1, to: 5.7, say: 'burns' },
    { from: 6.1, to: 6.95, say: 'hand', day: true },
  ],
};
