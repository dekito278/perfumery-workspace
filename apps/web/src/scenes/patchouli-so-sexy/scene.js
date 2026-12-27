// Patchouli so sexy (Dekito agreed this concept, 26 Dec 2026): an old sea chart in the dark; the light warms and a gold
// line runs from Aceh down to Java, where the two patchouli grow out of the paper; then on the table, in order, white
// chocolate, amber, a balsamic resin that softens and runs, black vanilla pods; up into warm light, then cream and the
// bottle from his photo. The perfume it reconstructs is never named or shown here. Rendered in design/patchouli-so-sexy.
const FRAMES = 226;

export default {
  slug: 'patchouli-so-sexy',
  root: '/brand/scenes/patchouli-so-sexy',
  frames: FRAMES,
  key: [[0, 0], [0.4, 8], [1.2, 26], [2.0, 48], [2.8, 70], [3.5, 90], [4.2, 112], [4.9, 138], [5.5, 164], [6.0, 190], [6.4, 210], [6.9, FRAMES - 1]],
  stillFrame: 12,
  music: '/brand/scenes/patchouli-so-sexy/patchouli-so-sexy.mp3',
  loop: 60,
  specks: { small: [[226, 210, 190], [255, 220, 170]], big: [[214, 196, 176], [255, 200, 130]] },
  warm: [1.0, 2.4],
  nightEnds: [5.6, 6.1],
  beats: [
    { from: 0.3, to: 1.15, say: 'old' },
    { from: 1.3, to: 2.2, say: 'tempt' },
    { from: 2.4, to: 3.9, say: 'opens' },
    { from: 4.1, to: 4.9, say: 'cling' },
    { from: 5.1, to: 5.8, say: 'warm' },
    { from: 6.15, to: 6.95, say: 'bold', day: true },
  ],
};
