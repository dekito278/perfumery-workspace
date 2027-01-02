// `node src/utils/priceFollowsTheDestination.selfcheck.mjs`
//
// Dekito asked, 2026-10-05, whether the gap between the Indonesian price and the international one is
// defensible. It is — US$76 for a 30 ml artisan bottle is unremarkable in the markets it is sold into,
// and the tier is a flat 3,51x across all nineteen bottles, which makes it a rule rather than a judgement
// about each buyer. What was NOT defensible was the mechanism and the omission:
//
//   the MECHANISM — the price followed `detectShippingRegion()`, the browser's clock and language list.
//     That is a guess about WHO IS READING. Two readers in the same city could be charged differently for
//     the same parcel because one of them had an English browser.
//   the OMISSION — the buyer saw US$80 with no shipping at all, and learned about US$140 in a WhatsApp
//     reply, after they had already decided. A total that nearly triples after the fact is the same
//     bait-and-switch the English shop's missing cart was built to remove, pointing the other way.
//
// Dekito's decisions: 5 Oct — price by DESTINATION, show the whole total, say why the gap exists. 6 Oct — ONE
// bottle price everywhere (the 2.2x Southeast Asia split retired), and shipping derived from the
// carrier's sheet less a fixed support, so the neighbours still pay the least in total by paying the
// least to ship to. This chain holds all of it by RUNNING the real code rather than by reading it.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { USD_PRICE_RATE, USD_PRICE_STEP, usdPriceFor } from './usdPrice.js';
import { MESSAGES } from '../i18n/messages.js';
import { DISCOVERY_SET_CATEGORY, isDiscoverySet, parcelBottlesFor, setSizeLabel } from './discoverySet.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// Comments first, every time. A text check that forgets this fails on the sentence explaining why the
// old promise was removed, quoted in the file that removed it.
const stripComments = (source) => source
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const readRaw = (...parts) => readFileSync(join(root, ...parts), 'utf8');
const read = (...parts) => stripComments(readRaw(...parts));
const asJs = (value) => JSON.stringify(value);

/**
 * Strip a browser module's `@/` imports and RUN it with its collaborators injected. Import blocks span
 * several lines, so they are dropped by RANGE — a filter on lines starting with `import` leaves the
 * closing brace of a multi-line block behind and the lift fails to parse.
 */
const withoutImports = (source) => source.replace(/^import[\s\S]*?from '[^']+';$/gm, '');
const inline = (...parts) => withoutImports(readRaw(...parts)).replace(/^export /gm, '');
const run = (source) => import(`data:text/javascript;base64,${Buffer.from(source, 'utf8').toString('base64')}`);

// The REAL carrier sheets, the REAL rule, in one module.
const rates = await run(`
${inline('data', 'exportZones.js')}
${inline('data', 'exportRates.js')}
${inline('data', 'internationalShippingRates.js')}
${inline('utils', 'exportShippingPolicy.js')}
${inline('utils', 'internationalShippingPrice.js')}
export { quoteInternationalShippingPrice, SHIPPING_RATE_REGIONS, SHIPPING_RATE_MAX_BOTTLES, EXPORT_ZONE_BY_COUNTRY, NON_ISO_NAMES, freeShippingGapUsd, normalizeExportShippingPolicy };
`);
const { quoteInternationalShippingPrice, SHIPPING_RATE_REGIONS, SHIPPING_RATE_MAX_BOTTLES, EXPORT_ZONE_BY_COUNTRY, NON_ISO_NAMES } = rates;

