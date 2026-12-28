// Ambar Sagara (Dekito agreed this concept, 26 Dec 2026; the Prive line, which he asked to be more special): the camera sinks
// from the glittering sea surface into deepening blue; one lump of ambergris drifts down while the light above runs through
// days and seasons; it settles on the sand and glows gold from within; threads of saffron float by; the gold becomes cream and
// the bottle cut from his photo. Rendered in design/ambar-segara.
const FRAMES = 226;

export default {
  slug: 'ambar-segara',
  root: '/brand/scenes/ambar-segara',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/ambar-segara/ambar-segara.mp3',
  loop: 60,
  specks: { small: [[220, 240, 255], [255, 230, 180]], big: [[200, 230, 250], [255, 210, 140]] },
  warm: [4.4, 5.8],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.25, to: 0.85, say: 'curious' },
    { from: 0.95, to: 1.55, say: 'price' },
    { from: 1.65, to: 2.25, say: 'worked' },
    { from: 2.35, to: 2.95, say: 'sea' },
    { from: 3.05, to: 3.6, say: 'hurry' },
    { from: 3.75, to: 4.35, say: 'gold' },
    { from: 4.45, to: 5.05, say: 'forms' },
    { from: 5.15, to: 5.7, say: 'built' },
    { from: 6.05, to: 6.95, say: 'notes', day: true },
  ],
};
