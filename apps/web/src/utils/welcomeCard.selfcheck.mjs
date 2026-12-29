// `node src/utils/welcomeCard.selfcheck.mjs`
//
// The first-visit card (Dekito, 1 Dec 2026) greets people who are browsing. It must never sit over the
// cart, checkout, the payment page, order tracking, an invoice, the account or a bespoke brief — the
// screens where a buyer is busy finishing something. And the Instagram link exists only once Dekito has
// given the handle: a guessed account sends buyers to a stranger.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { isWelcomePage } from './welcomeCard.js';
import { instagramUrl } from '../data/brandProfile.js';
import { MESSAGES } from '../i18n/messages.js';

for (const path of ['/', '/home', '/catalog', '/about', '/help', '/journal', '/journal/abc',
  '/reviews', '/mobile', '/mobile/home']) {
  assert.ok(isWelcomePage(path), `the welcome card may show on ${path}`);
}
for (const path of ['/cart', '/checkout', '/payment/ORD-1', '/pay/abc', '/track-order', '/customer',
  '/customer/invoice/ORD-1', '/bespoke', '/welcome', '/login', '/dashboard', '/mobile/cart', '/mobile/checkout',
  '/catalogue', '/helpdesk',
  // A product page (11 Dec 2026): the card covered the description under the price on a phone.
  '/catalog/hug-n-1', '/mobile/catalog/hug-n-1']) {
  assert.ok(!isWelcomePage(path), `the welcome card must stay off ${path}`);
}

assert.equal(instagramUrl(''), '', 'no handle stated → no Instagram link');
assert.equal(instagramUrl('  '), '');
assert.equal(instagramUrl('@someone'), 'https://www.instagram.com/someone/');

// The card says the free-vial rule; both shops say it, in their own language.
for (const lang of ['id', 'en']) {
  for (const key of ['firstVisit.title', 'firstVisit.body', 'firstVisit.cta', 'firstVisit.instagram', 'firstVisit.close', 'nav.instagram']) {
    assert.ok(String(MESSAGES[lang][key] || '').trim(), `${lang}: ${key} is written`);
  }
  assert.match(MESSAGES[lang]['firstVisit.body'], /2 ml/, `${lang}: the card names the vial size the help page states`);
}

// Mounted once, in the shared shop header, and it asks the page rule rather than keeping its own list.
const src = join(dirname(fileURLToPath(import.meta.url)), '..');
const header = readFileSync(join(src, 'components/storefront/PublicHeader.jsx'), 'utf8');
assert.match(header, /<WelcomeCard \/>/, 'the shop header mounts the welcome card');
const card = readFileSync(join(src, 'components/storefront/WelcomeCard.jsx'), 'utf8');
assert.match(card, /isWelcomePage\(pathname\)/, 'the card asks isWelcomePage which page it is on');
assert.match(card, /createPortal\(/, 'rendered into <body>: the header it is mounted in hides with a transform');
assert.match(card, /instagram \?/, 'the Instagram link is conditional on a stated handle');

// It never follows the visitor down the whole page (29 Dec 2026): scrolling on closes it.
assert.match(card, /WELCOME_SCROLL_AWAY_SCREENS\) close\(\)/, 'the card closes itself once the visitor scrolls on');

console.log('welcomeCard selfcheck: ok');