// --- 1. THE SPLIT IS GONE, AND ITS ABSENCE IS THE RULE ----------------------------------------------
// From 19 Sep to 6 Oct 2026 the neighbours paid 2.2x retail and everyone else the hand-set price, decided
// first by the browser's clock and then by the picked destination. Dekito retired it: with the carrier's
// cost beside the numbers, the lower bottle price left almost nothing above Indonesian retail once the
// parcel was paid for, and the thing it was for — a total that does not frighten Kuala Lumpur — is done
// by the shipping line now. So the module must not export the split, and the price must not read a
// region even if one is passed: a caller still handing in `region: 'asia'` must get the same price.
const regionModule = await run(withoutImports(readRaw('utils', 'shippingRegion.js')));
for (const retired of ['ASIA_MULTIPLIER', 'ASIA_TIME_ZONES', 'shippingRegionForTimeZone', 'shippingRegionForCountry',
  'isAsiaCountry', 'detectShippingRegion', 'readShippingRegionFromUrl']) {
  assert.equal(regionModule[retired], undefined,
    `${retired} is back — the Asia split was retired on 2026-10-06 and a helper that lingers gets called again`);
}
const { internationalPriceFor } = regionModule;
const line = { tierPrices: { overseas: 1260000 }, linePrice: 359000 };
assert.equal(internationalPriceFor(line), 1260000, 'the international price is the one Dekito set by hand');
assert.equal(internationalPriceFor({ ...line, region: 'asia' }), 1260000,
  'and a region, if anyone still passes one, changes nothing — one bottle price everywhere');
assert.equal(internationalPriceFor({ tierPrices: {}, linePrice: 359000 }), null, 'no export price set is null, not a guess');
assert.equal(internationalPriceFor({ tierPrices: { overseas: 300000 }, linePrice: 359000 }), null,
  'an "export price" below retail is a data-entry slip, not a discount');
// The hooks must not resolve a region either — there is nothing left to resolve.
assert.ok(!readRaw('hooks', 'useOverseasPrice.js').includes('useShippingRegion'),
  'useOverseasPrice still asks which region the reader is in');
assert.doesNotMatch(read('components', 'storefront', 'InternationalPrice.jsx'), /priceNoteAsia/,
  'the headline still has a Southeast Asia sentence to choose');
assert.equal(MESSAGES.en['intl.priceNoteAsia'], undefined, 'and the Southeast Asia sentence itself is gone from the catalogue');
console.log('  the Asia split is retired: no exported helper, no region in the price, no sentence for it');

// --- 2. EVERY COUNTRY THE PICKER OFFERS CAN ACTUALLY BE QUOTED --------------------------------------
// A picker that lists a country and then answers "on request" for it is a form that wastes the one
// question it asked. Every listed country, at every bottle count the picker offers, must come back with
// a number — run through the REAL quote function, not a description of it.
const destination = await run(`
const SHIPPING_RATE_REGIONS = ${asJs(SHIPPING_RATE_REGIONS)};
const NON_ISO_NAMES = ${asJs(NON_ISO_NAMES)};
${inline('utils', 'shippingDestination.js').replace(/^const SHIPPING_RATE_REGIONS[^\n]*\n/m, '')}
export { destinationOptions, DESTINATION_OTHER, isValidDestination, CARD_COUNTRIES, countryNameFor };
`);
const { destinationOptions, DESTINATION_OTHER, isValidDestination, CARD_COUNTRIES, countryNameFor } = destination;

const offered = destinationOptions('en').flatMap((group) => group.countries.map((item) => item.code));
assert.ok(offered.length >= 200,
  `the picker offers ${offered.length} destinations — the carrier sheet names ${Object.keys(EXPORT_ZONE_BY_COUNTRY).length}, and the picker used to offer 57`);
for (const code of offered) assert.ok(CARD_COUNTRIES.includes(code), `${code} is offered but is not on the carrier sheet`);
// Only destinations with a PLACE for a name. "Intl returned something" is not the same test: XB is the
// carrier's code for Bonaire and CLDR's code for a pseudo-locale, so Intl answers 'Pseudo-Bidi' — a
// name, just not a place — and the weaker test shipped it live, between Burundi and Réunion, in both
// languages. The sheet's own names are read first now, so this asks both halves of the question.
const names = new Intl.DisplayNames(['en'], { type: 'region' });
for (const code of offered) {
  for (const locale of ['en', 'id']) {
    const name = countryNameFor(code, locale);
    assert.ok(name && name !== code,
      `${code} is offered in ${locale} with no name — the picker must leave such codes to "another country"`);
    assert.doesNotMatch(name, /pseudo/i,
      `${code} is offered as "${name}" in ${locale}: that is a CLDR pseudo-locale, not a place. Its name belongs in NON_ISO_NAMES on the zone sheet`);
  }
}
// The eight codes the sheet names itself are all offered, and none of them is left to Intl.
for (const code of Object.keys(NON_ISO_NAMES)) {
  assert.ok(offered.includes(code), `${code} is on the carrier sheet and has a name, so the picker must offer it`);
  assert.equal(countryNameFor(code, 'en'), NON_ISO_NAMES[code],
    `${code} must be named by the zone sheet, not by Intl`);
}
// And the trap itself, so this check cannot quietly stop meaning anything: Intl must still be answering
// 'Pseudo-Bidi' for XB. If a browser ever stops, the rule above is simply no longer load-bearing.
assert.match(names.of('XB'), /pseudo/i,
  'Intl no longer answers a pseudo-locale name for XB, so the trap this check guards has changed shape');
