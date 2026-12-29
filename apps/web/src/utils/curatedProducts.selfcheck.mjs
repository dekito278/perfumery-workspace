// `node src/utils/curatedProducts.selfcheck.mjs`
//
// Both homes took the first N of the catalogue and the mapper forced the first three to read as featured,
// so the featured flag set in Studio decided nothing — "pilihan" was whatever sorted first, and all 18
// products carried a flag that had never been seen to do anything.
process.env.TZ = 'Asia/Jakarta';

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';
import { CURATED_LIMIT_DESKTOP, FEATURED_MIN_STOCK, HOME_GRID_LIMIT, hasBottlePhoto, hasCuration, perfumeCountOf, pickCartSuggestions, pickCuratedProducts, pickHomeShelf } from './curatedProducts.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const read = (...parts) => stripComments(readFileSync(join(root, ...parts), 'utf8'));

const p = (slug, featured) => ({ slug, featured });
const catalog = [p('a', false), p('b', true), p('c', false), p('d', true), p('e', true), p('f', false), p('g', true), p('h', true), p('i', true), p('j', true)];

// --- 1. The flag is the curation --------------------------------------------------------------------
assert.deepEqual(pickCuratedProducts(catalog, 4).map((x) => x.slug), ['b', 'd', 'e', 'g'], 'flagged products, in catalogue order, capped');
assert.deepEqual(pickCuratedProducts(catalog, 6).map((x) => x.slug), ['b', 'd', 'e', 'g', 'h', 'i'], 'the cap is the cap');
assert.deepEqual(pickCuratedProducts(catalog, 100).map((x) => x.slug), ['b', 'd', 'e', 'g', 'h', 'i', 'j'], 'never more than are flagged');
assert.ok(pickCuratedProducts(catalog, 4).every((x) => x.featured === true), 'an unflagged product must not appear while flagged ones exist');

// --- 2. Nothing flagged: never an empty home, but honestly not a curation ---------------------------------
const none = catalog.map((x) => ({ ...x, featured: false }));
assert.deepEqual(pickCuratedProducts(none, 4).map((x) => x.slug), ['a', 'b', 'c', 'd'], 'fall back to the first N so the home is never empty');
assert.equal(hasCuration(none), false, 'and say so');
assert.equal(hasCuration(catalog), true);

// --- 3. Only a literal true counts ------------------------------------------------------------------------
const loose = [{ slug: 'x', featured: 'yes' }, { slug: 'y', featured: 1 }, { slug: 'z', featured: true }];
assert.deepEqual(pickCuratedProducts(loose, 3).map((x) => x.slug), ['z'], 'the mapper hands a boolean; anything else is not a flag');

// --- 4. Edges ----------------------------------------------------------------------------------------------
assert.deepEqual(pickCuratedProducts([], 4), []);
assert.deepEqual(pickCuratedProducts(undefined, 4), []);
assert.deepEqual(pickCuratedProducts(catalog, 0), [], 'a cap of zero shows nothing');
assert.deepEqual(pickCuratedProducts(catalog, 'abc'), [], 'garbage cap shows nothing rather than everything');
assert.ok(CURATED_LIMIT_DESKTOP >= 4 && CURATED_LIMIT_DESKTOP <= 6, 'desktop shows a curation, not the catalogue');

// --- 5. The mapper carries the real flag, not a forced one -------------------------------------------------
const mapper = read('data', 'publicStorefront.js');
assert.match(mapper, /featured: Boolean\(product\.featured\),/, 'featured must be the flag as set in Studio');
assert.doesNotMatch(mapper, /index < 3/, 'the first three must not be forced to featured — that is what made the flag meaningless');

// --- 6. Both homes use the picker, with their own caps -------------------------------------------------------
const home = read('pages', 'HomePage.jsx');
assert.match(home, /pickCuratedProducts\(publicCatalog, CURATED_LIMIT_DESKTOP\)/, 'desktop home must curate by the flag');
assert.doesNotMatch(home, /publicCatalog\.slice\(0, 8\)/, 'and not take the first eight');
// The phone home retired with the phone storefront (2026-10-31); one home, one cap.

// --- 7. The hero is Dekito's own words, signed (11 Dec 2026) -------------------------------------------------
// Until then it carried a member-price line and a sign-in button; under a personal thank-you they read as a
// form ("terlalu kaku"). The reason to buy here is the "Pesan langsung" section (WhyBuyDirect), the account
// is in the header.
assert.match(home, /\{t\('home\.ngThanks'\)\}[\s\S]{0,120}\{t\('home\.ngSignature'\)\}/, 'the hero carries his thank-you and signature');
assert.match(MESSAGES.id['home.ngLead'], /Saya meracik tiap botol dengan tangan, dalam small batch\./, 'his words, as he wrote them');
assert.match(MESSAGES.id['home.ngThanks'], /^Terima kasih telah mengikuti perjalanan saya\.$/);
assert.match(home, /<WhyBuyDirect \/>/, 'the reason to buy here is still on the page');
assert.match(home, /\{t\('home\.seeCollection'\)\}/, 'the original CTA stays — the reason is added, not swapped in');

