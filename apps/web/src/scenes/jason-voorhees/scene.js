// Jason Voorhees (Dekito agreed this concept, 26 Dec 2026): dusk on a misty lake ringed by pine forest, an old wooden jetty;
// darkness falls, a thin drift of gunpowder smoke, something dark red dripping from a rusted chain and spreading in the water,
// charred wood in a dead campfire, then ash; no person, no character or mask, no violence shown; then cream and the bottle cut
// from his photo. Rendered in design/jason-voorhees.
const FRAMES = 226;

export default {
  slug: 'jason-voorhees',
  root: '/brand/scenes/jason-voorhees',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/jason-voorhees/jason-voorhees.mp3',
  loop: 60,
  specks: { small: [[220, 226, 240], [200, 206, 220]], big: [[210, 216, 236], [255, 170, 120]] },
  warm: [5.2, 5.8],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.2, say: 'lake' },
    { from: 1.45, to: 2.15, say: 'open' },
    { from: 2.3, to: 3.0, say: 'edge' },
    { from: 3.2, to: 3.95, say: 'rust' },
    { from: 4.15, to: 4.95, say: 'soil' },
    { from: 5.1, to: 5.7, say: 'notForAll' },
    { from: 6.15, to: 6.95, say: 'meant', day: true },
  ],
};