let quoted = 0;
for (const code of offered) {
  for (let bottles = 1; bottles <= SHIPPING_RATE_MAX_BOTTLES; bottles += 1) {
    const quote = quoteInternationalShippingPrice({ countryCode: code, bottles });
    assert.ok(quote?.usd > 0, `the picker offers ${code} but the rule cannot quote ${bottles} bottle(s) to it`);
    quoted += 1;
  }
}
console.log(`  ${offered.length} destinations x ${SHIPPING_RATE_MAX_BOTTLES} bottle counts = ${quoted} quotes, none on request`);

// "Somewhere else" is a real choice and must behave like one.
assert.ok(isValidDestination(DESTINATION_OTHER), 'the picker must accept "another country" as a choice');
assert.equal(quoteInternationalShippingPrice({ countryCode: DESTINATION_OTHER, bottles: 1 })?.usd, null,
  '"another country" must be quoted on request, never at a listed zone\'s price');

// --- 3. THE TOTAL IS THE SUM OF THE LINES THE BUYER WAS SHOWN --------------------------------------
// Three numbers on screen and a fourth in the WhatsApp draft. They have drifted before (#362, and the
// Studio summary that said Rp 180.000 while the order billed Rp 2.227.500). So the arithmetic is RUN.
globalThis.__fx = { country: '', bottles: 1 };
globalThis.__quote = quoteInternationalShippingPrice;
globalThis.__policy = { freeShippingGapUsd: rates.freeShippingGapUsd, normalizeExportShippingPolicy: rates.normalizeExportShippingPolicy };
const quoteHook = await run(`
const useShippingDestination = () => ({
  country: globalThis.__fx.country, bottles: globalThis.__fx.bottles, setCountry() {}, setBottles() {},
});
const MESSAGES_EN = ${asJs(MESSAGES.en)};
const useTranslate = () => ({
  t: (key, vars) => String(MESSAGES_EN[key] ?? key).replace(/\\{(\\w+)\\}/g, (whole, name) => (
    vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole)),
  region: 'en',
});
const USD_PRICE_RATE = ${asJs(USD_PRICE_RATE)};
const USD_PRICE_STEP = ${asJs(USD_PRICE_STEP)};
const usdPriceFor = ${usdPriceFor.toString()};
const countryNameFor = (code) => String(code || '');
const quoteInternationalShippingPrice = (...args) => globalThis.__quote(...args);
const { freeShippingGapUsd, normalizeExportShippingPolicy } = globalThis.__policy;
const DESTINATION_OTHER = ${asJs(DESTINATION_OTHER)};
const SHIPPING_RATE_BOTTLE_SIZE_ML = 30;
// The cart hook asks the policy service for the two numbers Dekito can edit. The service is a cache
// and a database read, neither of which belongs in this harness — but what it falls back to is the
// shipped default, which is what the shop charges until Dekito changes the row. Passing undefined gets
// the same answer through normalizeExportShippingPolicy, so the harness states nothing of its own. The
// hook that loads the row (useExportShippingPolicy) reads the same function, so it gets the same answer.
const getExportShippingPolicy = () => globalThis.__fx.policy;
const loadExportShippingPolicy = () => {};
const subscribeExportShippingPolicy = () => () => {};
const useEffect = () => {};
const useSyncExternalStore = (subscribe, getSnapshot) => getSnapshot();
// Discovery sets ride with bottles (18 Nov 2026); the real rule, run as-is.
const isDiscoverySet = ${isDiscoverySet.toString()};
const DISCOVERY_SET_CATEGORY = ${asJs(DISCOVERY_SET_CATEGORY)};
const parcelBottlesFor = ${parcelBottlesFor.toString()};
const setSizeLabel = ${setSizeLabel.toString()};
${withoutImports(readRaw('hooks', 'useInternationalQuote.js'))}
`);
const { useInternationalQuote, internationalQuoteFor } = quoteHook;
// The real English catalogue, so a worded value in a draft is what a buyer actually reads.
const tEn = (key, vars) => String(MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (whole, name) => (
  vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole));
