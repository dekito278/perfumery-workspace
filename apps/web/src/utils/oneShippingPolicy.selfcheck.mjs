// `node src/utils/oneShippingPolicy.selfcheck.mjs`
//
// §4: "angka keranjang = angka tabel admin untuk semua kombinasi". Dekito kept the RULE rather than
// building the table, so the criterion becomes: the cart and the Studio quote read ONE policy, and a
// change to it moves both by the same amount. That is kept by there being one of each number, not by
// comparing two of them somewhere.
//
// Since 2 Jan 2027 the buyer's fee is DERIVED — the dearest DHL zone in the buyer's region, per parcel size
// ("saya gak mau boncos") — and the policy is what is left to decide: the free-shipping threshold (0 = off),
// the rate the carrier's rupiah converts at, and the bottle cap. 10 Dec 2026 – 2 Jan 2027 it was a flat
// US$65 to every country, free from US$500. The carrier's sheet stays transcribed in exportRates.js.
process.env.TZ = 'Asia/Jakarta';

import assert from 'node:assert/strict';
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';
import {
  DEFAULT_EXPORT_SHIPPING_POLICY, normalizeExportShippingPolicy, freeShippingGapUsd,
} from './exportShippingPolicy.js';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..');
const shimPath = join(here, `.shippingPolicy.selfcheck.${process.pid}.mjs`);

// THE REAL RULE, RUN. Four files reach each other through the '@/' alias, which plain node cannot
// resolve, and the thing under test is the number that falls out of all four: the carrier's zone sheet,
// its rate table, the bracket rule, and the subtraction. Stubbing any of them would test a different
// sum than the cart computes.
//
// So they are concatenated in dependency order with their imports stripped. No two of them declare the
// same top-level name — checked before writing this, because that is the one thing that breaks silently.
const chain = [
  join(src, 'data', 'exportZones.js'),
  join(src, 'data', 'exportRates.js'),
  join(src, 'data', 'internationalShippingRates.js'),
  join(src, 'utils', 'exportShippingPolicy.js'),
  join(src, 'utils', 'internationalShippingPrice.js'),
].map((file) => readFileSync(file, 'utf8')
  .replace(/^import [\s\S]*?from '[^']+';$/gm, '')
  .replace(/^export /gm, '')).join('\n');
writeFileSync(shimPath, `${chain}\nexport { quoteInternationalShippingPrice, SHIPPING_COST_RATE, SHIPPING_RATE_MAX_BOTTLES, EXPORT_ZONE_BY_COUNTRY };\n`);

