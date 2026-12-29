// .Wayback (Dekito agreed this concept, 29 Dec 2026, from the photos of his own post): night, an empty wet road under an
// overpass, red flare smoke above the bridge, a road sign whose arrow points back; on towards the red, away from the arrow; a
// flare burning on the asphalt, overripe cherries crushed beside it, pale almond petals falling through the smoke; a crowd as
// faceless black silhouettes only, arms raised, under an old wooden beam and a blank banner (no club name, no logo); the flares
// die, embers, an animal's eyes for a moment by the old wood; the crowd is gone, the arrow still points back; then cream. No
// clean bottle photo yet (its picture is a shop upload); it joins the end once he sends one. Rendered in design/wayback.
const FRAMES = 226;

export default {
  slug: 'wayback',
  root: '/brand/scenes/wayback',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 10,
  music: '/brand/scenes/wayback/wayback.mp3',
  loop: 60,
  specks: { small: [[255, 190, 170], [255, 225, 200]], big: [[255, 80, 60], [255, 170, 90]] },
  warm: [2.0, 4.8],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.0, say: 'memory' },
    { from: 1.15, to: 1.9, say: 'road' },
    { from: 2.1, to: 2.8, say: 'cherry' },
    { from: 3.0, to: 3.6, say: 'almond' },
    { from: 3.8, to: 4.4, say: 'dark' },
    { from: 4.6, to: 5.3, say: 'wild' },
    { from: 6.1, to: 6.95, say: 'lost', day: true },
  ],
};
