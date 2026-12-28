// La tulipe (Dekito agreed this concept, 26 Dec 2026): a cold, silent morning; one pale tulip standing in an empty space,
// small lily-of-the-valley glinting below it; the camera circles slowly; nothing moves but light and dew; then cream. No bottle
// photo of it exists yet (its picture is a label card); it joins the end once he sends one. Rendered in design/la-tulipe.
const FRAMES = 226;

export default {
  slug: 'la-tulipe',
  root: '/brand/scenes/la-tulipe',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/la-tulipe/la-tulipe.mp3',
  loop: 60,
  specks: { small: [[240, 246, 255], [255, 250, 246]], big: [[226, 236, 250], [250, 240, 236]] },
  warm: [5.0, 5.8],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.3, say: 'tribute' },
    { from: 1.6, to: 2.7, say: 'shadow' },
    { from: 3.0, to: 4.3, say: 'petal' },
    { from: 4.6, to: 5.4, say: 'musk' },
    { from: 6.15, to: 6.95, say: 'silence', day: true },
  ],
};
