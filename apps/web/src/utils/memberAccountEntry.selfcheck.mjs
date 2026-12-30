// `node src/utils/memberAccountEntry.selfcheck.mjs`
//
// The account had one door on the storefront: "Lacak Pesanan" in the menu, "Cek Order" on the phone —
// both framed as tracking, which is what an account DOES, not why anyone opens one. The reason is the
// price. This guard holds the door open on every storefront page and keeps the portal talking about the
// price rather than about codes.
//
// Structural throughout: there is no pure logic here, only copy and wiring, and the thing that regresses
// is somebody putting "Cek Order" back.
process.env.TZ = 'Asia/Jakarta';

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const read = (...parts) => stripComments(readFileSync(join(root, ...parts), 'utf8'));

// --- 1. Desktop header: one door, on every page, that changes with the session ----------------------
const header = read('components', 'storefront', 'PublicHeader.jsx');
assert.match(header, /useAuth\(\)/, 'the header must know whether the visitor is signed in');
// The labels moved into the message file when the storefront learned English. What still has to hold is
// that the header link CHANGES with the session — an "Akun member" label shown to a signed-out visitor
// hides the reason to sign in, which is the whole point of the link.
assert.match(header, /to="\/customer"[\s\S]{0,400}?aria-label=\{t\(currentUser \? 'nav\.account' : 'nav\.accountSub'\)\}/,
  'the header must link to the account, labelled with what signing in opens when signed out and "Akun member" when in');
assert.match(header, /\{ labelKey: 'nav\.account', to: '\/customer' \}/, 'the mega menu must list the account too');
assert.match(header, /labelKey: 'nav\.trackOrder'/, 'tracking stays available — it just stops being the only door');
// Both labels have to exist in both languages, or the English header shows a raw key where the reason
// to sign in should be.
for (const key of ['nav.account', 'nav.accountSub', 'nav.trackOrder']) {
  assert.ok(MESSAGES.id[key] && MESSAGES.en[key], `${key} exists in both languages`);
}
// Since 10 Nov 2026 signing in alone does not give the member price — a member code or a paid order here
// does — so the signed-out label names the code, not a price the sign-in cannot hand over.
assert.match(MESSAGES.id['nav.accountSub'], /kode member/, 'and the Indonesian one names the member code the account opens');
assert.doesNotMatch(MESSAGES.id['nav.accountSub'], /harga member/, 'and does not promise a price that signing in no longer gives');

// --- 2. Phone nav: "Akun", not "Cek Order" -------------------------------------------------------------
// The phone's tab bar retired with the phone storefront (2026-10-31); the header is the navigation on a
// phone now, and its account link reads "Akun" to a signed-in buyer.
const mobileNav = read('components', 'storefront', 'PublicHeader.jsx');
assert.match(mobileNav, /t\(currentUser \? 'nav\.accountShort' : 'nav\.signIn'\)/, 'the header names the account once signed in');
assert.match(MESSAGES.id['nav.accountShort'], /Akun/, 'and it is still called "Akun" in Indonesian');
assert.doesNotMatch(mobileNav, /Cek Order/, '"Cek Order" framed the account as tracking; it must not come back');

// --- 3. The portal sells the price, not the code ------------------------------------------------------
// The sentences moved into the message file when the account page learned English, so the guard now
// checks the WIRING on the page and the WORDS in the messages — the pair is what the buyer reads.
const portal = read('pages', 'CustomerPortalPage.jsx');
// One portal tree since the phone storefront retired (2026-10-31).
assert.equal((portal.match(/\{t\('cust\.signInMember'\)\}/g) || []).length, 1,
  'the sign-in button must say what signing in is for');
// Since 10 Nov 2026 the button must NOT name the price: signing in alone does not give it any more.
assert.doesNotMatch(MESSAGES.id['cust.signInMember'], /harga member/, 'the sign-in button promises a member price that signing in no longer gives');
// The English half of this rule ENDED when the English shop stopped having a checkout. A member price
// cannot be spent there — there is no cart and no catalogue checkout — so naming it on the button is
// selling something the shop cannot hand over. The Indonesian shop still can, and still does.
assert.doesNotMatch(MESSAGES.en['cust.signInMember'], /member price/i,
  'the English button offers a member price the English shop has no way to charge');
