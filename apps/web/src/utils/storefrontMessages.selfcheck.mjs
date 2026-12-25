// `node src/utils/storefrontMessages.selfcheck.mjs`
//
// The storefront speaks two languages out of one object, with no i18n library. That is the right size for
// two languages and ~200 strings — but the thing a library would have given for free is the thing that
// breaks silently here: a key added to Indonesian and forgotten in English renders an Indonesian sentence
// in the middle of the English shop, and nothing errors.
//
// So the pairing IS the guard. At runtime the lookup falls back to Indonesian on purpose — a blank button
// is worse than a foreign one — which is exactly why the build has to refuse what the runtime forgives.
process.env.TZ = 'Asia/Jakarta';

import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES, MESSAGE_KEYS, translate } from '../i18n/messages.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const read = (...parts) => stripComments(readFileSync(join(root, ...parts), 'utf8'));

// --- 1. Exactly two languages, and every key in both ------------------------------------------------------
assert.deepEqual(Object.keys(MESSAGES).sort(), ['en', 'id']);
const idKeys = Object.keys(MESSAGES.id).sort();
const enKeys = Object.keys(MESSAGES.en).sort();
assert.deepEqual(enKeys, idKeys,
  `every key must exist in both languages — missing in en: ${idKeys.filter((k) => !enKeys.includes(k))}; extra in en: ${enKeys.filter((k) => !idKeys.includes(k))}`);
assert.ok(idKeys.length, 'there are strings to translate');
assert.deepEqual(MESSAGE_KEYS.sort(), idKeys);

// --- 2. No empty or placeholder translations ---------------------------------------------------------------
// An empty English string renders a blank button and passes the pairing check above.
for (const language of ['id', 'en']) {
  for (const [key, value] of Object.entries(MESSAGES[language])) {
    assert.equal(typeof value, 'string', `${language}.${key} is a string`);
    assert.ok(value.trim().length > 0, `${language}.${key} is not empty`);
    assert.ok(!/^TODO|^FIXME|^\?+$/.test(value.trim()), `${language}.${key} is not a placeholder`);
  }
}

// --- 3. The English is not a copy of the Indonesian ----------------------------------------------------------
// A key "translated" by pasting the Indonesian is the same silent failure as a missing one, and the
// pairing check above cannot see it.
//
// This list was a length heuristic first — "short strings may match" — and a sabotage walked straight
// through it by putting "Stok Habis" into the English sold-out button. Short strings ARE the buttons.
// So the exemption is now a named list: every entry is a word that is genuinely the same in both
// languages, and adding one is a decision somebody has to write down.
const IDENTICAL_ON_PURPOSE = new Set([
  'pdp.checkout',     // the word Indonesian buyers use for this button
  'price.memberIs',   // "Member Rp 675.000" — "member" is the loanword in both
  'nav.bespokeShort', // "Bespoke" is the word used in both, and the tab has room for one
  'nav.info',         // same word, same meaning
  'cart.giftSlot',    // "Vial 2" — the word is the same in both and the number is the point (18 Nov 2026)
  'pay.link.wuTitle',   // "Western Union" is the company's name, not a description of it
  'pay.link.wireTitle', // "Wire USD (SWIFT)" — SWIFT is the network's name and "wire" is the word the
                        // bank form itself prints, in both languages
  'pay.link.fieldBank', // the label above a bank name, one word, the same one here
  'pay.link.fieldBic',  // an ISO code's name
  'bsp.eyebrow',        // "BESPOKE RITUAL" — the service's one name (11 Dec 2026)
  'about.bespoke',      // "Bespoke ritual" — the service's one name, in both shops (11 Dec 2026)
  'home.collabEyebrow', // "BESPOKE" — the section is named after the service, the same word in both (11 Dec 2026)
  'home.ngSignature',   // "— Dekito": a signature is not translated
  // home.tab left this list on 13 Nov 2026: it is also the WhatsApp card title of the bare domain, and
  // Dekito saw his Indonesian shop shared as "Artisan Perfumery Atelier by Dekito".
  'home.tabMobile',   // same
  'home.atelier',     // "atelier" is the word used in both, and it is the section's name
  'mood.woody.short', // Cedar · Vetiver · Mineral — three material names, identical in both
  // cart.voucher / bsp.voucher left this list on 13 Nov 2026: the Indonesian field is now "Kode" (voucher
  // OR member code, one field), the English one still "Voucher" (member codes are Indonesian-shop only).
  'cart.brief',       // "Brief" is the word used for a bespoke brief in both
  'cart.subtotal',    // Subtotal is Subtotal
  // Checkout: the same word is already used on Indonesian receipts and in Indonesian banking.
  'checkout.tab', 'checkout.eyebrow', 'checkout.title', 'checkout.whatsapp',
  'checkout.subtotal', 'checkout.total', 'mcheckout.auto', 'mcheckout.stepArea',
  // pay.tab left this list on 13 Nov 2026: the Indonesian payment tab is 'Pembayaran' now (third audit).
  // (journal.tab / .meta / .eyebrow left this list on 2026-11-02: since the redesign the Indonesian journal
  // is headed "Catatan Atelier", so an English tab and an English search snippet were no longer its name.)
  // pay.refresh left this list on 13 Nov 2026: the Indonesian button reads 'Muat ulang' (eighth audit).
  // 15 Nov 2026 (full copy review): the invoice, the bespoke stages, the quantity line and the app-install
  // words left this list — the Indonesian shop now says them in Indonesian (Pembeli, Parfum, Jml, Cetak,
  // Sampel, Persetujuan, Pasang…), as Dekito asked for every text a buyer sees.
  'pay.status',  // Status is Status
  // Payment providers are named, not translated: DOKU is DOKU and QRIS is QRIS on both sides.
  'paymethod.doku', 'paymethod.qris',
  // Bespoke: perfumery and commerce terms that are the same word on an Indonesian bottle.
  'bsp.label', 'bsp.material',
  'bsp.preorder', 'bsp.studioOrder', 'bsp.materialLabel', 'bsp.budgetLabel', 'bsp.preorderLabel',
  // The service's name in the menu and the footer, the same two words in both shops. The Indonesian
  // side read "Bespoke Ritual" until 2026-11-06, a capital none of the links beside it has.
  'nav.bespoke',
  // One numbering mark in both shops: the Indonesian side wrote "No." and the English "N°" (2026-11-07).
  'home.ngFeatNo',
  // The member account page: commerce and perfumery words an Indonesian receipt already prints in
  // English, plus the three bespoke production stages named the same way on both sides of the shop.
  'cust.voucherCode', 'cust.bp.formula', 'cust.label', 'cust.material', 'cust.order',
  // The invoice: an Indonesian invoice already prints these words in English, and the tab carries the
  // order number rather than a sentence.
  'inv.tab', 'inv.invoice', 'inv.total', 'inv.voucherCode',
  'inv.dashboard',
  'bsp.contactCopied',
  // A plus sign and a rupiah figure. There is nothing in it to translate.
  'bsp.optionExtra',
  // The install card: "install" is the loanword Indonesian phones already use, the brand name is the
  // SWIFT/BIC is the label printed on the form at every bank in both countries. Translating it would
  // mean inventing an Indonesian name for a code the sender has to type exactly as it is.
  'pay.swift',
  // The international quote block's bottom line. "Total" is the word on an Indonesian receipt and on an
  // English one, and it sits in a row whose other half is a dollar figure. THE CONDITION: only this one
  // key of the block — every other label in it differs between the two shops, including the five region
  // names, so an untranslated sibling still fails here rather than hiding behind this entry.
  'intlQuote.total',
  // One cart line of the WhatsApp order: "- {name} ({size}) x{quantity}: {price}". Four placeholders and
  // punctuation, no words to translate. THE CONDITION: its siblings — the draft around it, the labels on
  // the cart — all differ between the shops and still fail here if one is left untranslated.
  'export.waCartLine',
]);
for (const key of idKeys) {
  if (IDENTICAL_ON_PURPOSE.has(key)) {
    assert.equal(MESSAGES.en[key], MESSAGES.id[key],
      `${key} is on the identical-on-purpose list but the two no longer match — remove it from the list or fix one side`);
    continue;
  }
  assert.notEqual(MESSAGES.en[key], MESSAGES.id[key], `${key} still holds the Indonesian text in en`);
}

// --- 4. Placeholders must survive translation ------------------------------------------------------------------
// {name} dropped from one language is a sentence with a hole in it, in that language only.
//
// The exception is a key whose English half is deliberately a DIFFERENT SENTENCE rather than a
// translation — the rule that keeps this shop from promising abroad what it can only do at home. Such a
// key has no reason to carry the same holes, and every entry says why.
const DIFFERENT_SENTENCE_ON_PURPOSE = new Map([
  ['bsp.floor', 'the bespoke prices are one domestic set with no international variant, and the English '
    + 'bespoke path takes no payment at all — so the English half quotes no rupiah and needs no {price}'],
]);
for (const key of idKeys) {
  const holes = (text) => (String(text).match(/\{(\w+)\}/g) || []).sort();
  if (DIFFERENT_SENTENCE_ON_PURPOSE.has(key)) {
    // Still checked, from the other side: the exemption is only honest while the two really do differ.
    assert.notEqual(MESSAGES.en[key], MESSAGES.id[key],
      `${key} is exempt from placeholder parity as a different sentence, but the two are now identical`);
    continue;
  }
  assert.deepEqual(holes(MESSAGES.en[key]), holes(MESSAGES.id[key]), `${key} carries the same placeholders in both`);
}
assert.equal(translate('en', 'welcome.heading'), MESSAGES.en['welcome.heading']);
assert.equal(translate('id', 'welcome.heading'), MESSAGES.id['welcome.heading']);
// The runtime forgives what the build refuses.
assert.equal(translate('en', 'tidak.ada'), 'tidak.ada', 'an unknown key renders as itself, never as blank');
assert.equal(translate('xx', 'welcome.heading'), MESSAGES.id['welcome.heading'], 'an unknown region falls back to Indonesian');
assert.equal(translate('en', 'welcome.heading', { unused: 1 }), MESSAGES.en['welcome.heading']);

