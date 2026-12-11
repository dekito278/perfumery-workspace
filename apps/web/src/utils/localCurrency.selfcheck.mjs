// The buyer's own money beside US$ (Dekito, 11 Dec 2026). Runs the real rules in utils/localCurrency.js and
// reads the four places that show it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRY_CURRENCY, formatLocalPrice, localCurrencyFor, roundLocal } from './localCurrency.js';
import { SHIPPING_RATE_REGIONS } from '../data/internationalShippingRates.js';

const src = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(src, ...parts), 'utf8');

// Rounded the way a person says it, and never to zero.
assert.equal(roundLocal(363.6), 365);
assert.equal(roundLocal(79.3), 79);
assert.equal(roundLocal(2341), 2340);
assert.equal(roundLocal(15537), 15500);
assert.equal(roundLocal(145237), 145000);
assert.equal(roundLocal(0.4), 1);
assert.equal(roundLocal(0), 0);

const rates = { aed: 3.6725, eur: 0.9222, jpy: 155.3, kwd: 0.307 };
assert.match(formatLocalPrice(99, 'AED', rates), /^AED\s365$/);
assert.match(formatLocalPrice(99, 'EUR', rates), /^€91$/);
assert.match(formatLocalPrice(99, 'JPY', rates), /^¥15,400$/);
assert.equal(formatLocalPrice(99, 'XYZ', rates), '', 'no rate, nothing shown — never a made-up figure');
assert.equal(formatLocalPrice(0, 'AED', rates), '');
assert.equal(formatLocalPrice(99, 'AED', null), '', 'rates failed to load: US$ alone');

// Who sees what.
assert.equal(localCurrencyFor('AE'), 'AED');
assert.equal(localCurrencyFor('de'), 'EUR');
assert.equal(localCurrencyFor('US'), '', 'a dollar country sees US$ alone');
assert.equal(localCurrencyFor('ID'), '', 'never rupiah in the English shop');
for (const unstable of ['AR', 'VE', 'LB', 'ZW']) assert.equal(localCurrencyFor(unstable), '', `${unstable}: official rate misleads`);

// Every destination is decided on purpose: mapped, or in the short list left out for a reason.
const LEFT_OUT = new Set(['AR', 'CU', 'IR', 'KP', 'LB', 'SS', 'SY', 'VE', 'ZW', 'XS']);
const undecided = SHIPPING_RATE_REGIONS.flatMap((r) => r.countries).filter((c) => !COUNTRY_CURRENCY[c] && !LEFT_OUT.has(c));
assert.deepEqual(undecided, [], 'destinations with no currency decided (map it in localCurrency.js, or add to LEFT_OUT with a reason)');

// It is a guide, never the charge: US$ is on screen wherever a local figure is.
const card = read('components', 'storefront', 'CardPrice.jsx');
assert.equal((card.match(/≈ \{local\}/g) || []).length, 2);
assert.equal((card.match(/US\$\$?\{usd\}/g) || []).length, 3, 'both local-price cards still carry US$');
assert.match(read('pages', 'InternationalCartPage.jsx'), /<CardPrice product=\{product\} lead="usd" \/>/, 'cart lines lead with US$');
const pdp = read('components', 'storefront', 'InternationalPrice.jsx');
assert.match(pdp, /US\$\{usd\}<\/span>\s*<span>\{t\('intl\.localNote'/, 'the product page keeps US$ under the local figure');
const quote = read('components', 'storefront', 'InternationalShippingQuote.jsx');
assert.match(quote, /<strong[^>]*>US\$\{totalUsd\}<\/strong>\s*\{\/\*[^]*?\*\/\}\s*\{localFor\(totalUsd\)/, 'the total: US$ first, local under it');
const pay = read('pages', 'PaymentInstructionsPage.jsx');
assert.match(pay, /<strong>\{usd \? `US\$\$\{usd\}` : ''\}<\/strong>[^]*?pay\.link\.localApprox/, 'the pay page asks for US$, local only as a note under it');

// Resolved in an effect, so prerendered pages never carry one visitor's currency; and the CSP lets the rates in.
const hook = read('hooks', 'useLocalPrice.js');
assert.match(hook, /useEffect\(\(\) => \{\s*if \(!currency\) return undefined;/);
const csp = readFileSync(join(src, '..', 'vercel.json'), 'utf8').match(/connect-src[^;]*/)[0];
for (const url of hook.match(/https:\/\/[^/'"]+/g)) assert.ok(csp.includes(url), `${url} is not in connect-src, so the browser blocks it`);
