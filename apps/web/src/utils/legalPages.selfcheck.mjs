// `node src/utils/legalPages.selfcheck.mjs`
//
// The shop has terms and a privacy policy (26 Dec 2026), reachable from every footer and named under every
// order button. The policies in them are the Help page's own sentences, and the privacy page stays true:
// the services that receive buyer data are named, and "no ad trackers" fails the day one is added.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';
import { LEGAL_COPY, LEGAL_ROUTES, legalSections } from '../data/legalPages.js';
import { shopRedirect } from './shopByCountry.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (...file) => readFileSync(join(root, ...file), 'utf8');
const linesOf = (doc, shop) => legalSections(doc, shop).flatMap((section) => [section.title, ...section.lines]);
const home = { isInternational: false, hasDoku: true };
const abroad = { isInternational: true, hasDoku: true };

for (const doc of Object.keys(LEGAL_ROUTES)) {
  for (const [lang, shop] of [['id', home], ['en', abroad]]) {
    for (const key of [...linesOf(doc, shop), ...Object.values(LEGAL_COPY[doc])]) {
      assert.ok(MESSAGES[lang][key], `${lang}: ${key} has no text`);
    }
  }
}

// The rules a buyer agrees to are the ones Dekito agreed (returnsPolicyIsWritten holds their numbers).
for (const shop of [home, abroad]) {
  const terms = linesOf('terms', shop);
  for (const key of ['help.problemAsk', 'help.returnsChangeMind', 'help.returnsCancel', 'help.returnsBespoke', 'help.returnsRefund']) {
    assert.ok(terms.includes(key), `the terms must carry ${key}`);
  }
}
assert.ok(linesOf('terms', abroad).includes('help.returnsAbroad') && linesOf('terms', abroad).includes('intlQuote.duties'));
assert.ok(!linesOf('terms', abroad).includes('help.member'), 'no member pricing in the English shop');
assert.ok(!linesOf('privacy', abroad).includes('privacy.shareDoku'), 'the English shop does not pay through DOKU');

// What the privacy page claims, against the code.
const csp = read('vercel.json').match(/"value": "(default-src[^"]*(?:\\"[^"]*)*)"/)[1];
const outside = [...new Set([...csp.matchAll(/(?:https|wss):\/\/([a-z0-9.*-]+)/g)].map((match) => match[1]))].sort();
assert.deepEqual(outside, ['*.doku.com', '*.supabase.co', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'latest.currency-api.pages.dev', 'www.youtube-nocookie.com'],
  'a new outside service may see buyer data: say so on /privacy (data/legalPages.js), then list it here');
const said = linesOf('privacy', abroad).concat(linesOf('privacy', home)).map((key) => MESSAGES.en[key]).join(' ');
for (const name of ['DHL', 'DOKU', 'Supabase', 'Vercel', 'Google', 'WhatsApp', 'exchange rates', 'YouTube']) assert.ok(said.includes(name), `/privacy must name ${name}`);

// Reachable: routed, sent to the right shop, in every footer, and beside each order button.
const app = read('src', 'App.jsx');
const links = read('src', 'components', 'storefront', 'LegalLinks.jsx');
assert.match(read('src', 'components', 'storefront', 'StorefrontFooter.jsx'), /<LegalLinks /, 'every footer carries both links');
assert.match(read('src', 'pages', 'HelpPage.jsx'), /<LegalLinks \/>/, 'the Help page leads to both');
for (const [doc, path] of Object.entries(LEGAL_ROUTES)) {
  assert.ok(app.includes(`<Route path="${path}" element={<LegalPage doc="${doc}" />} />`), `${path} is routed`);
  assert.ok(links.includes(`to="${path}"`), `LegalLinks links ${path}`);
  assert.equal((read('middleware.js').match(new RegExp(`\\|${doc}\\|`, 'g')) || []).length, 2, `the country routing sees ${path}`);
  assert.equal((read('vercel.json').match(new RegExp(`\\|${doc}\\|`, 'g')) || []).length, 2, `the hosting rules know ${path}`);
  assert.match(shopRedirect({ url: `https://www.solivagantscent.com${path}`, country: 'US', userAgent: 'Mozilla/5.0', cookie: '' })?.location || '', new RegExp(`/en${path}$`));
}
for (const file of [['pages', 'CheckoutPage.jsx'], ['pages', 'BespokePage.jsx'], ['components', 'storefront', 'InternationalOrderForm.jsx']]) {
  assert.match(read('src', ...file), /<\/button>[\s\S]{0,140}<OrderAgreement \/>/, `${file.at(-1)} says what ordering agrees to`);
}
console.log('legalPages selfcheck OK (terms and privacy in both shops, same policies as Help, services named)');