const ask = ({ country = '', bottles = 1, price = 1260000, size = '30 ml', policy }) => {
  globalThis.__fx = { country, bottles, policy };
  return useInternationalQuote({ price, product: { size }, variant: { size } });
};

// Jason Voorhees, measured in production 2026-10-05: retail Rp 359.000, export Rp 1.260.000 -> US$80.
{
  const europe = ask({ country: 'DE', bottles: 1 });
  assert.equal(europe.goodsUsd, 80, 'the bottle price must be the published export price in dollars');
  assert.equal(europe.shippingUsd, 175, "and the shipping must be Europe's region fee (2 Jan 2027)");
  assert.equal(europe.shippingCostUsd, 175, 'with the carrier cost still known (2027 sheet)');
  assert.equal(europe.shippingSupportUsd, 0, 'and nothing left for the shop to carry');
  assert.equal(europe.freeShippingGap, null, 'free shipping is off: no gap to promise');
  assert.equal(ask({ country: 'DE', bottles: 1, policy: { freeFromUsd: 500 } }).freeShippingGap, 420,
    'with a threshold back on, US$80 of perfume is US$420 from free shipping');
  assert.equal(europe.totalUsd, 255, 'the total must be the sum of the two lines above it');
  assert.equal(europe.onRequest, null, 'a settled total must not also claim to be on request');
  // Dekito's ask, 2026-10-06: the buyer arrives on WhatsApp already knowing when it lands. The estimate
  // is a table per zone and a promise, so it must be present, in working days, and WIDER for zone 8
  // than for the neighbours — an estimate that does not grow with distance is a number, not an estimate.
  assert.deepEqual(europe.transitDays, [5, 10], 'Germany (zone 7) ships in the Europe range — widened on purpose, see the table');
  assert.match(europe.eta, /^5–10/, 'and the worded estimate starts with that range');
  assert.equal(europe.draft.vars.eta, europe.eta, 'the draft carries the same estimate the page shows');
  const near = ask({ country: 'SG', bottles: 1 }); const far = ask({ country: 'BR', bottles: 1 });
  assert.ok(near.transitDays[1] < far.transitDays[0], 'Singapore must arrive before Brazil even on its slowest day');
}
// The same bottle, the neighbours: the SAME bottle price, and since 2 Jan 2027 each its own REGION's
// shipping — Berlin's parcel costs DHL more, so Berlin pays more, and the shop carries neither.
{
  const asia = ask({ country: 'MY', bottles: 1 });
  const europe = ask({ country: 'DE', bottles: 1 });
  assert.equal(asia.goodsUsd, europe.goodsUsd, 'one bottle price everywhere — the 2.2x split is retired');
  assert.ok(asia.shippingUsd < europe.shippingUsd, 'the far parcel pays more shipping');
  assert.equal(asia.shippingSupportUsd + europe.shippingSupportUsd, 0, 'and the shop carries neither');
}
// Two bottles, one shipment, one fee; free once the perfume reaches a threshold, when one is set.
{
  const one = ask({ country: 'US', bottles: 1 });
  const two = ask({ country: 'US', bottles: 2 });
  assert.equal(one.shippingCostUsd, two.shippingCostUsd, 'one and two bottles are the same one-kilo parcel');
  assert.equal(one.shippingUsd, 145, 'the US fee for one bottle');
  assert.equal(two.shippingUsd, 145, 'and the same for two');
  assert.ok(ask({ country: 'US', bottles: 6, price: 1650000 }).shippingUsd > 0, 'free shipping is off by default');
  const free = ask({ country: 'US', bottles: 7, price: 1260000, policy: { freeFromUsd: 500 } });
  assert.equal(free.goodsUsd, 560);
  assert.equal(free.shippingUsd, 0, 'US$560 ships free, past the bottle cap too');
  const six = ask({ country: 'US', bottles: 6, price: 1650000, policy: { freeFromUsd: 500 } });
  assert.equal(six.goodsUsd, 600);
  assert.equal(six.shippingUsd, 0, 'US$600 of perfume ships free');
  assert.equal(six.shippingFree, true);
  assert.equal(six.draft.vars.shipping, 'Free', 'and the WhatsApp order says so');
  assert.equal(six.freeShippingGap, null, 'with no gap left to mention');
  assert.equal(two.goodsUsd, one.goodsUsd * 2, 'while the bottles themselves multiply');
  assert.equal(two.totalUsd, two.goodsUsd + two.shippingUsd, 'and the total must still be the sum');
}
// Past the rule, each limit named SEPARATELY.
{
  const unanswered = ask({ country: '', bottles: 1 });
  assert.equal(unanswered.onRequest, 'country', 'an unanswered picker is a question, not a dead end');
  assert.equal(unanswered.totalUsd, null, 'and it must not print a total it cannot know');
  assert.equal(ask({ country: DESTINATION_OTHER, bottles: 1 }).onRequest, 'destination',
    'a destination the sheet does not name must say so, not blame the bottle count');
  assert.equal(ask({ country: 'DE', bottles: SHIPPING_RATE_MAX_BOTTLES + 1, price: 500000 }).onRequest, 'bottles',
    'past the last bracket, under the free threshold, the reason is the quantity');
  assert.equal(ask({ country: 'DE', bottles: SHIPPING_RATE_MAX_BOTTLES + 1, policy: { freeFromUsd: 500 } }).shippingUsd, 0,
    'and past it with US$560 of perfume the parcel is simply free');
  // THE SIZE THE RULE WAS WRITTEN FOR. Every bottle in the shop is 30 ml today, which is why this rule
  // would otherwise be invisible: a 50 ml added next month would be quoted 30 ml freight as a published
  // promise rather than a figure Dekito reads with both tables in view.
  assert.equal(ask({ country: 'DE', bottles: 1, size: '50 ml' }).onRequest, 'size',
    'a bottle the rule was not written for must be quoted on request, not at the 30 ml rate');
  assert.equal(ask({ country: 'DE', bottles: 1, size: '50 ml' }).shippingUsd, null, 'and must carry no freight figure at all');
  // The ORDER of the reasons: with no country AND an off-card size, the useful answer is the size,
  // because picking a country cannot fix a bottle the rule was never written for.
  assert.equal(ask({ country: '', bottles: 1, size: '50 ml' }).onRequest, 'size',
    'with no country AND an off-card size, the reason must be the one the buyer cannot resolve themselves');
}

