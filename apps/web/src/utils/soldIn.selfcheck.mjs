// `node src/utils/soldIn.selfcheck.mjs` — Studio's "Dijual di" (Dekito, 30 Dec 2026): a perfume sold in one shop
// only is missing from the other one everywhere a buyer could reach it, and the server refuses its order there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isSoldInShop, soldInOf, soldInTag } from './soldIn.js';

assert.equal(soldInOf({ tags: ['Floral', 'Main photo: bottle'] }), 'both');
assert.equal(soldInOf({ tags: ['Floral', 'Sold in: id'] }), 'id');
assert.equal(soldInOf({ tags: 'Floral, Sold in: en' }), 'en');
assert.equal(soldInOf({ tags: ['Sold in: mars'] }), 'both');
assert.equal(soldInOf({ soldIn: 'en', tags: ['Sold in: id'] }), 'en', 'the form value wins over the stored tag');
assert.equal(soldInTag('both'), null);
assert.equal(soldInTag('id'), 'Sold in: id');
const idOnly = { tags: ['Sold in: id'] };
const enOnly = { tags: ['Sold in: en'] };
assert.ok(isSoldInShop(idOnly, false) && !isSoldInShop(idOnly, true));
assert.ok(isSoldInShop(enOnly, true) && !isSoldInShop(enOnly, false));
assert.ok(isSoldInShop({}, true) && isSoldInShop({}, false));

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');

// The one cut on the buyer side: every storefront surface reads useStorefrontProducts.
assert.match(read('../hooks/useStorefrontProducts.js'), /products\.filter\(\(product\) => isSoldInShop\(product, isInternational\)\)/);

// The server: both order paths refuse a perfume the shop does not sell.
const orders = read('../../api/orders/create.js');
assert.match(orders, /if \(!isSoldInShop\(product, false\)\) throw/, 'domestic orders refuse an abroad-only perfume');
assert.match(orders, /if \(!isSoldInShop\(product, true\)\) throw/, 'orders abroad refuse an Indonesia-only perfume');

// Studio: both forms set it, the service writes the tag and keeps it out of the visible tag list.
for (const form of ['../components/product/ProductForm.jsx', '../components/product/MobileProductForm.jsx']) {
  const source = read(form);
  assert.match(source, /updateField\('soldIn', event\.target\.value\)/, `${form} sets "Dijual di"`);
  assert.match(source, /<option value="id">Indonesia saja<\/option>/);
  assert.match(source, /<option value="en">Luar negeri saja<\/option>/);
}
const service = read('../services/productCatalogService.js');
assert.match(service, /tag\.startsWith\(SOLD_IN_TAG_PREFIX\)/, 'the tag is hidden from tag lists');
assert.match(service, /soldInTag\(soldIn\) \? \[soldInTag\(soldIn\)\] : \[\]/, 'saving writes the tag');
assert.match(read('./productFormState.js'), /soldIn: soldInOf\(product\)/, 'editing opens with the stored choice');
assert.match(read('./productFormSnapshot.js'), /soldIn:/, 'changing it counts as unsaved work');

// The prerendered page in the other shop: no index, no offer. No words to buyers anywhere.
const seo = read('../../tools/seo-artifacts.mjs');
assert.match(seo, /if \(!soldHere\) html = upsertMeta\(html, 'name', 'robots', 'noindex'\)/);
assert.match(seo, /\.\.\.\(soldHere \? \[productJsonLd\(/);
assert.doesNotMatch(read('../i18n/messages.js'), /soldIn|sold in Indonesia only|khusus Indonesia/i, 'buyers are told nothing');


// Its free vial goes with it (30 Dec 2026).
{
  const { vialProductWithout } = await import('./freeVial.js');
  const vial = { variants: [{ id: 'a', size: 'La rose' }, { id: 'b', size: 'HUG N°1' }, { id: 'c', size: 'Sudra' }] };
  assert.deepEqual(vialProductWithout(vial, ['HUG N°1', 'La Rose']).variants.map((v) => v.id), ['c']);
  assert.equal(vialProductWithout(vial, []), vial);
  assert.match(read('../hooks/useStorefrontProducts.js'), /isFreeVialProduct\(product\) \? vialProductWithout\(product, awayNames\)/);
}

console.log('soldIn selfcheck OK (a perfume can be sold in one shop only, silently)');