assert.doesNotMatch(portal, /Dashboard tampil di sini/, 'the empty state must not describe a dashboard nobody asked for');
// One portal tree since the phone storefront retired (2026-10-31).
// Since 10 Nov 2026 a member sees "Harga member aktif" there instead — the server-resolved tier picks.
assert.equal((portal.match(/'cust\.memberActive' : 'cust\.memberWaiting'\)/g) || []).length, 1, 'the empty state must lead with the price');
assert.match(MESSAGES.id['cust.memberWaiting'], /Harga member/, 'and that empty state is about the price in Indonesian');
assert.doesNotMatch(MESSAGES.en['cust.memberWaiting'], /Member price/i,
  'the English empty state still leads with a price that cannot be spent in that shop');

// --- 3b. And nothing in the English portal offers the cart ---------------------------------------------
// Every promise on this page has to survive a shop with no checkout. "Items from an old order go
// straight into the cart" was true for months and became false the day the cart left.
// The one exception is an ERROR raised by pressing the button, which the English shop never shows — it
// is not an offer, it is what the Indonesian shop says when an old order has nothing to repeat.
const NOT_AN_OFFER = new Set(['cust.noItemsToReorder']);
for (const [key, value] of Object.entries(MESSAGES.en)) {
  if (!key.startsWith('cust.') || NOT_AN_OFFER.has(key)) continue;
  assert.doesNotMatch(value, /\b(into the cart|reorder|re-order|one-tap)\b/i,
    `${key} offers the English shop a cart it does not have: "${value}"`);
}
assert.doesNotMatch(portal, /'Masukkan kode SOLI', 'Kode muncul setelah checkout pertama/, 'step one is signing in, not typing a code');

// --- 4. "Harga member aktif" is a claim, so it comes from the server-resolved tier -----------------------
assert.match(portal, /const \{ tier: priceTier \} = useTierPrices\(\);/, 'the badge must read the tier the server resolved');
assert.match(portal, /const memberActive = priceTier === 'member' \|\| priceTier === 'reseller';/,
  'and must not be inferred from merely being signed in');
assert.match(portal, /memberActive \? <span[^>]*>\{t\('cust\.memberActive'\)\}<\/span> : null/, 'the badge is gated on it');
assert.match(MESSAGES.id['cust.memberActive'], /Harga member aktif/, 'and the badge still says the member price is on');

// --- 5. The hero and the tab title are the FIRST thing on the page, and they lead too ------------------
// Found from a live screenshot after the rest had shipped: the empty state below said "harga member" while the
// hero above it still said "Cek order dengan kode unik" and the tab read "Cek Order". A page that changes its
// mind halfway down is read as the thing it says first.
assert.doesNotMatch(portal, /Cek order dengan kode unik/, 'the hero must not lead with tracking');
assert.doesNotMatch(portal, /<title>Cek Order - Solivagant<\/title>/, 'the tab title must not call the account "Cek Order"');
assert.equal((portal.match(/<title>\{t\('cust\.tab'\)\}<\/title>/g) || []).length, 1, 'the page is titled as the member account');
assert.match(MESSAGES.id['cust.tab'], /Akun Member/, 'and the tab is named for the account, not for tracking');
assert.match(portal, /\{t\('cust\.heroTitle'\)\}/, 'the hero leads with what the account is for');
assert.match(MESSAGES.id['cust.heroTitle'], /harga member/, 'and says so in Indonesian');
// English leads with what the account DOES there instead: following an order. Same rule as the button
// above — a member price is real, and it is real in the Indonesian shop, which is the only one with a
// checkout to spend it in.
assert.doesNotMatch(MESSAGES.en['cust.heroTitle'], /member price/i,
  'the English hero opens on a member price the English shop cannot charge');
// And no member price at all on the English account page (visitor audit, 13 Nov 2026): it said "Member
// prices apply in the Indonesian shop" three times, once with "where the checkout runs" — untrue since the
// English cart places orders. Nothing on that page offers a member price, so nothing needs explaining.
// cust.memberWaitingBody and cust.memberNow were deleted with the signed-out panel's steps (30 Dec 2026).
for (const key of ['cust.tab', 'cust.eyebrow', 'cust.heroBody']) {
  assert.doesNotMatch(MESSAGES.en[key], /member/i, `en.${key} talks about membership to a shop that has none: ${MESSAGES.en[key]}`);
}
assert.match(MESSAGES.en['cust.heroBody'], /cart/, 'the English account says where an order is placed');
// The rule is that someone holding an old code is still told the box is down there — not the wording.
// Pinned to the sentence, this failed the day the label was corrected: the field resolves the CUSTOMER
// code (SOLI...), and calling it an order code is what sent buyers holding DKT-... into a dead end.
// "pelanggan" since 13 Nov 2026: the page mixed "customer" and "pelanggan" for the same code.
assert.match(MESSAGES.id['cust.heroBody'], /[Kk]ode (customer|pelanggan) lama/, 'and still points the code-holder somewhere');
assert.match(MESSAGES.id['cust.heroBody'], /di bawah/, 'saying where the box is');

// --- 6. And the BOOT screen, which a phone sees before the nav exists ----------------------------------
// This guard's own header says the thing that regresses is "somebody putting Cek Order back", and its
// subject was one file. index.html was the other one: the boot fallback — what a phone shows while the
// app loads, and the ONLY thing it shows if the app never does — still linked to `Cek Order`, still
// titled the account "Cek order", and still listed the tab bar as it stood before the rename.
//
// It is plain script in the shell and cannot import the message file, so its list is necessarily a copy.
// That is what this checks: the copy has to equal what the nav actually renders.
const shell = readFileSync(join(root, '..', 'index.html'), 'utf8');

// The phone tab bar retired with the phone storefront (2026-10-31), and so did the three copies of it in
// the boot screen. What must not happen is a copy surviving the thing it copied: a boot list of tabs no
// screen renders is the drift this section was written for, in its purest form.
const fallbackLists = [...shell.matchAll(/items: \[('Beranda'[^\]]*)\]/g)];
assert.equal(fallbackLists.length, 0,
  'index.html still lists the retired phone tabs on its boot screen — there is no tab bar for it to match');