// --- 4. THE DRAFT CARRIES THE NUMBER THE BUYER WAS SHOWN ------------------------------------------
{
  const settled = ask({ country: 'DE', bottles: 2 });
  assert.equal(settled.draft?.key, 'export.waDraftQuote', 'a settled total must travel as the quote line');
  assert.equal(settled.draft.vars.total, `US$${settled.totalUsd}`, 'and the total in the message must be the total on the screen');
  assert.equal(settled.draft.vars.shipping, `US$${settled.shippingUsd}`);
  assert.equal(settled.draft.vars.goods, `US$${settled.goodsUsd}`);
  assert.equal(ask({ country: 'DE', bottles: 7, price: 500000 }).draft?.key, 'export.waDraftDestination',
    'a known destination with no rate must still name the destination — that is half the question answered');
  assert.equal(ask({ country: '', bottles: 1 }).draft, null,
    'and with nothing chosen there is no quote to send, so the caller\'s own price line stands');
  assert.equal(ask({ country: '', bottles: 1 }).eta, '', 'and no arrival estimate either — there is no parcel to estimate');
  assert.equal(ask({ country: DESTINATION_OTHER, bottles: 1 }).eta, '', 'nor for a destination the sheet does not name');
}

// --- 5. EVERY SURFACE THAT SENDS AN ORDER CARRIES THE TOTAL AND IS GATED ON A DESTINATION --------
// DERIVED by walking the tree. Since 2026-10-06 the ORDER lives in the English cart (two pages, phone
// and desktop) and the product page's WhatsApp button is an enquiry again. The enquiry may go out
// without a destination — it is a question — but it must still carry the settled quote when there is
// one. The order may NOT go out without a destination: the whole point of the basket is that the
// message arrives complete.
{
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.(jsx?|mjs)$/.test(entry.name) ? [full] : [];
  });
  const enquiries = []; const orders = [];
  for (const full of walk(root)) {
    if (full.endsWith('overseasEnquiry.js') || full.includes('.selfcheck.')) continue;
    const source = stripComments(readFileSync(full, 'utf8'));
    const name = full.slice(root.length + 1);
    for (const call of (source.match(/buildOverseasDraft\(\{[\s\S]*?\}\)/g) || [])) enquiries.push({ name, call });
    for (const call of (source.match(/buildInternationalCartDraft\(\{[\s\S]*?\}\)/g) || [])) orders.push({ name, call, source });
  }
  console.log(`  enquiry drafts: ${enquiries.map((e) => e.name).join(', ')} | order drafts: ${orders.map((o) => o.name).join(', ')}`);
  assert.ok(enquiries.length >= 1, 'the product page no longer opens an enquiry at all');
  for (const { name, call } of enquiries) assert.match(call, /quote:/, `${name} sends an enquiry without the settled quote`);
  // Floor lowered when the phone storefront retired (2026-10-31): every screen counted here had a phone twin.
  assert.ok(orders.length >= 1, `fewer than two order surfaces (${orders.length}) — the phone and desktop carts are the two`);
  for (const { name, call, source } of orders) {
    assert.match(call, /quote:/, `${name} sends an order without the quote`);
    assert.match(source, /\bneedsDestination\b/, `${name} does not read whether a destination has been chosen`);
    assert.match(source, /onClick=\{needsDestination \? focusDestinationPicker : undefined\}/,
      `${name} opens WhatsApp before a destination is chosen — the buyer leaves without the shipping`);
    assert.match(source, /'intlQuote\.pickFirst'/, `${name} does not tell the buyer to pick a country first`);
  }
}
// The gate itself, RUN: shut only while nothing is picked, and only when there is a price to quote.
{
  assert.equal(ask({ country: '', bottles: 1 }).needsDestination, true, 'no destination yet: the gate is shut');
  assert.equal(ask({ country: 'DE', bottles: 1 }).needsDestination, false, 'a destination chosen: the gate opens');
  assert.equal(ask({ country: DESTINATION_OTHER, bottles: 1 }).needsDestination, false, '"another country" is an answer and opens it too');
  assert.equal(ask({ country: '', bottles: 1, price: 0 }).needsDestination, false, 'with no export price there is nothing to gate');
  assert.ok(MESSAGES.en['intlQuote.pickFirst'] && MESSAGES.id['intlQuote.pickFirst'], 'the gate needs its label in both shops');
}
// And the picker has the STABLE id the gate points at — a useId one changes between renders.
assert.match(read('components', 'storefront', 'InternationalShippingQuote.jsx'), /const countryId = DESTINATION_PICKER_ID;/,
  'the country picker must carry the id the order buttons send a buyer to');

