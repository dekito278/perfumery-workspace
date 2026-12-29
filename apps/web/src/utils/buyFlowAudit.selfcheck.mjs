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

// Since 30 Dec 2026 an unpicked vial is picked at random (FreeVialPicker), so the "ships without it"
// reminder of 29 Dec is gone from both order screens and the order is never blocked over a vial.
for (const [name, page] of [['CheckoutPage', checkout], ['InternationalCartPage', abroadCart]]) {
  assert.doesNotMatch(page, /vialUnpicked/, `${name} no longer warns that an unpicked vial is not sent`);
}
const picker = read('components', 'storefront', 'FreeVialPicker.jsx');
assert.match(picker, /randomVialPicks\(vialProduct, bought, kept, openSlots\)/, 'the picker fills open vial slots at random');
assert.doesNotMatch(picker, /giftRemove/, 'no "no vial" button: it would be refilled at once');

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

for (const key of ['cart.giftRandom', 'checkout.shippingPending', 'checkout.totalBeforeShipping', 'intlQuote.more', 'price.welcomeSignInUse']) {
  for (const shop of ['id', 'en']) assert.ok(MESSAGES[shop][key], `${key} is missing from the ${shop} shop`);
}
assert.match(MESSAGES.id['cart.giftRandom'], /\{names\}/);

// The account page (30 Dec 2026): one call to action per unpaid order, tracking once it left, nothing that
// reads as signed-out to a signed-in buyer, and the gift reads "Gratis".
const portalPage = read('pages', 'CustomerPortalPage.jsx');
assert.match(portalPage, /isPayableOrder\(order\) \? null : <PaymentExperiencePanel/, 'the summary box steps aside while the task panel asks for payment');
assert.match(portalPage, /canUploadPaymentProof\(order\) && !isPayableOrder\(order\)/, 'the action row does not repeat the upload button');
assert.match(portalPage, /courierSearchUrl && \(order\.shippedAt \|\| \['shipped', 'delivered'\]\.includes\(order\.shipmentStatus\)\)/, 'the courier site only once the parcel left');
assert.match(portalPage, /currentUser && !searched \? \(\s*<StateBlock[^>]*t\('cust\.noOrders'\)/, 'signed in with nothing yet: no sign-in pitch');
assert.match(portalPage, /!isInternational && !currentUser \? \(\s*<details/, 'the old-code lookup is for a buyer who is not signed in');
assert.match(portalPage, /\{currentUser \? null : \(\s*<section[^>]*>\s*<button type="button" onClick=\{\(\) => setSecurityFormOpen/, 'no security question for a Google account');
assert.match(portalPage, /isFreeVialLine\(item\) \? FREE_VIAL_PRICE_LABEL/, 'the gift vial reads Gratis, not Rp 0');

console.log('buyFlowAudit selfcheck OK (welcome code signs in, unpicked vial picked at random, one pay button on the account page, shipping row, quieter abroad card)');
