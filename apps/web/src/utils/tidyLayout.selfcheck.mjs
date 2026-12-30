// `node src/utils/tidyLayout.selfcheck.mjs` — the tidiness pass Dekito asked for (30 Dec 2026, "kerjain semua"):
// prices in a card row line up, dotted label lists never leave a dot at a line end, the filter row reads in a
// fixed order, the footer columns are balanced, and the hero ring stays clear of the eyebrow on a phone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { catalogCategoryPills } from './productBadge.js';

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');

// 1. Families first in one order, then Limited / Discovery Set — whatever order the catalogue arrives in.
assert.deepEqual(
  catalogCategoryPills([{ category: 'Woody' }, { category: 'Limited' }, { category: 'Discovery Set' }, { category: 'Floral' }, { category: 'Musk' }]),
  ['All', 'Floral', 'Woody', 'Musk', 'Limited', 'Discovery Set'],
);

// 2. The price is pushed to the card's foot, and the Home card fills its grid row.
const home = read('../pages/HomePage.jsx');
const catalog = read('../pages/CatalogPage.jsx');
assert.match(home, /className="mt-auto flex flex-col gap-1 text-\[15px\]">\s*\{\(product\.price/, 'Home card price is not pushed to the foot of the card');
assert.match(catalog, /className="mt-auto flex flex-col gap-1 text-\[15px\]">\s*<CardPrice/, 'catalogue card price is not pushed to the foot of the card');
const css = read('../styles/naskah.css');
assert.match(css, /\.ng-card \{[^}]*height: 100%;/, '.ng-card no longer fills its grid row, so mt-auto aligns nothing');

// 3. Dotted lists go through DotList (each item nowrap, its dot in front of it).
assert.match(home, /<DotList items=\{familyLine\(product\)\} \/>/);
assert.match(home, /<DotList items=\{t\(mood\.shortKey\)\} \/>/);
assert.match(catalog, /<DotList items=\{cardLabels\(product\)\} \/>/);
assert.match(read('../components/storefront/DotList.jsx'), /whitespace-nowrap">\{index \? '· ' : null\}\{item\}/);

// 4. Footer: no column more than two links longer than the other.
const footer = read('../components/storefront/StorefrontFooter.jsx');
const columns = [...footer.matchAll(/links: \[([\s\S]*?)\n {4}\]/g)].map((m) => (m[1].match(/labelKey:/g) || []).length);
assert.equal(columns.length, 2, 'could not read the two footer columns — update this guard');
// The info column also carries WhatsApp and Instagram (two more links rendered after its list).
assert.ok(Math.abs(columns[0] - (columns[1] + 2)) <= 2, `footer columns lopsided: ${columns[0]} vs ${columns[1]} + 2`);

// 5. On a phone the ring ends above the eyebrow (hero padding-top 120px).
const phoneRing = css.match(/\.ng-ring \{\s*top: (\d+)px;\s*right: 12px;\s*width: (\d+)px;/);
assert.ok(phoneRing && Number(phoneRing[1]) + Number(phoneRing[2]) < 120, 'the phone ring reaches the eyebrow line again');

// 6. Second pass (30 Dec 2026, "atur lau aje"): the empty cart's two buttons stack at one width on a phone,
// and the Bespoke steps sit in two columns there instead of a ragged wrap.
assert.match(read('../pages/CartPage.jsx'), /<div className="grid gap-3\.5 sm:flex">\s*<Link to="\/catalog"/, 'empty-cart buttons ragged again');
assert.match(read('../pages/BespokePage.jsx'), /<ol className="ng-mono[^"]*\bgrid list-none grid-cols-2\b[^"]*sm:flex/, 'Bespoke steps wrap raggedly again');

console.log('tidyLayout: ok');