// --- 8. The home shows bottles (Dekito, 26 Nov 2026) --------------------------------------------------------
// "Jangan Maskumambang yang jadi poin utamanya" — a label card at Rp999.000 with two left led the home — and
// "foto produknya belum banyak di home". He chose: featured chosen automatically, a grid of eight, see all.
const photo = (slug) => `https://www.solivagantscent.com/brand/products/${slug}/1-depan.webp`;
const bottle = (slug, extra = {}) => ({ slug, featured: false, stock: 5, category: 'Floral', imageUrl: photo(slug), ...extra });
const shelfCatalog = [
  bottle('patchouli', { stock: 9 }),
  bottle('maskumambang', { featured: true, stock: 2, imageUrl: 'https://x.supabase.co/storage/v1/object/public/label-card.webp' }),
  bottle('ayang', { featured: true, stock: 1 }),
  bottle('jason', { featured: true, stock: 1 }),
  bottle('sold-out', { featured: true, stock: 0 }),
  bottle('set', { category: 'Discovery Set', stock: 50 }),
  ...Array.from({ length: 10 }, (_, i) => bottle(`b${i}`)),
];
assert.equal(hasBottlePhoto(shelfCatalog[0]), true);
assert.equal(hasBottlePhoto(shelfCatalog[1]), false, 'a label card in storage is not a bottle photo');
const shelf = pickHomeShelf({ curated: pickCuratedProducts(shelfCatalog, CURATED_LIMIT_DESKTOP), catalog: shelfCatalog });
assert.equal(FEATURED_MIN_STOCK, 3);
assert.equal(shelf.featured.slug, 'patchouli',
  'featured: the first flagged bottle with a photo and at least FEATURED_MIN_STOCK — none here — else the first such bottle in the catalogue');
assert.deepEqual(shelf.grid.slice(0, 2).map((x) => x.slug), ['ayang', 'jason'], 'flagged bottles with a photo lead the grid');
assert.equal(shelf.grid.length, HOME_GRID_LIMIT, 'eight in the grid');
for (const slug of ['maskumambang', 'sold-out', 'set', 'patchouli']) {
  assert.ok(!shelf.grid.some((x) => x.slug === slug), `${slug} is not in the grid (label card / sold out / a set / already featured)`);
}
// Before any bottle photo exists the home falls back to the curation, so it is never empty because of this.
const bare = shelfCatalog.map((x) => ({ ...x, imageUrl: '' }));
const bareShelf = pickHomeShelf({ curated: pickCuratedProducts(bare, CURATED_LIMIT_DESKTOP), catalog: bare });
assert.equal(bareShelf.featured.slug, 'maskumambang');
assert.equal(perfumeCountOf(shelfCatalog), shelfCatalog.length - 1, 'sets are not counted as perfumes');
assert.match(home, /pickHomeShelf\(\{/, 'the home takes its featured bottle and grid from pickHomeShelf');
assert.match(home, /\{t\('home\.seeAllCount', \{ count: perfumeCount \}\)\}/, 'and ends on "Lihat semua N parfum"');
assert.match(MESSAGES.id['home.seeAllCount'], /^Lihat semua \{count\} parfum$/);

// The carts suggest photographed perfumes first, and still fill from the rest when there are too few.
const card = (slug) => ({ slug, imageUrl: '' });
const shot = (slug) => ({ slug, imageUrl: `/brand/products/${slug}/1.webp` });
const box = (slug) => ({ slug, category: 'Discovery Set', imageUrl: `/brand/products/${slug}/1.webp` });
assert.deepEqual(pickCartSuggestions([card('eldf'), box('set-iv'), shot('la-rose'), card('chypre'), shot('l-iris'), shot('sudra')]).map((x) => x.slug), ['la-rose', 'l-iris', 'sudra', 'eldf']);
assert.deepEqual(pickCartSuggestions([card('a'), box('b')]).map((x) => x.slug), ['a', 'b'], 'a short list still fills');
for (const cart of ['CartPage.jsx', 'InternationalCartPage.jsx']) {
  assert.match(read('pages', cart), /pickCartSuggestions\(/, `${cart} picks its suggestions with pickCartSuggestions`);
}

console.log('curatedProducts selfcheck OK (the featured flag decides the home; the hero says why to buy here)');
