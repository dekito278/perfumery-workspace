// `node src/utils/abroadOrdersTwoWays.selfcheck.mjs`
//
// The English cart has TWO ways to order, side by side (Dekito, 11 Dec 2026: "biar orang jadi trust, karena
// ada pembayaran online-nya" — "WA boleh lah buat konfirmasi aja").
//
// History this guard holds: 10–14 Nov 2026 the cart took the order through an address form ALONE, and buyers
// abroad stopped writing to Dekito ("pembeli luar saja, formulir alamat hapus"); from 14 Nov to 11 Dec it was
// WhatsApp only. So the form is back, and the WhatsApp button must never disappear from beside it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cart = readFileSync(join(root, 'pages', 'InternationalCartPage.jsx'), 'utf8');

// 1. The form: shown when the quote is settled and nothing in the cart is out of reach.
assert.ok(existsSync(join(root, 'components', 'storefront', 'InternationalOrderForm.jsx')), 'the English cart lost its order form');
assert.match(cart, /const canPlaceHere = quote\.settled && !unpriced\.length && !unfulfillable\.length && !quote\.setsNeedBottle;/);
assert.match(cart, /\{canPlaceHere \? <InternationalOrderForm quote=\{quote\} \/> : null\}/);

// 2. WhatsApp: ALWAYS rendered for a cart with lines — not inside a canPlaceHere branch — and it carries the
//    whole order, not a question.
assert.match(cart, /\{lines\.length \? \(\s*<a\s+href=\{canOrder \? buildWhatsAppCheckoutUrl\(message, phone\) : '#'\}/, 'the WhatsApp order button is no longer always there');
assert.doesNotMatch(cart, /canPlaceHere \? null : lines\.length/, 'the WhatsApp button hides behind the form again (the 10–14 Nov 2026 shape)');
assert.match(cart, /t\(needsDestination \? 'intlQuote\.pickFirst' : 'cart\.intl\.order'\)/);
for (const language of ['id', 'en']) {
  const m = MESSAGES[language];
  for (const placeholder of ['{lines}', '{destination}', '{total}']) assert.ok(m['export.waCartDraft'].includes(placeholder), `${language}: the WhatsApp order lost ${placeholder}`);
  assert.match(m['cart.intl.order'], /WhatsApp/);
  assert.match(m['cart.intl.orChat'], /WhatsApp/);
  assert.doesNotMatch(Object.values(m).join('\n'), /paypal/i, `${language}: PayPal is offered (Dekito's PayPal is banned)`);
}

// 3. The pay page is live again (not the retired notice) and has no PayPal.
const pay = readFileSync(join(root, 'pages', 'PaymentInstructionsPage.jsx'), 'utf8');
assert.match(pay, /findOrderByPaymentToken\(token\)/, '/pay/<token> is the retired notice again');
assert.match(pay, /submitOrderPaymentProof/);
assert.doesNotMatch(pay, /paypal/i);

// 4. The Indonesian checkout still takes its own address and order.
assert.match(readFileSync(join(root, 'pages', 'CheckoutPage.jsx'), 'utf8'), /id="checkout-address"/, 'the Indonesian checkout lost its address field');

console.log('abroadOrdersTwoWays selfcheck OK (the English cart orders right there or on WhatsApp, side by side; no PayPal)');