// The doors the boot screen offers have to be doors the header offers too. Since 2026-11-03 it offers
// none — the shop's boot screen is the wordmark alone (storefrontRegion.selfcheck runs it); the links
// this section counted lived in a builder nothing called. A door added back is held to the header.
const bootDoors = [...shell.matchAll(/href: route\.prefix \+ '(\/[\w-]+)'/g)].map((match) => match[1]);
for (const door of bootDoors) {
  assert.match(mobileNav, new RegExp(`to: '${door}'|to="${door}"`), `the boot screen offers ${door}, which the header does not`);
}

// --- 7. "Cek Order" is gone from everything a BUYER reads ----------------------------------------------
// Derived rather than listed, because the phrase came back in a file this guard was not looking at.
// The one survivor is an alert to DEKITO naming the Studio screen to open — "Cek Orders > Review
// bukti" is an instruction to the owner, not a name for the buyer's account.
const TELLS_THE_OWNER_WHERE_TO_LOOK = new Set(['utils/orderNotifier.js']);
const buyerSurfaces = [];
const walkSurfaces = (dir) => {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) { walkSurfaces(rel); continue; }
    if (!/\.(jsx|js)$/.test(entry.name) || entry.name.includes('.selfcheck.')) continue;
    if (TELLS_THE_OWNER_WHERE_TO_LOOK.has(rel)) continue;
    // Comments first, every time: MobileCommerceLayout carries the note explaining WHY the tab stopped
    // saying it, and a text search that counts that as a relapse is a guard nobody can satisfy.
    if (/Cek Order/.test(read(...rel.split('/')))) buyerSurfaces.push(rel);
  }
};
for (const dir of ['components', 'pages', 'layouts', 'hooks', 'utils', 'services', 'i18n']) walkSurfaces(dir);
if (/Cek Order/.test(stripComments(shell))) buyerSurfaces.push('index.html');
assert.deepEqual(buyerSurfaces, [],
  '"Cek Order" framed the account as tracking, which is what it DOES rather than why anyone opens one — '
  + `the reason is the price. It is back in:\n  ${buyerSurfaces.join('\n  ')}`);

console.log('memberAccountEntry selfcheck OK (a door to the account on every page — framed around the price in the shop that has a checkout, and around the order in the shop that does not))');
