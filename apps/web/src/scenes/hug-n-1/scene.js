// HUG N°1 (Dekito agreed this concept, 29 Dec 2026): a delivery room; no baby, no person, no blood is drawn. A white, cold,
// silent room at night in blue light, the wall clock's hands stopped; a steel tray of instruments; a sink, a bar of soap, soft
// foam, baby powder drifting in the light; the infant warmer's lamp comes on orange over a folded swaddle and the room turns
// warm; a drop of milk falls into a small bowl; morning at the window, the clock moving again; then cream. No clean bottle
// photo yet (its picture is a shop upload); it joins the end once he sends one. Rendered in design/hug-n-1.
const FRAMES = 226;

export default {
  slug: 'hug-n-1',
  root: '/brand/scenes/hug-n-1',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/hug-n-1/hug-n-1.mp3',
  loop: 60,
  specks: { small: [[235, 240, 255], [255, 240, 225]], big: [[210, 225, 255], [255, 190, 130]] },
  warm: [3.2, 5.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.1, say: 'born' },
    { from: 1.4, to: 2.1, say: 'hug' },
    { from: 2.35, to: 3.05, say: 'clean' },
    { from: 3.25, to: 3.95, say: 'milk' },
    { from: 4.15, to: 4.85, say: 'opens' },
    { from: 6.1, to: 6.95, say: 'alive', day: true },
  ],
};
