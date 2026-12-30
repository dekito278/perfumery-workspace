// `node src/utils/saidOnce.selfcheck.mjs` — audit loop, 31 Dec 2026 (Dekito: "nggak ada hal-hal yang double").
// Each screen says a thing once: one chat button per need on Help, no second "enter your order number"
// heading on Track, the same card line for a bottle on Home and in the catalogue, nothing asked of an empty cart.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../pages/${file}`, import.meta.url), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const help = read('HelpPage.jsx');
const returns = help.slice(help.indexOf('id="help-returns"'), help.indexOf('id="help-bespoke"'));
assert.doesNotMatch(returns, /<AskAtelierButton/, 'Returns carries a chat button again; Contact has the same one');
const problem = help.slice(help.indexOf('id="help-problem"'), help.indexOf('id="help-returns"'));
assert.match(problem, /isInternational \? null : <AskAtelierButton/, 'abroad, Tracking and Problem show the same button twice');

const track = read('PublicTrackingPage.jsx');
assert.doesNotMatch(track, /track\.(searchEyebrow|enterNumber)/, 'Track repeats its lead as a heading before any lookup');

const home = read('HomePage.jsx');
assert.match(home, /const cardLine = \(product, region\) => taglineFor\(product, region\) \|\| shortNoteList\(/);
assert.equal((home.match(/shortNoteList\(/g) || []).length, 1, 'a Home card line bypasses cardLine (notes where the catalogue shows the tagline)');

const checkout = read('CheckoutPage.jsx');
assert.doesNotMatch(checkout, /<ShoppingBag/, 'the floating bag icon is back in the empty checkout');
assert.match(checkout, /<div className="grid gap-3\.5 sm:flex">\s*<Link to="\/catalog"/);
assert.match(read('CartPage.jsx'), /\{boughtLines\.length \? <p className="ng-lead">/);
assert.match(read('InternationalCartPage.jsx'), /\{lines\.length \? <p className="ng-lead">/);
// Round 2: Home's journal cards are material notes only (the heading says so), with no category label
// repeating it on every card; the menu lists families in the catalogue pills' order.
assert.match(home, /posts\.filter\(\(post\) => post\.category === 'material_note'\)\.slice\(0, 3\)/);
assert.doesNotMatch(home, /getJournalCategoryShopLabel\(/, 'Home prints "Catatan bahan" on every card again');
const families = readFileSync(new URL('./productBadge.js', import.meta.url), 'utf8').match(/const MAIN_FAMILIES = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((x) => x.slice(1, -1));
const menu = [...readFileSync(new URL('../data/storefront.js', import.meta.url), 'utf8').split('export const storefrontSegments')[0].matchAll(/name: '([^']+)'/g)].map((m) => m[1]);
assert.deepEqual(menu, families.filter((family) => menu.includes(family)), `menu families ${menu} not in the pills' order ${families}`);
// Round 3: one bottle in the Indonesian cart showed its price twice in one row (unit, then line total).
assert.match(read('CartPage.jsx'), /\{Number\(item\.quantity\) > 1 \? <span className="text-sm text-ng-dust">\{item\.price\}<\/span> : null\}/);
assert.match(read('InternationalCartPage.jsx'), /line\.unitUsd && line\.quantity > 1 \?/, 'the English cart shows a line total for one bottle again');
// Round 4: the checkout summary cut the vial's scent name, the total broke "Rp / 569.000" over two lines,
// and the vial picker said "A free vial" above two pickers.
assert.doesNotMatch(checkout, /className="truncate font-ng-display text-xl/, 'checkout summary names are cut again');
assert.match(checkout, /whitespace-nowrap font-ng-display text-\[34px\]/);
const picker = readFileSync(new URL('../components/storefront/FreeVialPicker.jsx', import.meta.url), 'utf8');
assert.match(picker, /slots\.length > 1 \? t\('cart\.giftCount', \{ count: slots\.length \}\) : t\('cart\.giftTitle'\)/);
// Round 5: the abroad quote named the free-shipping threshold twice when the "add US$X more" line showed.
const quote = readFileSync(new URL('../components/storefront/InternationalShippingQuote.jsx', import.meta.url), 'utf8');
assert.match(quote, /freeFromUsd && !\(totalUsd && freeShippingGap\) \? t\('intlQuote\.flat'/);
const naskah = readFileSync(new URL('../styles/naskah.css', import.meta.url), 'utf8');
assert.doesNotMatch(naskah, /\.ng-chip\[aria-current="page"\],\s*\.ng-chip\[aria-expanded="true"\]/, 'an opened wear group looks like an applied filter again');
// Round 6: the checkout summary's vial thumbnail was its name card cut to "SOLI".
assert.match(checkout, /isFreeVialLine\(item\) \? \(\s*<span className="flex h-full w-full items-center justify-center[^"]*"><Gift/);
assert.match(naskah, /\.editorial-bespoke-option-grid \{[^}]*repeat\(auto-fit,/, 'the bespoke size cards leave an empty track beside them again');
console.log('saidOnce: ok');
