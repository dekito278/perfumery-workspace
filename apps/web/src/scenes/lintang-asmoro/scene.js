// Lintang Asmoro (Dekito chose this concept, 26 Dec 2026): a pale night sky with one brightest star; white washing on a
// line swinging in the night air; jasmine, lily of the valley and kantil falling from the yard; the night grows late and
// warm like sandalwood, the star comes down; cream and the bottle. Rendered in design/lintang-asmoro/render.
const FRAMES = 226;

export default {
  slug: 'lintang-asmoro',
  root: '/brand/scenes/lintang-asmoro',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 24], [2.0, 44], [2.8, 66], [3.5, 86], [4.2, 110], [4.9, 136], [5.5, 162], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 6,
  music: '/brand/scenes/lintang-asmoro/lintang.mp3',
  loop: 60,
  specks: { small: [[226, 232, 255], [255, 220, 170]], big: [[190, 200, 240], [255, 180, 110]] },
  warm: [4.6, 5.6],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.45, to: 1.15, say: 'name' },
    { from: 1.4, to: 2.35, small: 'dream', say: 'star' },
    { from: 2.7, to: 3.5, say: 'laundry' },
    { from: 3.9, to: 5.2, small: 'yard', say: 'kantil' },
    { from: 6.15, to: 6.95, say: 'late', day: true },
  ],
};
