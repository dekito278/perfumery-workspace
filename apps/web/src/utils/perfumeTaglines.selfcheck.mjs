// `node src/utils/perfumeTaglines.selfcheck.mjs`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERFUME_CHARACTERS, PERFUME_TAGLINES, characterFor, taglineFor } from '../data/perfumeTaglines.js';

// Dekito approved 20 lines himself (11 Dec 2026) and typed three more in his doc (25 Dec 2026). Each is a short pair, Indonesian then English.
assert.equal(Object.keys(PERFUME_TAGLINES).length, 23, 'his approved list; add a line only with his say-so');
for (const [slug, pair] of Object.entries(PERFUME_TAGLINES)) {
  assert.equal(pair.length, 2, slug);
  for (const line of pair) {
    assert.ok(line.trim() && line.split(/\s+/).length <= 5, `${slug}: a few words, not a description — "${line}"`);
  }
  assert.notEqual(pair[0], pair[1], `${slug}: the English line is English`);
}
assert.equal(taglineFor({ slug: 'jason-voorhees' }, 'id'), 'Lumut basah, kulit, asap tipis.');
assert.equal(taglineFor({ slug: 'jason-voorhees' }, 'en'), 'Wet moss, leather, thin smoke.');
assert.equal(taglineFor({ slug: 'ambar-segara' }, 'en'), '', 'no line → the card falls back to notes');

// Shown under the name on the product page, and on the catalogue card in place of the clamped notes.
const pdp = readFileSync(new URL('../pages/PublicProductDetailPage.jsx', import.meta.url), 'utf8');
assert.match(pdp, /\{taglineFor\(product, region\) \? <p[^>]*>\{taglineFor\(product, region\)\}<\/p> : null\}/);
const cat = readFileSync(new URL('../pages/CatalogPage.jsx', import.meta.url), 'utf8');
assert.match(cat, /\{taglineFor\(product, region\) \|\| shortNoteList\(productCopyFor\(product, region\)\.notes, CARD_NOTE_LIMIT\)\}/);

// The scent's character, his words too: one small tag among the details, nothing when he gave none.
assert.equal(Object.keys(PERFUME_CHARACTERS).length, 11, 'his list; add one only with his say-so');
assert.equal(characterFor({ slug: 'la-rose' }, 'id'), 'Rose honey');
assert.equal(characterFor({ slug: 'patchouli-so-sexy' }, 'en'), '50% Java patchouli, 50% Aceh patchouli');
assert.equal(characterFor({ slug: 'hug-n-1' }, 'id'), '');
assert.match(pdp, /\{characterFor\(product, region\) \? <li>\{characterFor\(product, region\)\}<\/li> : null\}/);
console.log('[perfumeTaglines] ok');
