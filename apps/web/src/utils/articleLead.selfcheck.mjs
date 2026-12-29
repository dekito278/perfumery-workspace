// `node src/utils/articleLead.selfcheck.mjs` — the article page skips what repeats its title and excerpt.
import assert from 'node:assert/strict';
import { withoutRepeatedLead } from './articleLead.js';

// Live shapes, 30 Dec 2026.
const vetiver = withoutRepeatedLead(
  'Namanya aja akar wangi. Yang wangi ya akarnya.\n\nWanginya kering, agak pahit. Tapi anehnya kerasa bersih. Makanya sering dipake.\n\nDi J\'adore La Vetiver, dibuka jeruk nipis.',
  { title: 'Namanya aja akar wangi. Yang wangi ya akarnya', excerpt: 'Wanginya kering, agak pahit. Tapi anehnya kerasa bersih.' },
);
assert.equal(vetiver, 'Makanya sering dipake.\n\nDi J\'adore La Vetiver, dibuka jeruk nipis.');

const vanilla = withoutRepeatedLead(
  'Vanila sering dianggap wangi manis kayak kue. Padahal vanila asli lebih dari itu.\n\nVanila itu buah dari bunga anggrek. Buahnya harus dikeringin lama dulu.\n\nBuat Vanille Planifolia, aku bikin rendaman.',
  { title: 'Vanila itu buah dari bunga anggrek', excerpt: 'Vanila sering dianggap wangi manis kayak kue. Padahal vanila asli lebih dari itu.' },
);
assert.equal(vanilla, 'Buahnya harus dikeringin lama dulu.\n\nBuat Vanille Planifolia, aku bikin rendaman.');

// A body that does not repeat is untouched, and so is a paragraph that only shares a word.
const jason = 'Halloween 2025 kemarin saya membuat parfum.\n\nIronis kan?';
assert.equal(withoutRepeatedLead(jason, { title: 'Kisah Jason Voorhees', excerpt: 'Cerita di balik perjalanan' }), jason);
const nilam = 'Nilam sering dibilang wangi orang tua. Berat, gelap, kuno.\n\nPadahal nilam itu penting.';
assert.equal(withoutRepeatedLead(nilam, { title: 'Nilam sering dibilang wangi orang tua', excerpt: 'Nilam itu salah satu bahan' }), 'Berat, gelap, kuno.\n\nPadahal nilam itu penting.');
assert.equal(withoutRepeatedLead('', { title: 'X' }), '');
// The excerpt ends where the body's sentence goes on: not a repeat, nothing cut mid-sentence.
const gaharu = 'Gaharu tidak lahir dari pohon yang baik-baik saja.\n\nWanginya baru muncul setelah pohon terluka dan melawan jamur.';
assert.equal(withoutRepeatedLead(gaharu, { title: 'Gaharu tidak lahir dari pohon yang baik-baik saja', excerpt: 'Wanginya baru muncul setelah pohon terluka.' }),
  'Wanginya baru muncul setelah pohon terluka dan melawan jamur.');

console.log('articleLead selfcheck OK (title and excerpt are not printed twice)');
