// Bloody Luwak (Dekito agreed this concept, 26 Dec 2026): night in a coffee garden, dark red cherries glistening; a civet's
// eyes glow for a moment between the leaves (no whole animal drawn); beans roasting dark and smoking in an iron pan on a clay
// stove; damp jasmine opening between the beans; then cream. No bottle photo of it exists yet (its picture is a name card); it
// joins the end once he sends one. Rendered in design/bloody-luwak.
const FRAMES = 226;

export default {
  slug: 'bloody-luwak',
  root: '/brand/scenes/bloody-luwak',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/bloody-luwak/bloody-luwak.mp3',
  loop: 60,
  specks: { small: [[255, 230, 220], [240, 240, 255]], big: [[255, 200, 160], [220, 40, 50]] },
  warm: [2.2, 4.0],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.1, say: 'name' },
    { from: 1.3, to: 2.0, say: 'roast' },
    { from: 2.15, to: 2.8, say: 'dry' },
    { from: 3.0, to: 3.65, say: 'florals' },
    { from: 3.8, to: 4.4, say: 'clean' },
    { from: 4.6, to: 5.3, say: 'jasmine' },
    { from: 6.1, to: 6.95, say: 'animal', day: true },
  ],
};