// --- 5. The English welcome page must NOT offer a member discount ------------------------------------------------
// An international buyer pays the export price, and signing in does not lower it — the member discount is
// an Indonesian-order thing. Offering one here is the same bait-and-switch the export panel exists to
// prevent, wearing a friendlier face. This is a promise about money, so it is asserted rather than trusted.
assert.doesNotMatch(MESSAGES.en['welcome.lead'], /member|discount|\b10%/i,
  'the English lead must not promise a member price an international order cannot get');
assert.doesNotMatch(MESSAGES.en['welcome.signIn'], /member|discount/i,
  'nor may the English sign-in button');
assert.match(MESSAGES.id['welcome.lead'], /member/i, 'the Indonesian one still does, because there it is true');

// And the card's code is the same shape of promise. It is redeemed in the CART, and the English shop has
// none since #206 — so an English reader must never be told to type it at checkout. The note is gated to
// the Indonesian shop in WelcomePage, and its English words are a different, true sentence for the day
// somebody edits that gate.
{
  const welcomePage = read('pages', 'WelcomePage.jsx');
  assert.match(welcomePage, /const \{ isInternational \} = useStorefrontRegion\(\);/,
    'the welcome page must read the chosen shop, not guess at it');
  assert.match(welcomePage, /\{isInternational \? null : \(/,
    'the card-code note must be gated: the English shop has no cart to redeem it in');
  // The gate has to be around the NOTE, not merely present in the file.
  const gate = welcomePage.slice(welcomePage.indexOf('{isInternational ? null : ('));
  assert.ok(gate.indexOf("t('welcome.voucherBody')") > 0 && gate.indexOf("t('welcome.voucherBody')") < 700,
    'the gate does not actually wrap the card-code note');

  for (const key of ['welcome.voucherEyebrow', 'welcome.voucherBody']) {
    assert.ok(MESSAGES.id[key] && MESSAGES.en[key], `${key} exists in both shops`);
  }
  assert.doesNotMatch(MESSAGES.en['welcome.voucherBody'], /checkout|cart|type the code|enter the code/i,
    'the English note must not send a reader to a cart that shop does not have');
  // "masuk" alone is not the rule: "Masukkan di keranjang" contains it while saying nothing about an
  // account, and a sabotage that dropped the account sentence walked past on that word.
  assert.match(MESSAGES.id['welcome.voucherBody'], /\bakun\b/i,
    'the Indonesian note must name the ACCOUNT — being tied to one is the whole reason the code gets refused');
  assert.match(MESSAGES.id['welcome.voucherBody'], /masuk ke akun|setelah kamu masuk/i,
    'and it must say signing in is what activates it, not merely that an account exists');

  // Neither may repeat the code or the rupiah. Both live in the voucher row, the card is printed on paper
  // nobody can edit, and a page that restates them is a third version of the truth waiting to go stale.
  for (const key of ['welcome.voucherEyebrow', 'welcome.voucherBody']) {
    for (const lang of ['id', 'en']) {
      assert.doesNotMatch(MESSAGES[lang][key], /\bRp\s?[\d.]{3,}|\b\d{2}\.\d{3}\b/,
        `${lang} ${key} names the amount — that belongs to the voucher row, not to a page`);
      // Any run of 6+ capitals that is not a word this copy uses is a voucher code being repeated.
      const shouty = (MESSAGES[lang][key].match(/\b[A-Z]{6,}\b/g) || []).filter((word) => !['KARTUMU'].includes(word));
      assert.deepEqual(shouty, [],
        `${lang} ${key} looks like it repeats a voucher code (${shouty.join(', ')}) — the card is already printed with it`);
    }
  }
}

// --- 6. The language comes from the region, never from a second guess ---------------------------------------------
const hook = read('hooks', 'useTranslate.js');
assert.match(hook, /const \{ region, isInternational \} = useStorefrontRegion\(\);/,
  'strings follow the chosen shop');
assert.doesNotMatch(hook, /detectOverseasVisitor|navigator\.language|Intl\./,
  'and never detect for themselves — one paragraph English and the button under it Indonesian is the failure');

// --- 7. Studio stays out of it -------------------------------------------------------------------------------------
// Translating admin screens is work with one reader, who speaks Indonesian. Worse, a Studio screen
// pulled into the storefront's message file starts flipping language with the buyer's switch.
const studioPages = readdirSync(join(root, 'pages'))
  .filter((name) => /^(Studio|Product(List|Create|Edit)|CatalogCuration|Batch|Order|Formula|RawMaterial)/.test(name) && name.endsWith('.jsx'));
assert.ok(studioPages.length, 'there are Studio pages to check');
for (const page of studioPages) {
  assert.doesNotMatch(read('pages', page), /useTranslate|@\/i18n\/messages/,
    `${page} is a Studio screen and must not read the storefront's messages`);
}

// --- 8. The page that proves the mechanism actually uses it ------------------------------------------------------------
const welcome = read('pages', 'WelcomePage.jsx');
assert.match(welcome, /const \{ t \} = useTranslate\(\);/, 'WelcomePage translates');
for (const literal of ['DARI KARTU DI PAKETMU', 'Terima kasih sudah memilih Solivagant', 'Lihat koleksi dulu']) {
  assert.ok(!welcome.includes(`>${literal}`) && !welcome.includes(`"${literal}"`),
    `"${literal}" must come from the message file, not sit hardcoded in the page`);
}
// Held as "every welcome.* key is rendered by the page", not as a count. A number here is a number that
// goes stale: adding the card-code note took it from 8 to 10 and the check failed on a correct change,
// which is how a guard teaches people to edit the guard instead of reading it.
{
  const used = new Set((welcome.match(/t\('(welcome\.[\w.]+)'/g) || []).map((hit) => hit.slice(3, -1)));
  const defined = MESSAGE_KEYS.filter((key) => key.startsWith('welcome.'));
  const unused = defined.filter((key) => !used.has(key));
  assert.deepEqual(unused, [],
    `these welcome keys exist but nothing on the page renders them: ${unused.join(', ')}`);
  assert.deepEqual([...used].filter((key) => !defined.includes(key)), [],
    'the page asks for a welcome key that is not in MESSAGES — translate() would print the key itself');
}

// --- 9. The product page leaves no Indonesian behind ------------------------------------------------------
// A page that is 90% translated is worse than one that is not: the buyer stops trusting the parts that
// ARE English. Both surfaces are scanned for the literals that used to sit in them.
const LEFTOVERS = [
  'Memuat produk', 'Keranjang sudah diperbarui', 'Lihat cart', 'COCOK DIPAKAI', 'UKURAN',
  'Stok Habis', 'Sudah di Keranjang', 'Tambah ke Keranjang', 'MUNGKIN KAMU SUKA',
  'Signature tenang lainnya', 'Intensitas ', 'Tidak ditemukan -', 'masuk ke keranjang',
  'Masukkan keranjang', 'Stok habis', 'Preview admin', 'PIRAMIDA AROMA', 'Harga member',
  'Masuk dengan Google', 'Tersisa ', 'Pembuka ·', 'Inti ·', 'Dasar ·',
  // catalogue
  'KOLEKSI FRAGRANCE', 'Objek parfum terbatas', 'Cari notes, mood', 'Tidak ada fragrance',
  'Koleksi belum bisa dimuat', 'Katalog belum bisa dimuat', 'sedang habis', 'stok habis',
  'Pakai untuk momen apa', 'Filter berdasarkan', 'Koneksi ke server gagal', 'Coba muat ulang',
  'Ditambahkan', '> Keranjang<', 'kategori',
  // shell
  'Semua Fragrance', 'Bespoke Ritual', 'Berdasarkan Family', 'Lainnya', 'Akun member',
  'Lacak Pesanan', 'Masuk untuk harga member', 'Tutup menu', 'Buka menu', 'Beranda',
  'Atelier Parfum Artisan', 'WhatsApp atelier', 'Tetap terhubung', 'Email kamu', 'Langganan',
  'Menyiapkan Solivagant', 'Sebentar, halaman', 'KENAPA BELI LANGSUNG', 'Yang tidak kamu dapat',
  'Halo Solivagant', 'Navigasi', 'Artikel',
  // home
  'ATELIER PARFUM ARTISAN', 'Karya olfaktori', 'Harga member, langsung', 'KOLEKSI SAAT INI',
  'Fragrance pilihan', 'Lihat Koleksi', 'Lihat semua', 'Geser kiri', 'Geser kanan',
  'Koleksi baru sedang disiapkan', 'JELAJAHI', 'Temukan arah', 'Baca Selengkapnya', 'Baca jurnal',
  'Lihat koleksi', 'Lihat Koleksi',
  // payment + tracking
  'Lacak pesanan', 'Buka katalog', 'Total bayar', 'Bukti transfer', 'Rekening tujuan',
  'Menunggu pembayaran', 'Belum ada sesi', 'Mulai dari cart', 'Nomor resi', 'Progres pesanan',
  'Masukkan nomor order', 'Gunakan nomor order', 'Halaman tidak ditemukan', 'Kembali ke Beranda',
  // cart
  'Tinjau fragrance', 'Keranjang masih kosong', 'RINGKASAN', 'Ringkasan pesanan', 'Punya kode voucher',
  'Setelah voucher', 'Ongkir dihitung', 'Lanjut ke Checkout', 'Tambah Produk Dulu', 'Lanjut Belanja',
  'LENGKAPI RITUALMU', 'Mungkin kamu suka', 'Mulai belanja', 'Kode voucher', 'Hapus voucher',
  'Kurangi jumlah', 'Tambah jumlah', 'Keranjang kosong', 'Rekomendasi', 'Ready stock', 'Tambah aroma',
  'Aroma bespoke', 'Aksi keranjang', 'Pengiriman ke luar negeri tidak',
  // checkout
  'INFORMASI PEMBELI', 'Kode customer', 'Nama lengkap', 'Alamat pengiriman', 'Pilih kurir',
  'Area tujuan', 'Mencari ongkir', 'Metode pembayaran', 'Catatan pengiriman', 'RINGKASAN PESANAN',
  'Kembali ke Cart', 'Buat Pesanan', 'Produk yang dipilih', 'Belum ada produk', 'Jawaban keamanan',
  'Nama pembeli', 'wajib diisi', 'belum valid', 'Masuk dengan Google', 'Memproses', 'Lengkapi',
  'Total bayar', 'Edit keranjang', 'Pakai alamat terakhir', 'Kirim ke alamat baru', 'Pilih area lain',
  'Ongkir dipakai', 'Dipakai sebelum', 'Subtotal setelah', 'Hapus item tidak', 'Bayar sekarang',
  'Cek kode', 'Estimasi mengikuti', 'Buka katalog', 'Masih perlu', 'Langkah ',
  'Tenang & Minimal', 'Hangat & Nostalgia', 'Gelap & Moody', 'Lembut & Romantis',
  'Aroma sebagai', 'Konsultasi bespoke', 'Catatan lapangan', 'Parfum artisan yang',
  'Rasa di Atas Formula', 'Kami tidak mengejar', 'Konsultasi Bespoke', 'KOLABORASI',
  'Mari berkolaborasi', 'Untuk kolaborasi', 'Hubungi WhatsApp', 'Halo Dekito',
  'Perfumer bekerja', 'Atelier Solivagant',
];
for (const file of [
  ['pages', 'PaymentPage.jsx'],
  ['pages', 'PublicTrackingPage.jsx'],
  ['pages', 'CustomerPortalPage.jsx'],
  ['pages', 'NotFoundPage.jsx'],
  ['pages', 'PublicJournalPage.jsx'],
  ['pages', 'PublicJournalArticlePage.jsx'],
  ['pages', 'CheckoutPage.jsx'],
  ['pages', 'CartPage.jsx'],
  ['components', 'storefront', 'InternationalCheckoutNotice.jsx'],
  ['pages', 'HomePage.jsx'],
  ['components', 'storefront', 'PublicHeader.jsx'],
  ['components', 'storefront', 'StorefrontFooter.jsx'],
  ['components', 'storefront', 'StorefrontLoadingState.jsx'],
  ['components', 'storefront', 'WhyBuyDirect.jsx'],
  ['pages', 'CatalogPage.jsx'],
  ['components', 'storefront', 'WearFilter.jsx'],
  ['components', 'storefront', 'StaleCatalogNotice.jsx'],
  ['pages', 'PublicProductDetailPage.jsx'],
  ['components', 'storefront', 'ScentPyramid.jsx'],
  ['components', 'storefront', 'PriceNote.jsx'],
  ['components', 'storefront', 'OverseasInquiryButton.jsx'],
  ['utils', 'stockScarcity.js'],
]) {
  const source = read(...file);
  for (const literal of LEFTOVERS) {
    assert.ok(!source.includes(literal),
      `${file.join('/')} still hardcodes "${literal}" — it must come from the message file`);
  }
  assert.match(source, /useTranslate\(\)|\btranslate\b/, `${file.join('/')} reads the message file`);
}

const PAGES_FULLY_TRANSLATED = [
  ['pages', 'PaymentPage.jsx'], ['pages', 'PublicTrackingPage.jsx'], ['pages', 'NotFoundPage.jsx'],
  // /pay/<token>: how to pay ONE order. Mostly read by an overseas buyer — the Wise, Western Union and
  // SWIFT routes are theirs — but a domestic order settled by manual transfer can be sent the same link,
  // so both halves are real translations rather than one language with a note.
  ['pages', 'PaymentInstructionsPage.jsx'],
  // /help: order, shipping, tracking, a broken parcel, privacy, contact — in both shops (13 Nov 2026).
  ['pages', 'HelpPage.jsx'],
  // /terms and /privacy, in both shops (26 Dec 2026).
  ['pages', 'LegalPage.jsx'],
  // /reviews: verified buyer reviews, in both shops (20 Nov 2026).
  ['pages', 'ReviewsPage.jsx'],
  // One component behind /about and /mobile/about, in both shops. The English half is the one a
  // fragrance-database editor reads, so an untranslated line here reaches exactly the reader it must not.
  ['pages', 'AboutPage.jsx'],
  ['pages', 'PublicJournalPage.jsx'],
  ['pages', 'PublicJournalArticlePage.jsx'],
  ['pages', 'CheckoutPage.jsx'],
  ['pages', 'CartPage.jsx'],
  // The English shop's carts, one address with the domestic ones (ByShop in App.jsx) and a different
  // till: dollars, a destination, WhatsApp.
  ['pages', 'InternationalCartPage.jsx'],
  ['pages', 'CatalogPage.jsx'],
  ['pages', 'PublicProductDetailPage.jsx'],
  // Replaces the product page entirely for a product with a story, so none of the checks aimed at
  // PublicProductDetailPage ever looked at it. It reached the English shop the day Ayang-ayang got an
  // English letter, still saying "Tambah ke Keranjang".
  ['pages', 'HomePage.jsx'],
  ['pages', 'WelcomePage.jsx'],
  ['pages', 'BespokePage.jsx'],
  ['pages', 'CustomerPortalPage.jsx'],
  ['pages', 'CustomerInvoicePage.jsx'],
  // No copy of its own — three already-translated tabs in one keep-alive shell. Listed so the App.jsx
  // guard below can see it, and so it stays covered if copy ever lands in it.
];

// A third way to leak, invisible to both checks above: rendering the KEY instead of translating it.
// `{item.labelKey}` puts the literal text "nav.home" on the screen — no Indonesian, no missing key, and
// the page still looks structurally fine. A sabotage did exactly that to the phone's bottom tabs.
// The page list is PAGES_FULLY_TRANSLATED itself: a hand-kept second list is a list that falls behind,
// and it did — the account page's timeline printed `{step.labelKey}` past a sabotage because this loop
// had never heard of it.
for (const file of [
  ...PAGES_FULLY_TRANSLATED,
  ['components', 'storefront', 'WhyBuyDirect.jsx'],
  ['components', 'storefront', 'PublicHeader.jsx'],
  ['components', 'storefront', 'StorefrontFooter.jsx'],
  ['components', 'storefront', 'WearFilter.jsx'],
]) {
  // React `key=` props legitimately use the message key as an identity — it is never shown — so they are
  // removed before the scan. So are `labelKey=` props (18 Nov 2026): they hand the KEY to a component that
  // translates it (MemberAskLink), which is the opposite of printing it. What is left is text the browser
  // would print.
  const source = read(...file).replace(/\b(?:key|labelKey)=\{[^}]*\}/g, '');
  // Named suffixes, not "anything ending in Key": `{selectedVariantKey}` is a variant id, not a message
  // key, and a regex broad enough to catch it would cry wolf until someone deletes this check.
  const rendered = source.match(/\{\s*\w+\.(?:label|title|body|cta|name|notes|caption)Key\s*\}/g) || [];
  assert.deepEqual(rendered, [],
    `${file.join('/')} renders a message KEY instead of translating it: ${rendered.join(', ')}`);
}

// The strongest rule of the three, and the one that needs no list at all: on a fully translated page,
// any run of TEXT between tags that is not an expression is untranslated copy — in whichever language it
// happens to be. 20 characters is the floor; below that it is usually punctuation or a unit.
//
// A sabotage put the whole 404 body back as plain text and walked past the phrase list, because no list
// of Indonesian sentences can contain every sentence Dekito might write.
const PROSE_ALLOWED = new Set([
  'RAW MATERIAL HIGHLIGHTS', // a perfumery heading, printed in English on the Indonesian page already
  // Words that are the same in both shops. The floor below is 4 characters, not 20, because "Cari",
  // "Buka", "Terbit" and "Tampilkan lagi" were all sitting on live pages under the old floor — so short
  // English words now have to be named here instead of being waved through by their length.
  'Total', 'Bank', 'Item', 'Journal', 'Voucher', 'VOUCHER', 'Checkout', 'CHECKOUT', 'SOLIVAGANT',
  'Top', 'Heart', 'Base', // the perfumery pyramid, English on the Indonesian page already
  '- SOLIVAGANT',         // the brand suffix on a <title>, the same in both shops
]);
// The buyer-facing pages that are fully translated. Every structural check below runs across all of
// them, so a page added to this list is a page that can no longer leak quietly — and a page left OFF
// it is the gap to look for first when something Indonesian turns up in the English shop.

// The scan itself, named once. The App-shell check at the bottom of this file runs the same rule over
// components that are not pages, and a second copy of a regex this hard-won is a second copy that will
// be relaxed on its own.
const untranslatedProse = (source) => (
  // Newlines are allowed INSIDE the run: JSX puts long sentences on their own line between the tags, and
  // a regex that stopped at \n missed every one of them — including a whole mobile journal lead that the
  // browser then showed in Indonesian. Only < > { } end a run of text.
  // `{` and `}` bound a run of text as well as `<` and `>`: "Masuk sebagai {email} — data terisi
  // otomatis" never touches a tag on either side of its words, and a regex that only looked between tags
  // saw none of it. That is how the payment page's whole thank-you sentence stayed Indonesian.
  (source.match(/[>}][^<>{}]{4,}?[<{]/g) || [])
    .map((hit) => hit.slice(1, -1).replace(/\s+/g, ' ').trim())
    // The floor applies to the TEXT, not to the indentation around it: a lone "(" padded by a newline
    // and twenty spaces is JSX code, not a sentence a browser prints. Four characters, because a 20-char
    // floor let "Cari", "Buka", "Terbit", "Wajib", "Belanja" and "Tampilkan lagi" ship to production.
    .filter((hit) => hit.length >= 4 && /[A-Za-zÀ-ÿ]{3}/.test(hit))
    // A `>` or `}` inside JS — `x > 0; return (`, `} catch (error) {` — is not markup. Text a browser
    // prints carries none of ; = ( ) ` $.
    .filter((hit) => !/[;=()`$]/.test(hit))
    // Fragments of a ternary that happen to span a `>` are code, not text: they carry ?, : or an
    // identifier path. Text a browser prints never does.
    .filter((hit) => {
      if (!hit || PROSE_ALLOWED.has(hit)) return false;
      // Object keys in JS — `, pending:`, `, publisher:` — are code that happens to span a `>` or `}`.
      // Only the comma gives them away: excluding every `identifier:` instead would also excuse "Area:",
      // which is a label a buyer reads, and a sabotage proved it walks straight past.
      if (/^,/.test(hit)) return false;
      // A LABEL ending in a colon is text a browser prints: "Batas bayar: {waktu}", "Area: {label}".
      // Rejecting every hit containing a colon as a ternary fragment hid six of those in five files,
      // in the shop's own language, on pages the English storefront can open. Test the ternary shape on
      // what is left once a trailing colon is taken off.
      const body = hit.replace(/:\s*$/, '');
      return !/^[\s&;a-z:?.]*$/.test(body) && !/[?:]|\w\?\.|\w\.\w/.test(body);
    })
);

for (const file of PAGES_FULLY_TRANSLATED) {
  const prose = untranslatedProse(read(...file));
  assert.deepEqual(prose, [],
    `${file.join('/')} renders untranslated prose: ${prose.join(' | ')}`);
}

// A list of Indonesian phrases can never be complete — a sabotage put `label: 'Nama'` back into the
// checkout steps and walked past it, because no list contains every word Dekito might have written.
//
// So this is structural instead: on a buyer-facing page, a prop that carries COPY — label, title,
// description, action, placeholder, aria-label — must never be a bare capitalised string literal. Those
// are always untranslated text, whatever language they happen to be in.
for (const file of [
  ['pages', 'CheckoutPage.jsx'],
  ['pages', 'CartPage.jsx'],
  ['pages', 'PaymentPage.jsx'],
  ['pages', 'PublicTrackingPage.jsx'],
  ['pages', 'NotFoundPage.jsx'],
]) {
  const source = read(...file);
  const literals = source.match(/(?:label|title|description|action|placeholder|aria-label)\s*[:=]\s*["'][A-ZÀ-ÿ][^"']{1,60}["']/g) || [];
  assert.deepEqual(literals, [],
    `${file.join('/')} passes copy as a bare string literal: ${literals.join(' | ')}`);
}

// Scanning for Indonesian LITERALS cannot see this one: `{option.label}` contains no Indonesian text at
// all, and the words arrive from productWear.js at runtime. A sabotage walked straight through the
// literal scan by swapping labelKey back to label in the filter pills.
//
// So the storefront is forbidden from reading the Indonesian `label` at all. Studio reads it; the
// storefront reads `labelKey` and translates.
for (const file of [
  ['pages', 'HomePage.jsx'],
  ['components', 'storefront', 'WhyBuyDirect.jsx'],
  ['components', 'storefront', 'StorefrontFooter.jsx'],
  ['components', 'storefront', 'WearFilter.jsx'],
  ['pages', 'CatalogPage.jsx'],
  ['pages', 'PublicProductDetailPage.jsx'],
]) {
  const source = read(...file);
  assert.doesNotMatch(source, /\.label\b(?!Key)/,
    `${file.join('/')} must read labelKey and translate it — reading .label prints Indonesian with no literal to find`);
}
assert.match(read('components', 'product', 'WearPicker.jsx'), /\.label\b(?!Key)/,
  'Studio still reads the Indonesian label, which is the point of keeping both');

// The payment methods are the same trap one module over: cartService exports label/description in
// Indonesian, Studio and the order records need them that way, and four storefront pages were rendering
// them raw — "Transfer sesuai total bayar" was live on the English phone checkout. The storefront reads
// labelKey/descriptionKey; the Indonesian strings stay for everything that is not a buyer's screen.
for (const file of [
  ['pages', 'CheckoutPage.jsx'],
  ['pages', 'BespokePage.jsx'],
]) {
  const source = read(...file);
  const raw = source.match(/\bmethod\.(?:label|description)\b(?!Key)/g) || [];
  assert.deepEqual(raw, [],
    `${file.join('/')} renders a payment method's Indonesian text: ${raw.join(' | ')} — read labelKey/descriptionKey`);
}
const cart = read('services', 'cartService.js');
for (const key of ['paymethod.manual', 'paymethod.manualBody', 'paymethod.doku', 'paymethod.dokuBody', 'paymethod.qris', 'paymethod.qrisBody']) {
  assert.ok(cart.includes(`'${key}'`), `cartService must point a payment method at ${key}`);
  assert.ok(MESSAGES.id[key] && MESSAGES.en[key], `${key} exists in both languages`);
}

// The wear chips take the translator too, and Studio keeps a separate function with the Indonesian
// labels — collapsing the two is how "Malam spesial" ends up in the English shop.
const wear = read('utils', 'productWear.js');
assert.match(wear, /export const describeWear = \(wear, translate\) => \{\s*if \(typeof translate !== 'function'\) return \[\];/,
  'the storefront chips require a translator');
assert.match(wear, /export const describeWearStudio = \(wear\) =>/, 'and Studio has its own');
assert.match(read('components', 'product', 'ProductWearTagger.jsx'), /describeWearStudio\(wear\)/,
  'which is what the Studio tagger uses');

// A JSX expression whose whole content is a long string literal is copy too — `{"Tentang memori..."}`
// renders exactly like text between tags, but the prose check above never sees it, because the browser's
// text is inside braces. A sabotage swapped a t() call for one and walked straight past.
for (const file of PAGES_FULLY_TRANSLATED) {
  const source = read(...file);
  const literals = source.match(/\{\s*["'][^"']{20,}["']\s*\}/g) || [];
  assert.deepEqual(literals, [],
    `${file.join('/')} renders a bare string literal as copy: ${literals.join(' | ')}`);
}

// Every *Key value must be a key that EXISTS. `labelKey: 'Harian'` looks right, passes the raw-key check
// (it is not rendered bare), and renders the Indonesian word itself — because translate() falls back to
// the key when it finds nothing. A sabotage did exactly that to the bespoke occasion list.
{
  const keyed = [
    ...PAGES_FULLY_TRANSLATED,
    ['data', 'storefront.js'],
    ['data', 'whyDirect.js'],
    ['utils', 'productWear.js'],
    ['components', 'storefront', 'PublicHeader.jsx'],
    ['components', 'storefront', 'StorefrontFooter.jsx'],
    ['components', 'storefront', 'ScentPyramid.jsx'],
  ];
  for (const file of keyed) {
    const source = read(...file);
    const used = [...source.matchAll(/\b\w*(?:label|title|body|cta|name|notes|caption|step)Key\s*:\s*'([^']+)'/gi)]
      .map((match) => match[1]);
    const unknown = used.filter((key) => !Object.prototype.hasOwnProperty.call(MESSAGES.id, key));
    assert.deepEqual(unknown, [],
      `${file.join('/')} points a *Key at something that is not a message key: ${unknown.join(', ')} — translate() falls back to the key itself, so it would render as that text`);
  }
}

// The *Key check above reads the PROPERTY name, so it never looks inside `const orderStatusKeys = {
// processing: 'cust.st.processing' }` — the property there is the status, not a *Key. A sabotage put the
// Indonesian word back as the value and walked past, because translate() renders an unknown key as itself.
//
// So a map NAMED for keys must hold nothing but keys.
for (const file of PAGES_FULLY_TRANSLATED) {
  const source = read(...file);
  for (const map of source.matchAll(/const \w*Keys\s*=\s*\{([^}]*)\}/g)) {
    const values = [...map[1].matchAll(/:\s*'([^']+)'/g)].map((hit) => hit[1]);
    const unknown = values.filter((key) => !Object.prototype.hasOwnProperty.call(MESSAGES.id, key));
    assert.deepEqual(unknown, [],
      `${file.join('/')} has a *Keys map holding something that is not a message key: ${unknown.join(', ')}`);
  }
}

// A translator parameter must never carry a DEFAULT. Three helpers now take `t` because they run outside
// a component — getScarcityLabel, describeWear, formatDate — and each time, a default that quietly
// returns Indonesian would print it into the English shop with nothing to flag it. A sabotage did exactly
// that to the journal's date helper and walked past every other check here, because the Indonesian never
// appears as rendered text: it hides in a parameter list.
for (const file of [
  ['utils', 'stockScarcity.js'],
  ['utils', 'productWear.js'],
  ['pages', 'PublicTrackingPage.jsx'],
  ['pages', 'PaymentPage.jsx'],
]) {
  const source = read(...file);
  const defaults = source.match(/[,(]\s*t\s*=\s*[^,)]+/g) || [];
  assert.deepEqual(defaults, [],
    `${file.join('/')} gives the translator a default: ${defaults.join(' | ')} — silence is the only safe fallback`);
}

// getFriendlyShippingErrorKey returns a KEY and takes no translator. Adding a `t` parameter in front of
// its fallback silently shifts every caller's argument by one, so the specific fallback key becomes the
// translator and the generic default is used instead — a wrong message, in the right language.
for (const file of [['pages', 'BespokePage.jsx']]) {
  assert.match(read(...file), /const getFriendlyShippingErrorKey = \(error, fallbackKey = 'bsp\.areaSearchFailed'\) =>/,
    `${file.join('/')}: the shipping-error helper returns a key and takes no translator`);
}

// The scarcity line takes the translator and has NO default. A default would print Indonesian into the
// English shop and nothing would say so.
const scarcity = read('utils', 'stockScarcity.js');
// (The third argument, the unit, came on 18 Nov 2026 for discovery sets; the translator still has no default.)
assert.match(scarcity, /export const getScarcityLabel = \(stock, translate(, \{ unit = 'bottle' \} = \{\})?\) =>/, 'the translator is required');
assert.match(scarcity, /if \(typeof translate !== 'function'\) return '';/, 'and silence without it');

// A label paired with a runtime value is copy, and it hides from every check above: `['Aroma', item?.notes]`
// has no JSX tags around it, sits in no label= prop, and is short enough to duck the 20-character prose
// floor. The account page builds its bespoke rows exactly that way, and a sabotage put 'Aroma' back.
//
// The shape is specific on purpose: a capitalised literal followed by an EXPRESSION. `['Woody', 'Citrus']`
// and `['GoPay', 'OVO']` are lists of values, not label/value pairs, and stay legal.
for (const file of PAGES_FULLY_TRANSLATED) {
  const pairs = read(...file).match(/\[\s*'[A-ZÀ-ÿ][^']{2,40}'\s*,\s*[A-Za-z_$][\w$]*[.?[]/g) || [];
  assert.deepEqual(pairs, [],
    `${file.join('/')} labels a value with a bare string literal: ${pairs.join(' | ')}`);
}

// Dates are text too. `Intl.DateTimeFormat('id-ID')` prints "15 Agu 2026" — Agu, Okt, Des and Mei are
// Indonesian words, on an English page, with no string literal anywhere to find them by. The locale
// belongs in the message file like every other word, so the page reads it through the translator.
// (NumberFormat('id-ID') stays: the price is in rupiah in both shops, and 1.400.000 is the right shape.)
for (const file of PAGES_FULLY_TRANSLATED) {
  const pinned = read(...file).match(/Intl\.DateTimeFormat\('id-ID'/g) || [];
  assert.deepEqual(pinned, [],
    `${file.join('/')} pins the date format to Indonesian — read t('fmt.dateLocale') instead`);
}
assert.equal(MESSAGES.id['fmt.dateLocale'], 'id-ID', 'the Indonesian shop formats dates in Indonesian');
assert.equal(MESSAGES.en['fmt.dateLocale'], 'en-GB', 'the English shop does not');

// A template literal is the fourth way copy hides. `${code} disalin` has no tags around it, no quotes the
// literal scan matches, and each Indonesian word is too short for the prose floor — and six of them were
// sitting on the payment page, live, after that page was declared fully translated.
//
// Strip the ${...} holes, then look at what the author actually typed. Tailwind class lists, paths,
// selectors and template-built ids all carry - / [ ] # ? = _ { } < >, and a bare identifier like
// `product` carries no space. A sentence carries letters AND a space and none of that punctuation.
const TEMPLATE_COPY_ALLOWED = new Set([
  'ETA ',              // the courier's own abbreviation, printed the same way in both shops
  'Bespoke perfume: ', // the order ITEM NAME written into the database, not text on a screen
  ' bottle',           // same — part of the stored bespoke item name
]);
for (const file of PAGES_FULLY_TRANSLATED) {
  const sentences = (read(...file).match(/`[^`]*`/g) || [])
    .map((hit) => hit.slice(1, -1).replace(/\$\{[^{}]*\}/g, ''))
    .filter((hit) => !/[/\[\]#?={}<>_-]|\n/.test(hit))
    .filter((hit) => /[A-Za-zÀ-ÿ]{3,}/.test(hit) && /\s/.test(hit))
    .filter((hit) => !TEMPLATE_COPY_ALLOWED.has(hit));
  assert.deepEqual(sentences, [],
    `${file.join('/')} builds copy in a template literal: ${sentences.map((hit) => JSON.stringify(hit)).join(' | ')}`);
}

// The list above is only as good as the day somebody last edited it. A new buyer route added to App.jsx
// gets none of the checks in this file and nothing says so — the account page sat unlisted for weeks and
// its timeline printed a raw key past a sabotage because of it.
//
// So the router is the source of truth: every route that a BUYER can open — not under /studio, not behind
// ProtectedRoute, not a bare redirect — must name a component that appears in PAGES_FULLY_TRANSLATED.
{
  const app = read('App.jsx');
  // Studio's own sign-in and password-reset screens. They are the door into the admin app, which stays
  // Indonesian on purpose — no buyer is ever sent to them.
  const STUDIO_AUTH = new Set(['LoginPage', 'MobileLoginPage', 'ResetPasswordPage']);
  // A component that renders nothing but a <Navigate>. It has no copy to translate.
  // RetiredMobileStorefront (2026-10-31): the old phone-shop addresses, each a <Navigate> to its page.
  const REDIRECT_ONLY = new Set(['RootRedirect', 'RetiredMobileStorefront']);
  // Wrappers that carry no copy of their own and hand through to the page inside them. Looked THROUGH
  // rather than skipped: the page they wrap still has to be fully translated, and reading the wrapper's
  // name instead would quietly exempt four buyer pages from every check in this file.
  // ByShop wraps TWO pages — one per shop — and both must be translated, so every component inside a
  // route is checked, not just the first.
  const PASS_THROUGH = new Set(['DomesticOnly', 'ByShop']);

  const translated = new Set(PAGES_FULLY_TRANSLATED.map((file) => file[file.length - 1].replace('.jsx', '')));
  const unguarded = [];
  for (const route of app.matchAll(/<Route\s+path="([^"]+)"\s+element=\{([\s\S]*?)\}\s*\/>/g)) {
    const [, path, element] = route;
    if (/ProtectedRoute|RequireAuth/.test(element)) continue;
    if (path.startsWith('/studio') || path.startsWith('/mobile/studio')) continue;
    const components = [...element.matchAll(/<(\w+)/g)]
      .map((match) => match[1])
      .filter((name) => !PASS_THROUGH.has(name) && name !== 'Navigate');
    for (const component of components) {
      if (STUDIO_AUTH.has(component) || REDIRECT_ONLY.has(component)) continue;
      if (!translated.has(component)) unguarded.push(`${path} -> ${component}`);
    }
  }
  assert.deepEqual(unguarded, [],
    `these buyer routes render a page that is not in PAGES_FULLY_TRANSLATED, so none of the checks in this file ever look at it: ${unguarded.join(' | ')}`);
  // And the parse has to actually find routes: a regex that silently matched nothing would pass forever.
  assert.ok((app.match(/<Route\s+path="/g) || []).length > 30, 'the App.jsx route scan must actually find the routes');
}

// Every source file under a directory, minus the checks themselves. Used by the two structural scans
// below, which both have to look at files no hand-kept list would have remembered to include.
const walk = (dir, out = []) => {
  for (const entry of readdirSync(join(root, ...dir), { withFileTypes: true })) {
    if (entry.isDirectory()) walk([...dir, entry.name], out);
    else if (/\.(jsx?|mjs)$/.test(entry.name) && !entry.name.includes('selfcheck')) out.push([...dir, entry.name]);
  }
  return out;
};

// --- A FOURTH way to leak: handing t() something that is not a key ------------------------------------
// The three checks above look for Indonesian on screen, for a raw key on screen, and for copy that
// leaves the page. None of them can see the opposite mistake: t() called on a property the object does
// not have. translate() answers `undefined` for a missing key, React renders `undefined` as nothing, and
// the result is a box with the right border, the right icon, and NO WORDS AT ALL — in both languages, so
// neither a language check nor a key check notices.
//
// That shipped. The banner above the DOKU payment panel held already-translated strings under
// `title`/`description` while the JSX asked for `titleKey`/`bodyKey`. The line it silently swallowed is
// the one that matters most: the buyer whose browser blocks the payment iframe was shown an amber box
// that never told them the fallback button below it exists.
{
  // The object literal a name is bound to, read by brace depth. A regex cannot find the closing brace
  // of a literal whose values contain JSX.
  const literalAt = (source, from) => {
    let depth = 0;
    for (let i = from; i < source.length; i += 1) {
      if (source[i] === '{') depth += 1;
      else if (source[i] === '}') {
        depth -= 1;
        if (depth === 0) return source.slice(from, i + 1);
      }
    }
    return '';
  };

  const problems = [];
  for (const file of walk(['pages']).concat(walk(['components']), walk(['layouts']))) {
    const source = read(...file);

    // name -> the properties its literal actually defines.
    const props = new Map();
    const ownProps = (literal) => new Set(
      [...literal.matchAll(/(?:^|[{,\s])([A-Za-z_$][\w$]*)\s*:/g)].map((m) => m[1]),
    );
    // For a map of variants — { loading: {...}, ready: {...}, failed: {...} }[state] — the properties
    // are the ones EVERY branch has, not the ones any branch has. The reader picks one branch at
    // runtime, so a property present in two of three still renders nothing in the third. Unioning them
    // let a sabotage that reverted a single branch walk straight through this check.
    const remember = (name, literal) => {
      if (!literal) return;
      const branches = [];
      for (const entry of literal.matchAll(/([A-Za-z_$][\w$]*)\s*:\s*\{/g)) {
        const inner = literalAt(literal, entry.index + entry[0].length - 1);
        if (inner) branches.push(ownProps(inner));
      }
      if (!branches.length) { props.set(name, ownProps(literal)); return; }
      props.set(name, new Set([...branches[0]].filter((key) => branches.every((b) => b.has(key)))));
    };
    for (const decl of source.matchAll(/const ([A-Za-z_$][\w$]*) = \{/g)) {
      remember(decl[1], literalAt(source, decl.index + decl[0].length - 1));
    }
    // const X = SOME_MAP[expr] ... — X carries SOME_MAP's shape.
    for (const decl of source.matchAll(/const ([A-Za-z_$][\w$]*) = ([A-Za-z_$][\w$]*)\[/g)) {
      if (props.has(decl[2])) props.set(decl[1], props.get(decl[2]));
    }

    for (const call of source.matchAll(/\bt\(([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\)/g)) {
      const [, name, prop] = call;
      const known = props.get(name);
      // Only judge names this file actually binds to a literal. A loop variable comes from somewhere
      // else, and guessing about it would make this check noisy instead of true.
      if (!known) continue;
      if (!known.has(prop)) {
        problems.push(`${file.join('/')}: t(${name}.${prop}) — ${name} has no ${prop}, so this renders nothing`);
      }
    }
  }
  assert.deepEqual(problems, [], `t() was handed a property that does not exist:\n  ${problems.join('\n  ')}`);
}

// --- Copy that LEAVES the page ------------------------------------------------------------------------
// The WhatsApp draft is the one piece of copy a buyer is expected to SEND, and the one piece every check
// above is blind to: it never renders, so no scan for leftover Indonesian on screen can see it. The
// product page shipped an Indonesian draft to the English shop for exactly that reason — the language
// came from a prop only one of the three callers passed, and nothing failed.
//
// The rule is that no draft is written in a component at all. Both languages live in the message file,
// like every other string, and the shop's own region picks between them.
{
  // Studio's own notification templates are excluded: those are Dekito writing TO a buyer from the admin
  // app, not the shop speaking to a visitor, and they are composed from order data rather than UI copy.
  const SENDER_SIDE = 'services/notificationTemplateService.js';
  const offenders = [];
  let seen = 0;
  for (const file of walk(['components']).concat(walk(['pages']), walk(['layouts']), walk(['services']))) {
    const rel = file.join('/');
    if (rel === SENDER_SIDE) continue;
    const source = read(...file);
    // Only the message ARGUMENT: encodeURIComponent is also how order codes and ids reach a URL, and
    // those are data, not copy. `t(` first in the alternation, or the identifier branch swallows the t.
    // Whatever is actually passed, not only the shapes we expect: a check that captures `t(` or an
    // identifier and nothing else simply does not see a backtick draft written inline at the call, which
    // is the laziest way to reintroduce exactly this bug.
    const calls = [
      ...source.matchAll(/buildWhatsAppCheckoutUrl\(\s*([^,)]{0,60})/g),
      ...source.matchAll(/\?text=\$\{encodeURIComponent\(\s*([^)]{0,60})/g),
    ];
    seen += calls.length;
    for (const call of calls) {
      const argument = call[1].trim();
      if (argument.startsWith('t(')) continue;
      // One builder is allowed to stand in for t(), because it is nothing but a t() call with the key
      // chosen by the shop — and the line below proves that, so this is not a hole anyone can widen by
      // writing a second builder.
      if (argument.startsWith('buildOverseasDraft(')) continue;
      // Same deal for the bespoke handoff: a t() call with the key chosen by the shop, checked below.
      if (argument.startsWith('buildBespokeEnquiryDraft(')) continue;
      // A named variable is fine only if this file builds it from the message file.
      if (/^[A-Za-z_$][\w$]*$/.test(argument)) {
        const assigned = source.match(new RegExp(`const ${argument} = ([\\s\\S]{0,40})`));
        // buildInternationalCartDraft is the English cart's order (2026-10-06): a t() of the key and
        // vars useCartInternationalQuote chose, proven below like the other two.
        if (assigned && /^(t\(|buildOverseasDraft\(|buildInternationalCartDraft\()/.test(assigned[1].trim())) continue;
      }
      offenders.push(`${rel}: sends \`${argument}\`, which is not built from the message file`);
    }
  }
  // The one approved stand-in, checked rather than trusted: if this ever stops translating, the
  // exemption above becomes the way every draft goes back to being written inline.
  const builder = read('utils', 'overseasEnquiry.js');
  assert.match(builder, /return t\(draftKey, \{/,
    'buildOverseasDraft no longer draws its words from the message file, so the exemption above is a hole');
  assert.doesNotMatch(builder, /['\u0060"][A-Z][a-z]+ [a-z]+ [a-z]+/,
    'buildOverseasDraft has grown a sentence of its own; drafts belong in the message file');
  assert.match(builder, /return t\(quote\.key, quote\.vars\);/,
    'buildInternationalCartDraft no longer draws its words from the message file, so the exemption above is a hole');

  const bespokeBuilder = read('utils', 'bespokeOrder.js');
  assert.match(bespokeBuilder, /return t\('bsp\.waOrderDraft', \{/,
    'buildBespokeEnquiryDraft no longer draws its words from the message file, so the exemption above is a hole');

  assert.deepEqual(offenders, [],
    'a WhatsApp draft must come from the message file so it follows the shop\'s language:\n  '
    + offenders.join('\n  '));
  // And the scan has to actually find the calls, or a renamed helper makes it pass forever on nothing.
  assert.ok(seen >= 5, `the WhatsApp draft scan found only ${seen} call(s) — it is no longer looking at the right thing`);
}

// --- A FIFTH way to leak: the App SHELL, which is not a page and so was never on any page list ---------
//
// Three components mount OUTSIDE <Routes> in App.jsx, so they are not "on" a route at all — they appear
// over whatever the visitor is reading, in whichever shop they are in. Every check above works from a
// list of pages, so none of them had ever opened these files.
//
// Found on the live English shop: the install card offering "Install untuk akses fullscreen, buka lebih
// cepat, dan pengalaman aplikasi yang lebih rapi." to a reader being quoted in US dollars, and an
// offline banner in Indonesian behind it.
//
// The list of components is read out of App.jsx rather than kept by hand here, because a hand-kept list
// is what let these three sit unexamined in the first place. A new one mounted in the shell arrives in
// this check on the commit that mounts it.
{
  const app = read('App.jsx');
  // Up to the end of the shell's fragment: past it is the router setup, which mounts AppRoutes itself.
  const shellEnd = app.indexOf('</>', app.lastIndexOf('</Routes>'));
  assert.notEqual(shellEnd, -1, 'the App shell no longer ends in a fragment — find where it ends now');
  const shell = app.slice(app.lastIndexOf('</Routes>'), shellEnd);
  const mounted = [...new Set((shell.match(/<([A-Z]\w+)\s*\/>/g) || []).map((tag) => tag.slice(1, -2).trim()))];
  assert.ok(mounted.length >= 3,
    `expected the App shell to mount components outside <Routes>; found ${mounted.length} — has the shell moved?`);

  // Not translated, and each entry says what makes that true rather than merely asserting it. The check
  // that follows each reason is the thing that expires: when it stops holding, the exemption stops with it.
  const NOT_BUYER_FACING = {
    // One reader, who speaks Indonesian — the same rule that keeps Studio out of MESSAGES. It is the
    // isAdmin gate that makes this true, so the gate is what is checked.
    PwaUpdatePrompt: (source) => assert.match(source, /if \(!visible \|\| !isAdmin\)/,
      'PwaUpdatePrompt lost its isAdmin gate, so its Indonesian copy now reaches buyers in both shops'),
    // Draws confirmAction() calls, and every one of them is in Studio. Checked against the storefront
    // pages themselves: the day a buyer-facing page asks a question, this exemption is wrong.
    ConfirmHost: () => {
      const asks = PAGES_FULLY_TRANSLATED.filter((file) => /confirmAction|useConfirm/.test(read(...file)));
      assert.deepEqual(asks, [],
        `ConfirmHost renders Indonesian defaults ("Hapus permanen?", "Batal") and ${asks.map((f) => f.join('/')).join(', ')} now asks a buyer a question through it`);
    },
    // The toast frame from the `sonner` package. It holds no words of its own; the copy belongs to
    // whoever calls toast(), and those callers are pages the checks above already read.
    Toaster: (source) => assert.match(source, /from "sonner"/,
      'Toaster is no longer the library frame, so it may now carry copy of its own'),
  };

  for (const name of mounted) {
    const spec = app.match(new RegExp(`import (?:\\{ )?${name}(?: \\})? from '([^']+)'`))?.[1];
    assert.ok(spec, `${name} is mounted in the App shell but this check cannot find its import`);
    const rel = spec.replace(/^@\//, '').split('/');
    const file = existsSync(join(root, ...rel)) ? rel : [...rel.slice(0, -1), `${rel[rel.length - 1]}.jsx`];
    const source = read(...file);

    if (NOT_BUYER_FACING[name]) {
      NOT_BUYER_FACING[name](source);
      assert.doesNotMatch(source, /useTranslate/,
        `${name} is on the not-buyer-facing list but now translates itself — move it off the list`);
      continue;
    }
    assert.match(source, /const \{ t \} = useTranslate\(\);/,
      `${name} mounts on every page of both shops and writes its own copy without translating it`);
    // And the copy itself has to be in MESSAGES, not sitting inline beside a t() that translates
    // something else. The same scan the pages get.
    const prose = untranslatedProse(source);
    assert.deepEqual(prose, [],
      `${name} still prints untranslated text: ${prose.join(' | ')}`);

    // The scan above reads text BETWEEN tags, and the sentence that shipped was not between tags: it sat
    // inside a JSX expression, as the two arms of `{ios ? 'Tap Share, lalu…' : 'Install untuk akses…'}`.
    // Putting that exact line back walked straight past every check in this file.
    //
    // So: in a component whose whole job is to speak the shop's language, a string literal with a SPACE
    // in it is a sentence, whatever language it is in and wherever in the file it sits. Storage keys,
    // platform names, roles and message keys are single tokens and pass; className is markup, not copy,
    // so it is removed first. Language-independent on purpose — the English half of this bug ("Maybe
    // later, thanks") leaves no Indonesian word for any phrase list to find.
    const sentences = (source
      .replace(/\bclassName=(?:"[^"]*"|\{[^}]*\})/g, '')
      .match(/'[^'\n]*'|"[^"\n]*"/g) || [])
      .filter((literal) => / /.test(literal) && /[A-Za-zÀ-ÿ]{2}/.test(literal));
    assert.deepEqual(sentences, [],
      `${name} holds copy as a plain string instead of a MESSAGES key: ${sentences.join(' | ')}`);
  }
}

// --- A SIXTH way: the components that wrap the ROUTER, which the shell slice starts after -------------
//
// The check above slices App.jsx from </Routes> to </Router>, so by construction it cannot see what is
// OUTSIDE the router. Two components are: AuthProvider, and AppErrorBoundary — and the boundary is the
// one component in the whole app that speaks to a buyer at the worst possible moment, when the page has
// just crashed. It had been showing everybody, in both shops, "App failed to render", a raw stack trace,
// a JSON diagnostics dump, "Missing capabilities:", a "Clear diagnostics" button, and one Indonesian
// paragraph under an English heading.
//
// It cannot call useTranslate: it wraps AuthProvider, so the tree that crashed may be the provider tree,
// and the one screen that must survive that cannot need a working provider to say so. It reads
// <html lang> instead, which useStorefrontRegion writes on every region change.
{
  const app = read('App.jsx');
  const appBody = app.slice(app.indexOf('function App()'));
  const wrappers = [...new Set((appBody.match(/<([A-Z]\w+)>/g) || []).map((tag) => tag.slice(1, -1)))];
  assert.ok(wrappers.includes('AppErrorBoundary'),
    `the crash screen is no longer wrapping the app (found: ${wrappers.join(', ')}) — either it moved, in `
    + 'which case this check must follow it, or buyers now see React\'s own blank page instead');

  const PROVIDERS_WITH_NO_COPY = {
    // Renders its children and nothing else. Its many string literals are console messages and auth
    // internals, never words on a screen — which is what the check below actually verifies.
    AuthProvider: ['contexts', 'AuthContext.jsx'],
  };
  for (const [name, file] of Object.entries(PROVIDERS_WITH_NO_COPY)) {
    if (!wrappers.includes(name)) continue;
    assert.doesNotMatch(read(...file), />\s*[A-Za-z][^<>{}]{3,}</,
      `${name} is exempt because it renders no words, and it now renders some`);
  }

  const crash = read('components', 'AppErrorBoundary.jsx');
  assert.match(crash, /document\.documentElement\.lang === 'en'/,
    'the crash screen no longer takes its language from <html lang>. It cannot use useTranslate — it '
    + 'wraps AuthProvider — and any second way of deciding the shop would disagree with the shop');
  assert.match(crash, /translate\(region, key\)/,
    'the crash screen must look its words up in MESSAGES, in the region it just resolved');
  // Above the fold is copy and comes from the message file; below it, inside the collapsed block, is a
  // stack trace and a capability list, which are not copy and stay in developer English.
  const foldAt = crash.indexOf('<details');
  assert.ok(foldAt > 0,
    'the crash screen no longer collapses its diagnostics, so a buyer reads the stack trace first');
  const buyerHalf = crash.slice(crash.indexOf('return ('), foldAt);
  const sentences = (buyerHalf
    .replace(/\bclassName=(?:"[^"]*"|\{[^}]*\})/g, '')
    .match(/'[^'\n]*'|"[^"\n]*"/g) || [])
    .filter((literal) => / /.test(literal) && /[A-Za-zÀ-ÿ]{2}/.test(literal));
  assert.deepEqual(sentences, [],
    `the crash screen writes copy a buyer reads straight into the file: ${sentences.join(' | ')}`);
  assert.doesNotMatch(buyerHalf, />\s*[A-Za-z][^<>{}]{3,}</,
    'the crash screen prints a bare sentence above its collapsed diagnostics');
  for (const owned of ['Missing capabilities', 'Clear diagnostics', 'JSON.stringify(latestMobileError']) {
    assert.ok(crash.indexOf(owned) > foldAt,
      `"${owned}" is above the collapsed block, which puts a debugging tool in front of a shopper`);
  }
}

// --- The tracking page may not promise a waybill it does not have ------------------------------------
//
// "Paket sudah dikirim. Resi tersedia di bawah." sat directly above a row reading "Belum tersedia".
// Measured against production with the anon key, on the RPC a buyer actually calls: 11 of 11 shipped
// orders had tracking_number null, so the sentence was false on every parcel this shop has ever sent.
//
// Tested as BEHAVIOUR, not as a regex over the file: the point is which key comes back for an order, and
// a check that only greps for the word can be satisfied by a branch that never runs.
{
  const { describeOrderKey } = await import('./trackingLead.js');
  const shipped = { shipmentStatus: 'shipped', shippedAt: '2026-09-14T00:00:00Z' };

  assert.equal(describeOrderKey({ ...shipped, trackingNumber: 'JNE0099887766' }), 'track.shipped',
    'with a waybill, the page may say the waybill is below');
  for (const empty of [null, undefined, '', '   ']) {
    assert.equal(describeOrderKey({ ...shipped, trackingNumber: empty }), 'track.shippedNoWaybill',
      `a shipped order whose tracking number is ${JSON.stringify(empty)} must not be promised one`);
  }
  // Delivered outranks both: the parcel arrived, the waybill is beside the point.
  assert.equal(describeOrderKey({ shipmentStatus: 'delivered', trackingNumber: '' }), 'track.delivered');

  // And the two sentences must differ in the thing that matters — one names the waybill, the other says
  // it is missing and what to do instead.
  for (const lang of ['id', 'en']) {
    assert.ok(MESSAGES[lang]['track.shippedNoWaybill'], `track.shippedNoWaybill exists in ${lang}`);
    assert.doesNotMatch(MESSAGES[lang]['track.shippedNoWaybill'], /di bawah|below/i,
      `the ${lang} no-waybill line still points at a number that is not there`);
    assert.match(MESSAGES[lang]['track.shippedNoWaybill'], /whatsapp/i,
      `the ${lang} no-waybill line must offer the way the buyer can actually get an answer`);
  }
  assert.match(MESSAGES.id['track.shipped'], /di bawah/i, 'the with-waybill line still points at it');

  // --- And no sentence may promise a waybill that is never coming ----------------------------------
  //
  // Dekito's decision, 2026-10-10: this shop does not record waybills. Not one of the 35 orders on
  // production has a tracking_number, 13 of them shipped and 8 completed, and Dekito confirmed that is how
  // the shop works — the parcel goes out and the buyer is answered on WhatsApp.
  //
  // So the earlier honest-but-hopeful wording is now the wrong sentence in the other direction: "resi
  // belum masuk ke sistem" and "Resi akan muncul setelah dikirim" say LATER about something that never
  // happens, on every parcel. These five sentences describe how tracking actually works instead.
  for (const key of ['track.shippedNoWaybill', 'track.notAvailable', 'cust.waybillMissing', 'cust.waybillLater', 'inv.waybillMissing', 'inv.waybillLater']) {
    for (const lang of ['id', 'en']) {
      const sentence = MESSAGES[lang][key];
      assert.ok(sentence, `${lang}.${key} is missing`);
      assert.doesNotMatch(
        sentence,
        /belum masuk|akan muncul|not in the system|appears once|not yet/i,
        `${lang}.${key} still tells the buyer a waybill is on its way: "${sentence}"`,
      );
      // The five SENTENCES must also say where an answer comes from. track.notAvailable is a two-word
      // table cell under "Nomor resi" — it only has to stop promising.
      if (key !== 'track.notAvailable') {
        assert.match(
          sentence,
          /whatsapp/i,
          `${lang}.${key} must name the way tracking actually reaches the buyer`,
        );
      }
    }
  }
}

// --- The page where the money moves must offer a way to ask --------------------------------------------
//
// /payment asks for an exact amount, a bank transfer and a mandatory upload, and carried no link to a
// person: no footer, no WhatsApp, nothing but the bottom tab bar. Every other page in this shop offers
// "WhatsApp atelier". Five orders sit stalled at exactly this step — which does not prove the missing
// link caused it, and is reason enough to put one there.
{
  const page = read('pages', 'PaymentPage.jsx');
  assert.match(page, /const whatsappNumber = getStorefrontWhatsAppNumber\(\);/,
    'the payment page must read the number from the one source the footer uses');
  assert.match(page, /\{whatsappNumber \? \(/,
    'a wa.me link with no recipient is a dead end — render it only when a number is configured');
  assert.match(page, /t\('pay\.stuckDraft', \{ order: orderNumber \}\)/,
    'the draft must name the order, or the reply starts with "which order?"');
  assert.match(page, /encodeURIComponent\(t\('pay\.stuckDraft'/,
    'the draft goes into a URL, so it has to be encoded');

  for (const lang of ['id', 'en']) {
    assert.ok(MESSAGES[lang]['pay.stuck'] && MESSAGES[lang]['pay.stuckDraft'], `both keys exist in ${lang}`);
    assert.match(MESSAGES[lang]['pay.stuckDraft'], /\{order\}/,
      `the ${lang} draft lost its {order} placeholder — the message would arrive anonymous`);
  }
}

// --- The waybill is spoken about on THREE surfaces, and two used the future tense ---------------------
//
// #226 fixed the tracking page. The member portal's timeline and the invoice said the same thing in the
// same wrong tense, under a step already marked Dikirim:
//
//   "Resi akan muncul setelah paket dikirim"   — printed on a parcel that had already gone
//
// True on every shipped order in this shop, because none of them carries a number. Held as behaviour:
// has it shipped, and is there a number — not as a regex over either page.
{
  const { orderHasShipped } = await import('./trackingLead.js');

  assert.equal(orderHasShipped({ shippedAt: '2026-09-14T00:00:00Z' }), true);
  assert.equal(orderHasShipped({ shipmentStatus: 'shipped' }), true);
  assert.equal(orderHasShipped({ shipmentStatus: 'delivered' }), true);
  assert.equal(orderHasShipped({ deliveredAt: '2026-09-16T00:00:00Z' }), true);
  assert.equal(orderHasShipped({ status: 'shipped' }), true, 'the three screens each trusted a different field');
  assert.equal(orderHasShipped({ status: 'completed' }), true);
  for (const notYet of [{}, { status: 'paid' }, { shipmentStatus: 'packing' }, { status: 'processing' }, null]) {
    assert.equal(orderHasShipped(notYet), false, `${JSON.stringify(notYet)} has not shipped`);
  }

  // The invoice reads the order through utils/invoiceShipment.js now — one reading for its headline and
  // its sentence, after the two disagreed on a real order ("Belum siap" over "Sudah dikirim"). So the
  // rule is checked across the surface AND the helper it delegates to: what matters is that the sentence
  // is chosen by the four-field truth, not that a particular file names the function.
  for (const [name, files, key] of [
    ['portal', [['pages', 'CustomerPortalPage.jsx']], 'cust'],
    ['invoice', [['pages', 'CustomerInvoicePage.jsx'], ['utils', 'invoiceShipment.js']], 'inv'],
  ]) {
    const source = files.map((file) => read(...file)).join('\n');
    assert.match(source, /orderHasShipped\(order\)/,
      `the ${name} still promises the number "akan muncul" on a parcel that has already gone`);
    assert.match(source, new RegExp(`${key}\\.waybillMissing`), `${name} must have a sentence for the shipped-but-empty case`);
    assert.match(source, new RegExp(`${key}\\.waybillLater`), `${name} must keep the honest future tense for a parcel still waiting`);
  }

  // The two sentences must actually differ in tense, or renaming the key changed nothing.
  for (const key of ['cust.waybillMissing', 'inv.waybillMissing']) {
    for (const lang of ['id', 'en']) {
      assert.ok(MESSAGES[lang][key], `${key} exists in ${lang}`);
      assert.doesNotMatch(MESSAGES[lang][key], /akan muncul|appears once|will appear/i,
        `${lang} ${key} still speaks in the future about a parcel that has already left`);
    }
  }
}

// --- The bespoke floor price is gated, and never typed into the copy ----------------------------------
//
// storefront_bespoke_options holds ONE domestic set of prices, and the English bespoke path takes no payment
// (#209). Its price there is that set converted by the overseas rule (bespokeUsdPrice) — a rupiah floor in
// the English shop would be a number the buyer is never asked to pay.
{
  for (const [name, file] of [
    ['desktop', ['pages', 'BespokePage.jsx']],
  ]) {
    const source = read(...file);
    assert.match(source, /bespokeFloorPrice\(/,
      `${name} must derive the floor from the option rows, not carry its own number`);
    // Since 2026-11-07 the English floor is the dollar price (bespokeUsdPrice), never the rupiah one.
    assert.match(source, /t\('bsp\.floor', \{ price: isInternational \? `US\$\$\{bespokeUsdPrice\(floorPrice\)\}` : formatRupiah\(floorPrice\) \}\)/,
      `${name} shows the English shop a floor that is not its dollar price`);
  }

  // The number may not be pasted into the message file either — that is the second source of truth.
  for (const lang of ['id', 'en']) {
    assert.ok(MESSAGES[lang]['bsp.floor'] && MESSAGES[lang]['bsp.floorNote'], `both floor keys exist in ${lang}`);
    assert.doesNotMatch(MESSAGES[lang]['bsp.floor'], /\d{3}/,
      `${lang} bsp.floor contains a hardcoded figure — it goes stale the day a price changes in Studio`);
  }
  // Both interpolate the derived figure: rupiah in Indonesia, the dollar price in the English shop.
  for (const lang of ['id', 'en']) assert.match(MESSAGES[lang]['bsp.floor'], /\{price\}/, `the ${lang} line must interpolate the derived figure`);
  assert.doesNotMatch(MESSAGES.en['bsp.floor'], /Rp/, 'the English line must not quote rupiah');
}

// --- A SIXTH way to leak: a key nothing reads, beside a page that prints its words by hand ------------
// The opposite of the FOURTH check. A key no screen asks for is not harmless: eleven of them were still
// here, and three were the words a page had hard-coded next to them. pdp.rawMaterials held "RAW MATERIAL
// HIGHLIGHTS" and sat on the identical-on-purpose list above WITH ITS REASON, while the product page
// printed the same sentence as a literal — so the decision was written down in one place and the text
// lived in another. checkout.eyebrow and checkout.title were the same story on two checkouts.
//
// THE TRAP, which hid seven of the eleven: the allowlists in THESE FILES mention keys by name. A scan
// that reads the guards counts `IDENTICAL_ON_PURPOSE` as a reader and reports the key as alive. So the
// scan is app code only — which is what walk() already excludes selfchecks from.
//
// Keys built from a variable are declared here, with the file that builds them. The declaration is
// checked too: a family whose construction site no longer holds the template is as stale as the keys.
const DYNAMIC_KEY_FAMILIES = [
  ['intlQuote.region.', ['components', 'storefront', 'InternationalShippingQuote.jsx'], 'intlQuote.region.${'],
  ['intlQuote.onRequest.', ['components', 'storefront', 'InternationalShippingQuote.jsx'], 'intlQuote.onRequest.${'],
  ['about.fact.', ['pages', 'AboutPage.jsx'], 'about.fact.${'],
  ['journal.cat.', ['services', 'journalPostsSupabaseService.js'], 'journal.cat.${'],
];
// Every source file under src, not a list of directories: naming them missed data/, where the bespoke
// occasions and the why-direct reasons keep their keys, and reported twenty live keys as dead.
// Plus the two build scripts: they write the words a crawler and a link preview read into the prerendered
// HTML, so a key only they print is as alive as one a screen prints (boot.needsJs, 2026-11-02).
const appSource = [
  ...walk([])
    .filter((file) => join(...file) !== join('i18n', 'messages.js'))
    .map((file) => read(...file)),
  ...['build.mjs', 'seo-artifacts.mjs'].map((file) => stripComments(readFileSync(join(root, '..', 'tools', file), 'utf8'))),
].join('\n');
const referencedKeys = new Set();
for (const match of appSource.matchAll(/['"`]([a-zA-Z][\w]*\.[\w.]+)['"`]/g)) referencedKeys.add(match[1]);
for (const [prefix, file, template] of DYNAMIC_KEY_FAMILIES) {
  assert.ok(read(...file).includes(template),
    `${join(...file)} no longer builds ${prefix}* keys from a variable, so that exemption is stale: `
    + 'either the template moved, or those keys are now dead and should go');
  assert.ok(idKeys.some((key) => key.startsWith(prefix)),
    `nothing in the message file starts with ${prefix}, so this exemption covers nothing`);
}
const deadKeys = idKeys.filter((key) => !referencedKeys.has(key)
  && !DYNAMIC_KEY_FAMILIES.some(([prefix]) => key.startsWith(prefix)));
assert.deepEqual(deadKeys, [],
  'these keys are in the message file and no screen asks for them. Either a page is printing the words '
  + 'by hand beside the key that holds them, or the copy they belonged to is gone and they should be '
  + `deleted — the message file is not an archive:\n  ${deadKeys.join('\n  ')}`);
// And the scan must prove it can see a key at all: a regex that stopped matching would report every key
// as dead, which the assertion above would catch — but one that matched everything would report none.
assert.ok(!referencedKeys.has('pdp.thisKeyDoesNotExist'),
  'the reference scan is matching strings that are not in any file — it cannot tell alive from dead');
assert.ok(referencedKeys.has('pdp.rawMaterials'),
  'the product page no longer reads pdp.rawMaterials, so either it prints those words by hand again or '
  + 'the scan has stopped seeing single-quoted keys');
assert.ok(referencedKeys.has('why.atelier.title'),
  'the why-direct reasons are not being seen, so the scan is no longer reading data/ — that omission '
  + 'reported twenty live keys as dead');

console.log(`storefrontMessages selfcheck OK (two languages out of one object, all ${idKeys.length} keys paired and read by a screen, the product page leaving no Indonesian behind, and the English never promising a member price an international order cannot get)`);
