// What a buyer abroad is told about the landed price (Dekito, 30 Nov 2026: "pengen orang luar merasa worth it
// membeli dari Indonesia"; two weeks with no enquiry from abroad, and his agency's reading was the total).
//
//   1. Free shipping is a figure. When the order reaches the free-shipping total (flat rule, 10 Dec 2026)
//      the charge is US$0,
//      and every test used to be "is it truthy" — so the best offer in the shop read "quoted on request" and
//      shut the order button.
//   2. The destination starts as the country the request came from (the edge's fact, not a browser guess).
//   3. The product page says the DELIVERED total for one bottle under the price, and what two bottles do.
//   4. A price set as a whole number of dollars stays that number (US$99 is not rounded up to US$100).
//   5. The English hero's second button is not "Sign in" — there is no account to open abroad.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { quoteInternationalShippingPrice } from './internationalShippingPrice.js';
import { DEFAULT_EXPORT_SHIPPING_POLICY } from './exportShippingPolicy.js';
import { usdPriceFor, USD_PRICE_RATE } from './usdPrice.js';
import { COUNTRY_COOKIE, countryCookie, countryFromCookie } from './shopByCountry.js';
import { readVisitorCountry } from './shippingDestination.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(SRC, ...parts), 'utf8');

// --- 1. US$0 is a settled figure -------------------------------------------------------------------------
const sgThree = quoteInternationalShippingPrice({ countryCode: 'SG', bottles: 3, goodsUsd: 500, policy: { ...DEFAULT_EXPORT_SHIPPING_POLICY, freeFromUsd: 500 } });
assert.equal(sgThree.usd, 0, 'US$500 of perfume to Singapore ships free');
assert.equal(sgThree.costUsd, 115, 'and the shop pays the whole DHL cost');
const hook = read('hooks', 'useInternationalQuote.js');
assert.match(hook, /const hasShipping = shippingUsd !== null;/);
assert.match(hook, /const totalUsd = goodsUsd && hasShipping \? goodsUsd \+ shippingUsd : null;/, 'a free parcel still has a total');
assert.match(hook, /if \(!hasShipping\) \{/, 'and is not "quoted on request"');
assert.doesNotMatch(hook, /goodsUsd && shippingUsd \?/, 'truthiness would read US$0 as "no rate" again');
assert.match(hook, /shipping: shippingUsd > 0 \? `US\$\$\{shippingUsd\}` : t\('intlQuote\.shippingFree'\)/, 'the WhatsApp order says Free, not US$0');
const block = read('components', 'storefront', 'InternationalShippingQuote.jsx');
assert.match(block, /shippingUsd === 0\s*\? t\('intlQuote\.shippingFree'\)/);
assert.match(block, /t\('intlQuote\.freeOver', \{ freeFrom: freeFromUsd \}\)/, 'free shipping says why it is free');

// --- 2. The destination starts where the request came from -------------------------------------------------
assert.equal(countryCookie('sg'), `${COUNTRY_COOKIE}=SG; Path=/; SameSite=Lax; Secure`);
assert.equal(countryCookie(''), '');
assert.equal(countryCookie('Singapore'), '', 'only a two-letter code is ever written');
assert.equal(countryFromCookie(`a=1; ${COUNTRY_COOKIE}=SG; b=2`), 'SG');
assert.equal(countryFromCookie('solivagant_toko=1'), '');
assert.equal(readVisitorCountry(`${COUNTRY_COOKIE}=SG`), 'SG');
assert.equal(readVisitorCountry(`${COUNTRY_COOKIE}=ID`), null, 'Indonesia is not an export destination — the picker stays a question');
assert.equal(readVisitorCountry(`${COUNTRY_COOKIE}=ZZ`), null, 'nor is a country the carrier sheet does not list');
assert.equal(readVisitorCountry(''), null);
const middleware = readFileSync(join(SRC, '..', 'middleware.js'), 'utf8');
assert.match(middleware, /const visitor = countryCookie\(request\.headers\.get\('x-vercel-ip-country'\) \|\| ''\);/);
assert.equal((middleware.match(/append\('Set-Cookie', visitor\)/g) || []).length, 2, 'on the served page and on the redirect');
assert.match(read('hooks', 'useShippingDestination.js'), /currentCountry = fromUrl \|\| readStoredDestination\(\) \|\| readVisitorCountry\(\) \|\| '';/,
  'the address and the buyer\'s own choice still outrank it');

// --- 3. The delivered total under the price ---------------------------------------------------------------
const price = read('components', 'storefront', 'InternationalPrice.jsx');
assert.match(price, /bottleMillilitres\(size\) === SHIPPING_RATE_BOTTLE_SIZE_ML/, 'only for a size the rule was written for — never a set');
assert.match(price, /t\('intl\.delivered', \{ country: countryNameFor\(country, region\), total: usd \+ delivered\.usd, goods: usd, shipping: delivered\.usd \}\)/);
assert.match(price, /stock === null \|\| Number\(stock\) >= 2/, 'the second bottle is offered only when there is one');
assert.match(price, /two\.usd < delivered\.usd \? two\.usd : null/, 'and only when it really ships for less');
assert.match(price, /bottles: 1, goodsUsd: usd, policy/, 'one bottle is quoted with its own price, so a dear bottle can ship free');
assert.match(price, /bottles: 2, goodsUsd: usd \* 2, policy/, 'and two with twice it');

// --- 4. Whole dollars stay whole ---------------------------------------------------------------------------
assert.equal(usdPriceFor(99 * USD_PRICE_RATE), 99, 'US$99 was set as 99');
assert.equal(usdPriceFor(85 * USD_PRICE_RATE), 85);
assert.equal(usdPriceFor(1260000), 80, 'a conversion still lands on the $5 step, rounded up');
assert.equal(usdPriceFor(0), null);

// --- 5. The English hero ---------------------------------------------------------------------------------
assert.match(read('pages', 'HomePage.jsx'), /\{region === 'en' \? \(\s*<Link to="\/help" className="ng-btn ng-btn--ghost">\{t\('home\.shippingCta'\)\}<\/Link>/);

// --- 6. Two smaller things from the same audit -----------------------------------------------------------------
// The About table counts perfumes the way the home does (it said 28 beside the home's 23: sets were counted).
assert.match(read('pages', 'AboutPage.jsx'), /perfumeCountOf\(catalog\.filter\(isProductVisibleInStorefront\)\)/);
// Studio's shipping card names free shipping instead of "country not on the carrier's sheet".
assert.match(read('pages', 'ExportShippingCalculatorPage.jsx'), /\) : priceCard\?\.usd === 0 \? \(/);

console.log('abroadLandedPrice selfcheck OK');