// --- 5b. THE ORDER BUTTON IS NEVER DEAD ------------------------------------------------------------
// Found by running the core over every state a basket can be in, 2026-10-06. It used to require a SETTLED
// total before it would build a draft, so three states left a button that did nothing at all when pressed:
// seven bottles, a line with no export price, and — worst — "another country", the one option that
// describes a destination the carrier sheet does not list, chosen by exactly the buyer whose parcel has to
// be quoted by hand. There is always something to say: the basket, and the destination when one is picked.
{
  const states = [
    ['a settled basket', { country: 'DE', bottles: 2, goodsUsd: 160 }],
    ['more bottles than the rule prices', { country: 'DE', bottles: SHIPPING_RATE_MAX_BOTTLES + 1, goodsUsd: 350 }],
    ['more bottles, free by the threshold', { country: 'DE', bottles: SHIPPING_RATE_MAX_BOTTLES + 1, goodsUsd: 560 }],
    ['a line with no export price', { country: 'DE', bottles: 2, goodsUsd: null }],
    ['a destination the sheet does not list', { country: DESTINATION_OTHER, bottles: 1, goodsUsd: 80 }],
    ['a size the rule was not written for', { country: 'DE', bottles: 1, goodsUsd: 80, onTheCard: false }],
    ['nothing chosen yet', { country: '', bottles: 1, goodsUsd: 80 }],
    ['nothing chosen, nothing priced', { country: '', bottles: 2, goodsUsd: null }],
  ];
  for (const [label, args] of states) {
    const r = internationalQuoteFor({ onTheCard: true, hasOrder: true, t: tEn, region: 'en', ...args });
    assert.ok(r.draftVars || r.needsDestination,
      `${label}: the order button would open nothing and point nowhere — a buyer presses it and the page does not move`);
    if (r.draftVars) {
      assert.ok(r.draftVars.destination, `${label}: a draft goes out naming no destination at all`);
    }
  }
  // "Another country" NAMES itself rather than resolving to an empty string, which is what made its draft
  // vanish: the draft was built only when `destination` was truthy.
  const other = internationalQuoteFor({ country: DESTINATION_OTHER, bottles: 1, goodsUsd: 80, hasOrder: true, t: tEn, region: 'en' });
  assert.equal(other.destination, MESSAGES.en['intlQuote.otherCountry'],
    '"another country" must name itself in the message, or its draft disappears');
  assert.equal(other.settled, false, 'and it must not claim a settled total');
  // An empty basket is the one case with no button at all, and that is not the same as a dead one.
  assert.equal(internationalQuoteFor({ country: '', bottles: 1, goodsUsd: null, hasOrder: false, t: tEn, region: 'en' }).needsDestination,
    false, 'an empty basket needs no destination');
}

