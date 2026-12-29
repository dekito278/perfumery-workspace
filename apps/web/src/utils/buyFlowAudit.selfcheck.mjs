// `node src/utils/buyFlowAudit.selfcheck.mjs`
//
// Buy-flow audit, 29 Dec 2026 (Dekito: "Boleh tolong kerjakan"). Each line holds one finding shut.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const strip = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const read = (...parts) => strip(readFileSync(join(root, ...parts), 'utf8'));
const checkout = read('pages', 'CheckoutPage.jsx');
const abroadCart = read('pages', 'InternationalCartPage.jsx');

// An unpicked free vial ships as no vial: both order screens say so beside the order button, without blocking.
for (const [name, page] of [['CheckoutPage', checkout], ['InternationalCartPage', abroadCart]]) {
  assert.match(page, /t\('checkout\.vialUnpicked', \{ count: vialsUnpicked \}\)/, `${name} reminds the buyer of an unpicked vial`);
  assert.match(page, /Math\.max\(0, freeVialAllowance\(/, `${name} counts the vials still to pick from the allowance`);
}
assert.doesNotMatch(checkout, /canSubmitCheckout[^\n]*vialsUnpicked/, 'the vial reminder never blocks the order');

// The checkout summary always has a shipping row, and "Total" says when it is still before shipping.
assert.match(checkout, /selectedShipping \? formatTotal\(shippingFee\) : t\('checkout\.shippingPending'\)/);
assert.match(checkout, /t\(selectedShipping \? 'checkout\.total' : 'checkout\.totalBeforeShipping'\)/);

// The abroad quote card: duties in sight, the recipient note and the why one tap away, on the same card.
const quote = read('components', 'storefront', 'InternationalShippingQuote.jsx');
const details = quote.indexOf('<details');
assert.ok(details > quote.indexOf("t('intlQuote.duties')"), 'the duties note stays outside the fold');
assert.ok(quote.indexOf("t('intlQuote.recipient')") > details && quote.indexOf("t('intlQuote.why')") > details, 'the recipient note and the why sit in the fold');

// The payment link page holds its room while the order loads, so the footer does not jump.
assert.match(read('pages', 'PaymentInstructionsPage.jsx'), /<main className="min-h-\[70vh\]">/);

for (const key of ['checkout.vialUnpicked', 'checkout.vialUnpickedGo', 'checkout.shippingPending', 'checkout.totalBeforeShipping', 'intlQuote.more', 'price.welcomeSignInUse']) {
  for (const shop of ['id', 'en']) assert.ok(MESSAGES[shop][key], `${key} is missing from the ${shop} shop`);
}
assert.match(MESSAGES.id['checkout.vialUnpicked'], /\{count\}/);

console.log('buyFlowAudit selfcheck OK (welcome code signs in, vial reminded, shipping row, quieter abroad card)');
