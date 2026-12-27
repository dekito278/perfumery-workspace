// J'adore la Vetiver (Dekito agreed this concept, 26 Dec 2026): tall vetiver clumps under the sun, a glint of lime at the
// foot of one; down into the soil, fine dry roots like golden threads, crumbs of earth falling; amber light from below
// that becomes cream. No bottle photo of it exists yet; it joins the end once he sends one. Rendered in
// design/j-adore-la-vetiver.
const FRAMES = 226;

export default {
  slug: 'j-adore-la-vetiver',
  root: '/brand/scenes/j-adore-la-vetiver',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/j-adore-la-vetiver/j-adore-la-vetiver.mp3',
  loop: 60,
  specks: { small: [[236, 232, 200], [255, 220, 160]], big: [[226, 220, 180], [255, 200, 120]] },
  warm: [4.0, 5.2],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.2, say: 'tribute' },
    { from: 1.55, to: 2.45, say: 'lime' },
    { from: 2.8, to: 4.2, say: 'earth' },
    { from: 4.4, to: 5.45, say: 'amber' },
    { from: 6.15, to: 6.95, say: 'clean', day: true },
  ],
};