try {
  const { quoteInternationalShippingPrice, SHIPPING_COST_RATE, SHIPPING_RATE_MAX_BOTTLES, EXPORT_ZONE_BY_COUNTRY } = await import(`file://${shimPath}`);
  const at = (policy, bottles = 1, countryCode = 'US', goodsUsd = 0) => (
    quoteInternationalShippingPrice({ countryCode, bottles, goodsUsd, policy })?.usd
  );

  // --- 1. The defaults: no free shipping (Dekito, 2 Jan 2027) -----------------------------------------
  assert.deepEqual(DEFAULT_EXPORT_SHIPPING_POLICY, { freeFromUsd: 0, costRateIdr: 18000, maxQuotedBottles: 6 });
  assert.equal(DEFAULT_EXPORT_SHIPPING_POLICY.maxQuotedBottles, SHIPPING_RATE_MAX_BOTTLES,
    'the policy default and the rate sheet must name the same bottle cap');

  // --- 1b. The bottle cap is Dekito's since 2026-11-03 ------------------------------------------------
  // Six by default, exactly as before: the seventh bottle is asked about, not priced.
  const quote = (policy, bottles) => quoteInternationalShippingPrice({ countryCode: 'US', bottles, policy });
  assert.equal(quote(null, 6).onRequest, undefined, 'six bottles still price on the defaults');
  assert.equal(quote(null, 7).onRequest, 'bottles', 'and the seventh is still quoted by hand');
  // Raised, the next bottles price from the same box rule: seven and eight are four boxes, 4 kg.
  const raised = { maxQuotedBottles: 8 };
  assert.ok(quote(raised, 7).costUsd > quote(raised, 6).costUsd, 'a raised cap prices bottle seven, heavier than six (for the shop)');
  assert.equal(quote(raised, 7).costUsd, quote(raised, 8).costUsd, 'seven and eight ride in the same four boxes');
  assert.equal(quote(raised, 7).usd, quote(raised, 8).usd, 'and the buyer pays one region fee for the four boxes');
  assert.equal(quote(raised, 9).onRequest, 'bottles', 'and past the new cap it asks again');
  // Free is free past the cap: a big order that reached the threshold was promised free shipping, and
  // "ask us on WhatsApp" would take that back on the largest order the shop gets.
  const withFree = { freeFromUsd: 500 };
  const sevenFree = quoteInternationalShippingPrice({ countryCode: 'US', bottles: 7, goodsUsd: 595, policy: withFree });
  assert.equal(sevenFree.usd, 0, 'seven bottles worth US$595 ship free, not "on request"');
  assert.equal(sevenFree.onRequest, undefined);
  assert.equal(sevenFree.costUsd, null, 'only the shop\'s own cost is left to check by hand');
  assert.equal(quoteInternationalShippingPrice({ countryCode: 'US', bottles: 7, goodsUsd: 499, policy: withFree }).onRequest, 'bottles',
    'under the threshold, past the cap still asks');
  // A typo cannot open the gate wide or shut it: clamped to the migration's 1–24.
  assert.equal(normalizeExportShippingPolicy({ maxQuotedBottles: 500 }).maxQuotedBottles, 24);
  assert.equal(normalizeExportShippingPolicy({ max_quoted_bottles: 0 }).maxQuotedBottles, 1);
  assert.equal(normalizeExportShippingPolicy({ maxQuotedBottles: '' }).maxQuotedBottles, 6);
  // TWO CONSTANTS FOR ONE NUMBER IS A DRIFT WAITING TO HAPPEN. exportShippingPolicy.js is import-free on
  // purpose — the guards run its arithmetic rather than reading it — so it cannot import the rate sheet's
  // own figures. This asserts they are the same instead, which is the cheaper half of the same promise.
  assert.equal(DEFAULT_EXPORT_SHIPPING_POLICY.costRateIdr, SHIPPING_COST_RATE,
    'the policy default and the rate sheet must name the same conversion rate');
  // NEVER A LOSS: for every destination on the sheet and every count up to the cap, the buyer pays at least
  // what DHL bills for that parcel (Dekito, 2 Jan 2027: "saya gak mau boncos").
  for (const country of Object.keys(EXPORT_ZONE_BY_COUNTRY)) {
    for (const bottles of [1, 2, 3, 4, 5, 6]) {
      const q = quoteInternationalShippingPrice({ countryCode: country, bottles, goodsUsd: 5000 });
      assert.ok(q.usd >= q.costUsd, `${country} x${bottles}: buyer pays US$${q.usd}, DHL costs US$${q.costUsd}`);
      assert.equal(q.supportUsd, 0, `${country} x${bottles}: nothing for the shop to carry`);
    }
  }
  assert.equal(at(null, 1, 'SG'), at(null, 1, 'MY'), "Singapore pays its region's figure, Malaysia's zone");
  assert.equal(at(null, 1, 'MY'), quoteInternationalShippingPrice({ countryCode: 'MY', bottles: 1 }).costUsd,
    'the dearest zone pays exactly its own DHL cost');
  // The 2027 figures, 1–2 bottles, so a changed sheet shows up here as a changed price.
  for (const [country, usd] of [['SG', 100], ['JP', 125], ['US', 145], ['AE', 155], ['DE', 175], ['BR', 240]]) {
    assert.equal(at(null, 1, country), usd, `${country}, 1 bottle: US$${usd}`);
  }
  assert.equal(at(null, 1, 'US'), at(null, 2, 'US'), 'one and two bottles are the same one-kilo box');
  assert.ok(at(null, 3, 'US') > at(null, 2, 'US'), 'three bottles are two boxes');
  assert.equal(at(null, 3, 'US', 5000), at(null, 3, 'US'), 'free shipping is off: a large order still pays');
  assert.equal(at(DEFAULT_EXPORT_SHIPPING_POLICY, 1, 'US'), at(null, 1, 'US'),
    'passing the defaults explicitly is the same as passing nothing');
  // FREE FROM THE THRESHOLD when Dekito turns it back on, measured on the perfume, not on the count.
  assert.equal(at(withFree, 1, 'US', 499), 145, 'US$499 of perfume still pays');
  assert.equal(at(withFree, 3, 'US', 500), 0, 'US$500 ships free');
  assert.equal(quoteInternationalShippingPrice({ countryCode: 'SG', bottles: 1, goodsUsd: 600, policy: withFree }).supportUsd, 90,
    'and then the shop carries the whole DHL cost');
  // How far from free.
  assert.equal(freeShippingGapUsd(340, withFree), 160, 'US$340 of perfume is US$160 from free shipping');
  assert.equal(freeShippingGapUsd(500, withFree), null, 'free already: nothing to say');
  assert.equal(freeShippingGapUsd(100), null, 'never free: nothing to promise');

  // --- 2. A change moves the price, by exactly what was changed ---------------------------------------
  assert.equal(at({ freeFromUsd: 300 }, 2, 'US', 340), 0, 'a lower threshold frees a smaller order');
  const cheaperRate = { ...DEFAULT_EXPORT_SHIPPING_POLICY, costRateIdr: 16000 };
  assert.ok(at(cheaperRate, 1, 'US') > 145, 'a lower rupiah rate turns the same rupiah into more dollars');

  // --- 3. The old subsidy is never read as a fee ------------------------------------------------------
  // The live row still carries flat_usd = 65 and maybe support_* figures. Neither is a fee any more.
  assert.equal('flatUsd' in normalizeExportShippingPolicy({ flat_usd: 65, support_single_usd: 45 }), false);
  assert.equal(at({ flat_usd: 65 }, 1, 'US'), 145, 'a stored flat fee never prices a parcel');
  assert.equal(normalizeExportShippingPolicy({ flat_usd: 70, free_from_usd: 600 }).freeFromUsd, 600, 'the database names are read');

  // --- 4. A typo cannot price a parcel at nothing ------------------------------------------------------
  for (const broken of [{ costRateIdr: 0 }, { costRateIdr: -5 }, { costRateIdr: 'x' }]) {
    const policy = normalizeExportShippingPolicy({ ...DEFAULT_EXPORT_SHIPPING_POLICY, ...broken });
    assert.equal(policy.costRateIdr, 18000, `${JSON.stringify(broken)} falls back to the known rate`);
    assert.equal(at(policy, 1, 'US'), 145, 'and the price is unchanged');
  }
  assert.equal(normalizeExportShippingPolicy({ freeFromUsd: -1 }).freeFromUsd, 0, 'a negative threshold clamps at zero');
  assert.equal(normalizeExportShippingPolicy({ costRateIdr: '' }).costRateIdr, 18000, 'an emptied field is the default, not zero');

  // --- 5. One policy, read by both callers ------------------------------------------------------------
  const cart = readFileSync(join(here, '..', 'hooks', 'useInternationalQuote.js'), 'utf8');
  const studio = readFileSync(join(here, '..', 'pages', 'ExportShippingCalculatorPage.jsx'), 'utf8');
  // The SHOP has to LOAD the row, not merely read the cache. Until 2026-11-03 only the Studio screen ever
  // refreshed it, so a buyer's browser priced every parcel from the constants whatever Dekito saved.
  const service = readFileSync(join(here, '..', 'services', 'exportShippingPolicyService.js'), 'utf8');
  assert.match(service, /loading \|\|= refreshExportShippingPolicy\(\)/, 'the shop\'s load is the database read, once per page');
  assert.match(cart, /useEffect\(\(\) => \{ loadExportShippingPolicy\(\); \}, \[\]\)/, 'the shop loads the saved policy');
  assert.match(cart, /useSyncExternalStore\(subscribeExportShippingPolicy,/, 'and draws again when it arrives');
  assert.equal((cart.match(/const policy = useExportShippingPolicy\(\);/g) || []).length, 2,
    'both quotes — the product page and the English cart — use the loaded policy');
  assert.equal((cart.match(/t, region, policy,\n/g) || []).length, 2, 'and hand it to the arithmetic');
  // Any other reader of the bare cache would bypass the load.
  const readers = [];
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    if (!/\.(jsx?|mjs)$/.test(entry.name) || entry.name.includes('.selfcheck.')) return;
    if (readFileSync(file, 'utf8').includes('getExportShippingPolicy(')) readers.push(relative(join(here, '..'), file));
  });
  walk(join(here, '..'));
  assert.deepEqual(readers.sort(), ['hooks/useInternationalQuote.js', 'services/exportShippingPolicyService.js'],
    'only the loading hook and the service call the cache (the Studio screen seeds its state from it, then refreshes)');
  assert.doesNotMatch(studio, /di atas 6 botol/, 'the Studio quote names the cap Dekito set, not the old constant');
  assert.match(studio, /policy: shippingPolicy/, 'and the Studio quote reads the same one');
  assert.match(studio, /refreshExportShippingPolicy\(\)/, 'loaded from the database on open');
  assert.match(studio, /saveExportShippingPolicy\(shippingPolicy\)/, 'and editable there');
  // The carrier's sheet is NOT editable from a screen: it is transcribed data, not a decision.
  assert.ok(!/EXPORT_PACKAGE_RATES\s*=/.test(studio), 'the carrier rate sheet stays out of the editor');

  const migration = readFileSync(
    join(here, '..', '..', '..', '..', 'supabase', 'migrations', '20261021160000_export_shipping_policy.sql'), 'utf8',
  );
  assert.match(migration, /values \('default', 30, 50, 18000\)/,
    'seeded with what the shop charges today, so applying it changes no price');
  assert.match(migration, /for select\s*\n\s*using \(true\)/,
    'anyone may READ it — the cart has to compute the same figure, and the price it produces is public');
  assert.match(migration, /using \(public\.is_admin\(\)\)/, 'and only Dekito may write it');
  assert.match(migration, /cost_rate_idr integer not null default 18000 check \(cost_rate_idr > 0\)/,
    'the database refuses a rate of zero too, not just the client');
  // The columns the Dec 2026 flat rule added (flat_usd is no longer read; free_from_usd is).
  const flatSql = readFileSync(
    join(here, '..', '..', '..', '..', 'supabase', 'manual', '20261210090000_flat_abroad_shipping.sql'), 'utf8',
  );
  assert.match(flatSql, /add column if not exists flat_usd integer not null default 65 check \(flat_usd >= 0\)/);
  assert.match(flatSql, /add column if not exists free_from_usd integer not null default 500 check \(free_from_usd >= 0\)/);
  assert.match(service, /free_from_usd: next\.freeFromUsd,/, 'Studio saves the threshold');
  assert.doesNotMatch(service, /flat_usd:/, 'and no longer writes a flat fee nothing reads');
  assert.doesNotMatch(service, /support_single_usd|support_multiple_usd/, 'and no longer writes the retired subsidy');

  console.log('oneShippingPolicy: ok (region fee >= DHL cost for every country and count, free shipping off, '
    + 'both callers on one policy, old flat/subsidy columns never read as a fee, and a typo cannot zero a parcel)');
} finally {
  try { unlinkSync(shimPath); } catch { /* already gone */ }
}

// DHL's remote-area (ODA) fee is the shop's cost, never a buyer's extra (Dekito, 10 Dec 2026: "kami
// tanggung"): no buyer text may quote a shipping figure and then mention a surcharge.
{
  const messages = readFileSync(join(src, 'i18n', 'messages.js'), 'utf8');
  for (const word of [/remote[- ]area/i, /surcharge/i, /alamat terpencil/i]) {
    assert.ok(!word.test(messages), `buyer text mentions a remote-area extra (${word}) — the shop carries it now`);
  }
}