// --- 5c. AND BOTH ENGLISH CARTS SAY WHEN A LINE CANNOT BE FULFILLED ---------------------------------
// The domestic cart has warned about lines that left the catalogue or ran out of stock since audit round
// 9; the English cart, written on 2026-10-06, did not — and three bottles were out of stock in the shop
// the day it shipped. A buyer whose basket cannot be filled would have sent Dekito an order for it.
for (const page of [['pages', 'InternationalCartPage.jsx']]) {
  const source = read(...page);
  const name = page.join('/');
  assert.match(source, /lines\.filter\(\(line\) => line\.unavailable \|\| line\.outOfStock\)/,
    `${name} never looks at whether its lines can still be fulfilled`);
  assert.match(source, /t\('cart\.intl\.unavailable', \{ names:/, `${name} finds unfulfillable lines and says nothing`);
  // The button stays reachable: the warning is the protection, and blocking it would strand the buyer
  // with a basket they cannot ask about. Held so a later "fix" cannot quietly re-add the dead state.
  assert.match(source, /const canOrder = Boolean\(message\) && Boolean\(phone\);/,
    `${name} gates the order on something other than having a message and a number — that is how the dead button came back`);
}
for (const shop of ['id', 'en']) {
  assert.ok(MESSAGES[shop]['cart.intl.unavailable'], `cart.intl.unavailable is missing from the ${shop} shop`);
  assert.ok(MESSAGES[shop]['export.waCartAsk'], `export.waCartAsk is missing from the ${shop} shop`);
}

// --- 6. THE GAP IS EXPLAINED, THE RULE IS SAID, AND THE FREIGHT IS STILL NOT IN THE PRICE ---------
const quoteBlock = read('components', 'storefront', 'InternationalShippingQuote.jsx');
assert.match(quoteBlock, /t\('intlQuote\.why'\)/, 'the quote block must say what the international price covers');
assert.match(quoteBlock, /t\('intlQuote\.rule', \{ freeFrom: freeFromUsd \}\) : t\('intlQuote\.ruleOnly'\)/,
  'the quote block says the rule, with the loaded threshold — the sentence a buyer can repeat');
// Said only with a settled figure: a rule sentence over "quoted on request" is a promise about a parcel we
// have not priced.
assert.match(quoteBlock, /\{shippingUsd > 0 \? \(/, 'and only when there is a shipping figure');
for (const shop of ['id', 'en']) {
  for (const key of ['intlQuote.why', 'intlQuote.duties', 'intlQuote.rule', 'intlQuote.ruleOnly']) {
    assert.ok(MESSAGES[shop][key], `${key} is missing from the ${shop} shop`);
  }
  assert.match(MESSAGES[shop]['intlQuote.rule'], /\{freeFrom\}/, `${shop}: the rule carries the threshold, not a hard-coded one`);
  assert.doesNotMatch(MESSAGES[shop]['intlQuote.ruleOnly'], /US\$\d/, `${shop}: the rule names no figure of its own`);
  for (const [key, text] of Object.entries(MESSAGES[shop])) {
    if (!key.startsWith('intlQuote.')) continue;
    assert.doesNotMatch(String(text), /shipping is included|ongkir (sudah )?termasuk/i,
      `${shop}/${key} promises the freight is in the price, which it has not been since 2026-09-25`);
    // Free shipping exists since 10 Dec 2026, only from a perfume total, so it is never offered unconditionally.
    if (/free shipping|gratis ongkir/i.test(String(text))) {
      assert.match(String(text), /\{freeFrom\}/, `${shop}/${key} offers free shipping without its threshold`);
    }
  }
}

// --- 7. EVERY KEY THE SCREEN READS EXISTS IN BOTH SHOPS ------------------------------------------
{
  const keys = new Set();
  for (const parts of [['components', 'storefront', 'InternationalShippingQuote.jsx'], ['hooks', 'useInternationalQuote.js']]) {
    const source = read(...parts);
    for (const [, key] of source.matchAll(/t\(['"]([a-zA-Z][\w.]*)['"]/g)) keys.add(key);
    for (const [, prefix] of source.matchAll(/t\(`([\w.]+)\$\{/g)) {
      if (prefix === 'intlQuote.region.') for (const region of SHIPPING_RATE_REGIONS) keys.add(prefix + region.key);
      if (prefix === 'intlQuote.onRequest.') for (const reason of ['country', 'destination', 'bottles', 'size']) keys.add(prefix + reason);
    }
  }
  const expanded = [...keys].sort();
  console.log(`  message keys read by the quote screen: ${expanded.length}`);
  assert.ok(expanded.length >= 20, `only ${expanded.length} keys found — the sweep is broken, not the screen`);
  assert.ok(expanded.includes('intlQuote.region.rest_of_world'), 'the sixth group — zone 8 — must have a label');
  for (const key of expanded) {
    for (const shop of ['id', 'en']) assert.ok(MESSAGES[shop][key], `${key} is read by the quote screen but missing from the ${shop} shop`);
  }
}

// --- 8. A MEMBER DISCOUNT DOES NOT TRAVEL ---------------------------------------------------------
// Moved here from asiaPrice.selfcheck when the split was retired; the rule outlived it. applyTierPrices
// lowers priceNumber to the member price for a signed-in member and keeps the original as
// retailPriceNumber. The international price is built on RETAIL: reading the lowered number multiplied a
// domestic loyalty discount into an export price, so the same bottle cost US$45 to a buyer who had
// logged in and US$50 to one who had not. Dekito's decision, 2026-09-24.
{
  const exportHook = read('hooks', 'useOverseasPrice.js');
  const lineExpression = (exportHook.match(/const linePrice = Number\(([\s\S]*?)\);/) || [])[1] || '';
  assert.ok(lineExpression, 'the hook must compute one line price');
  // Order matters, not just presence: `priceNumber ?? retailPriceNumber` reads the member price first.
  const firstRetail = lineExpression.search(/retailPriceNumber/);
  const firstTierPrice = lineExpression.search(/(?<!retail)(?<!Retail)\bpriceNumber/);
  assert.ok(firstRetail >= 0 && (firstTierPrice < 0 || firstRetail < firstTierPrice),
    `retail must be read before the tier-rewritten price: ${lineExpression.replace(/\s+/g, ' ')}`);
}

console.log('priceFollowsTheDestination selfcheck OK (one bottle price everywhere, shipping from the carrier sheet less the '
  + 'support, the whole total on the page, every surface sends the same number, and the gap says why it exists)');
