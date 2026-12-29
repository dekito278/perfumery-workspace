// The welcome code (Dekito, 29 Dec 2026): first paid order of a signed-in account, and never on top of a
// member price — the buyer gets the larger saving. `node src/utils/welcomeVoucher.selfcheck.mjs`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateVoucher, VOUCHER_VALIDATION_REASONS as R } from './voucherValidation.js';
import { WELCOME_VOUCHER_CODE, isWelcomeVoucher } from './memberOffer.js';

const code = WELCOME_VOUCHER_CODE;
// The row as Dekito saved it in Studio → Voucher.
const voucher = { code, active: true, discountType: 'percent', discountValue: 5, usageLimitPerAccount: 1, expiresAt: '2040-07-29' };
const retailLine = { slug: 'l-iris', priceNumber: 569000, retailPriceNumber: 569000, quantity: 1 };
const check = (extra) => validateVoucher({ code, voucher, accountId: 'acc-1', ...extra });

assert.ok(isWelcomeVoucher(' wancikahuripan '), 'typed in lower case with spaces still counts');

// A new buyer at retail: 5% of the cart.
let v = check({ subtotal: 569000, items: [retailLine] });
assert.equal(v.valid, true);
assert.equal(v.discountAmount, 28450);

// Not signed in: refused, even though the row alone would only ask for it through the per-account limit.
v = validateVoucher({ code, voucher: { ...voucher, usageLimitPerAccount: 0 }, subtotal: 569000, items: [retailLine] });
assert.equal(v.reason, R.ACCOUNT_REQUIRED);

// An account that has bought before: first order only.
assert.equal(check({ subtotal: 569000, items: [retailLine], paidOrders: 1 }).reason, R.FIRST_ORDER_ONLY);
// Could not count: refused, never waved through.
assert.equal(check({ subtotal: 569000, items: [retailLine], paidOrders: null }).reason, R.ACCOUNT_CHECK_FAILED);

// A community member at 20%: their price already saves more, so the code adds nothing.
const memberLine = { ...retailLine, priceNumber: 455000 };
v = check({ subtotal: 455000, items: [memberLine] });
assert.equal(v.valid, false);
assert.equal(v.reason, R.MEMBER_PRICE_BETTER);

// A member price saving less than 5%: the code tops it up to 5% of retail, no more.
const smallSaving = { ...retailLine, priceNumber: 560000 }; // saves 9.000
v = check({ subtotal: 560000, items: [smallSaving] });
assert.equal(v.discountAmount, 28450 - 9000);

// The free vial is never part of the sum.
v = check({ subtotal: 569000, items: [retailLine, { slug: 'vial', priceNumber: 0, retailPriceNumber: 99000, quantity: 1, tags: ['Vial hadiah'] }] });
assert.equal(v.discountAmount, 28450);

// Any other code is untouched by these rules.
v = validateVoucher({ code: 'OTHER5', voucher: { ...voucher, code: 'OTHER5', usageLimitPerAccount: 0 }, subtotal: 455000, items: [memberLine] });
assert.equal(v.valid, true);
assert.equal(v.discountAmount, 22750);

// Both sides carry the retail price the rule reads.
const api = fs.readFileSync(new URL('../../api/orders/create.js', import.meta.url), 'utf8');
assert.match(api, /retailPriceNumber: isVial \? 0 : retailUnitPrice/, 'the order endpoint prices each line at retail too');
assert.match(api, /paidOrders: isWelcomeVoucher\(voucherCode\) \? await countPaidOrders\(buyer\.authUserId\)/, 'the endpoint counts paid orders for the welcome code');
const reconcile = fs.readFileSync(new URL('./cartReconcile.js', import.meta.url), 'utf8');
assert.match(reconcile, /retailPriceNumber:/, 'cart lines carry the retail price');

console.log('welcomeVoucher selfcheck OK');

// The words say what the code does: the figures on the page are the ones validateVoucher applies.
const { MESSAGES } = await import('../i18n/messages.js');
const { WELCOME_VOUCHER_PERCENT, MEMBER_SAVING_UP_TO_PERCENT } = await import('./memberOffer.js');
for (const key of ['price.welcomeHint', 'why.member.body', 'help.member']) {
  assert.ok(MESSAGES.id[key].includes(WELCOME_VOUCHER_CODE) && MESSAGES.id[key].includes(`${WELCOME_VOUCHER_PERCENT}%`), `${key} names the code and its percent`);
}
for (const key of ['price.memberHint', 'why.member.body']) {
  assert.ok(MESSAGES.id[key].includes(`${MEMBER_SAVING_UP_TO_PERCENT}%`), `${key} says member saves up to ${MEMBER_SAVING_UP_TO_PERCENT}%`);
}
const cart = fs.readFileSync(new URL('../pages/CartPage.jsx', import.meta.url), 'utf8');
assert.match(cart, /voucher\.applyVoucher\(WELCOME_VOUCHER_CODE\)/, 'the cart applies the welcome code in one tap');
// Not signed in, the same tap signs in with Google and the code goes on back in the cart: never a bare
// red "Masuk dengan Google dulu" with no way to sign in beside it (29 Dec 2026).
assert.match(cart, /rememberWelcomeAfterSignIn\(\);\s*return loginWithGoogle\(/, 'a guest tap signs in first');
assert.match(cart, /currentUser && takeWelcomeAfterSignIn\(\)\) voucher\.applyVoucher\(WELCOME_VOUCHER_CODE\)/, 'and the code goes on after sign-in');
assert.match(cart, /t\(currentUser \? 'price\.welcomeUse' : 'price\.welcomeSignInUse'\)/, 'the button says it will sign in');
console.log('welcomeVoucher copy OK');
