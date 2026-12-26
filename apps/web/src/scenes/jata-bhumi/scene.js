// Jata Bhumi (Dekito agreed this concept, 26 Dec 2026): from the bow of a wooden boat rocking at sea during Nadran; open
// sea, bright sky, a raft of offerings drifting away, decorated boats far off, nobody drawn; a sun shower (he asked for
// rain) on a sky that stays bright; the sea light becomes cream and the bottle from his photo. Rendered in design/jata-bhumi.
const FRAMES = 226;

export default {
  slug: 'jata-bhumi',
  root: '/brand/scenes/jata-bhumi',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 40,
  music: '/brand/scenes/jata-bhumi/jata.mp3',
  loop: 60,
  specks: { small: [[230, 245, 250], [255, 250, 235]], big: [[200, 230, 240], [255, 240, 210]] },
  warm: [4.8, 6.0],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.25, say: 'invite' },
    { from: 1.5, to: 2.6, say: 'offering' },
    { from: 2.9, to: 4.1, say: 'boat' },
    { from: 6.15, to: 6.95, say: 'scent', day: true },
  ],
};
