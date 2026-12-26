// Wongka! (Dekito agreed this concept, 26 Dec 2026): a misty green forest and a waterfall whose flow swells and settles
// like breathing (three breaths), big wet leaves dripping in front of us, then the small magic: drops float up and
// glitter like fireflies, and the light fades to cream. No clean photo of the Wongka! bottle exists yet, so none is
// shown; it joins the end once he sends one. Rendered in design/wongka.
const FRAMES = 226;

export default {
  slug: 'wongka',
  root: '/brand/scenes/wongka',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 20,
  music: '/brand/scenes/wongka/wongka.mp3',
  loop: 60,
  specks: { small: [[220, 245, 230], [200, 240, 220]], big: [[235, 255, 225], [210, 240, 215]] },
  warm: [4.6, 6.0],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.3, say: 'strange' },
    { from: 1.6, to: 3.0, say: 'waterfall' },
    { from: 3.3, to: 4.5, say: 'moment' },
    { from: 4.8, to: 5.8, say: 'zen' },
    { from: 6.15, to: 6.95, say: 'magic', day: true },
  ],
};
