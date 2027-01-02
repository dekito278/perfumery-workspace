// `node src/utils/abroadWorthIt.selfcheck.mjs`
//
// Foreign-buyer audit, 18 Nov 2026 — what made the English shop feel "not worth it", and the four things
// done about it without touching a price:
//   A. one bottle to Europe paid more shipping (US$85) than perfume (US$80), and what lowers it was said
//      only on the Help page. Now said under the total — since the flat rule (10 Dec 2026), as how much
//      more perfume makes the shipping free.
//   B. paying a stranger abroad by transfer feels risky: the total now says nothing is charged on the site.
//   C. the English home showed three Indonesian journal notes.
//   D. the English home opened on the US$160 bottle; it now leads with what can be bought, gentlest first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { orderForAbroad } from './curatedProducts.js';
import { quoteInternationalShippingPrice } from './internationalShippingPrice.js';
import { MESSAGES } from '../i18n/messages.js';

const src = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(src, ...parts), 'utf8');

// A. The fact the line rests on: the gap is exactly the perfume still to add, and reaching it frees the parcel.
for (const country of ['SG', 'US', 'GB', 'DE', 'AU', 'AE']) {
  const policy = { freeFromUsd: 500 };
  assert.ok(quoteInternationalShippingPrice({ countryCode: country, bottles: 2, goodsUsd: 340, policy }).usd > 0);
  assert.equal(quoteInternationalShippingPrice({ countryCode: country, bottles: 3, goodsUsd: 340 + 160, policy }).usd, 0,
    `${country}: adding the US$160 the line names must make the shipping free, or the line lies`);
}
const hook = read('hooks', 'useInternationalQuote.js');
assert.match(hook, /goodsUsd: goodsUsd \|\| 0, policy \}\)/, 'the perfume total reaches the quote, or nothing is ever free');
assert.match(hook, /const freeShippingGap = hasShipping && shippingUsd > 0 && goodsUsd \? freeShippingGapUsd\(goodsUsd, policy\) : null;/,
  'only said while there is shipping to save');
const quote = read('components', 'storefront', 'InternationalShippingQuote.jsx');
assert.match(quote, /\{totalUsd && freeShippingGap \? \(/);
assert.match(quote, /t\('intlQuote\.freeGap', \{ gap: freeShippingGap \}\)/);
// B.
assert.match(quote, /\{totalUsd \? \(\s*<p[^>]*>\{t\('intlQuote\.payAfter'\)\}/);
for (const lang of ['id', 'en']) {
  for (const key of ['intlQuote.freeGap', 'intlQuote.rule', 'intlQuote.ruleOnly', 'intlQuote.freeOver', 'intlQuote.payAfter']) assert.ok(MESSAGES[lang][key], `${lang}.${key}`);
  assert.doesNotMatch(MESSAGES[lang]['intlQuote.payAfter'], /PayPal|card|kartu/i, 'no payment method we do not take');
}
// C.
const home = read('pages', 'HomePage.jsx');
assert.match(home, /\{publishedArticles\.length && !isInternational \? \(/, 'the Indonesian notes stay off the English home');
// D.
const p = (slug, price, stock) => ({ slug, price, variants: [{ stock }] });
const ordered = orderForAbroad([p('maskumambang', 160, 2), p('samhain', 80, 0), p('hug', 80, 10), p('animal', 80, 5), p('unpriced', 0, 3)], (x) => x.price);
assert.deepEqual(ordered.map((x) => x.slug), ['hug', 'animal', 'maskumambang', 'unpriced', 'samhain'],
  'in stock first, gentlest price first, ties in Dekito\'s order, unpriced after priced, sold out last');
assert.match(home, /if \(!isInternational\) return curated;/, 'the Indonesian home keeps Dekito\'s order exactly');
// E. One more bottle, same shipping (Dekito, 2 Jan 2027): a box holds two, so on an odd count the next bottle
//    costs no extra shipping — and the cart and the product page say so. The fact first, with no threshold.
for (const country of ['SG', 'US', 'GB', 'DE', 'AU', 'AE', 'BR']) {
  const at = (bottles) => quoteInternationalShippingPrice({ countryCode: country, bottles, goodsUsd: 99 * bottles, policy: { freeFromUsd: 0 } }).usd;
  assert.equal(at(1), at(2), `${country}: 1 and 2 bottles ship for the same fee, or "shipping stays" lies`);
  assert.equal(at(3), at(4), `${country}: 3 and 4 too`);
  assert.equal(at(5), at(6), `${country}: 5 and 6 too`);
  assert.ok(at(3) > at(2), `${country}: the third bottle opens a second box`);
}
assert.match(hook, /const oneMoreSameShipping = Boolean\(next && next\.usd === shippingUsd && parcel % 2 === 1\);/,
  'priced, not assumed: the next count goes through the same rule');
assert.match(quote, /\{fromCart && totalUsd && oneMoreSameShipping && !freeShippingGap \? \(/);
assert.match(read('components', 'storefront', 'InternationalPrice.jsx'), /t\('intl\.twoBottlesSame', \{ shipping: delivered\.usd \}\)/);
for (const lang of ['id', 'en']) {
  assert.match(MESSAGES[lang]['intlQuote.oneMoreSame'], /US\$\{shipping\}/, `${lang}: the note names the figure`);
  assert.match(MESSAGES[lang]['intl.twoBottlesSame'], /US\$\{shipping\}/, `${lang}: the product page too`);
}
console.log('abroadWorthIt selfcheck OK (free-shipping gap line, one-more-bottle line, pay-after line, no Indonesian notes on /en, gentlest first)');
