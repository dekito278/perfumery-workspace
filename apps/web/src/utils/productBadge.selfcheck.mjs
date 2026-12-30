// `node src/utils/productBadge.selfcheck.mjs`
//
// "Limited" was sitting in the scent-family seat.
//
// storefront_products.category did two jobs: the catalogue card printed it AND the filter pills were
// built from it, so it had to answer "what does this smell like". Ten of nineteen perfumes answered
// "Limited", which is how RARE something is.
//
// Measured on the live shop: filtering FLORAL returned four perfumes. Maskumambang — "White floral,
// olibanum, musk" by its own notes — was not one of them, and neither was Aquilaria tuberosa
// (Tuberose, oud Malinau). The two most expensive florals were invisible to a buyer looking for florals.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cardLabels, catalogCategoryPills, familyLabel, isLimitedProduct, matchesCatalogCategory, familiesOf } from './productBadge.js';

const here = dirname(fileURLToPath(import.meta.url));
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const read = (...parts) => strip(readFileSync(join(here, '..', ...parts), 'utf8'));

// --- 1. Today's screen must not change ---------------------------------------------------------------
// Nothing is re-filed yet, so a perfume still carrying category 'Limited' must read exactly as it does
// now: one word. A migration that changed what buyers see on the day it ran would be a surprise.
assert.deepEqual(cardLabels({ category: 'Limited' }), ['Limited']);
assert.deepEqual(cardLabels({ category: 'limited' }), ['Limited'], 'case is not a different category');
assert.deepEqual(cardLabels({ category: '  Limited  ' }), ['Limited']);

// --- 2. After re-filing, the badge SURVIVES the category change ---------------------------------------
// This is the whole point: Maskumambang becomes findable under FLORAL and keeps saying LIMITED.
assert.deepEqual(cardLabels({ category: 'Floral', limited: true }), ['Floral', 'Limited']);
assert.equal(familyLabel({ category: 'Floral', limited: true }), 'Floral');
assert.equal(isLimitedProduct({ category: 'Floral', limited: true }), true);

// --- 3. An ordinary perfume gains nothing -------------------------------------------------------------
assert.deepEqual(cardLabels({ category: 'Gourmand' }), ['Gourmand']);
assert.equal(isLimitedProduct({ category: 'Gourmand' }), false);

// --- 4. No family yet is EMPTY, never an invented word -----------------------------------------------
// 'Atelier' as a fallback here would be a family nobody chose, printed beside a badge that already says
// the only true thing.
assert.equal(familyLabel({ category: 'Limited' }), '');
assert.equal(familyLabel({}), '');
assert.equal(familyLabel(null), '');
assert.deepEqual(cardLabels({}), []);
assert.deepEqual(cardLabels(null), []);

// --- 5. The field must survive all three hand-written mappers ----------------------------------------
// A field not named in every mapper simply does not exist downstream — that is how the member price
// nudge shipped invisible in #147, and how the English copy vanished in #181.
{
  const service = read('services', 'productCatalogService.js');
  const named = (service.match(/limited: Boolean\(/g) || []).length;
  assert.equal(named, 3,
    `limited is named in ${named} of the 3 mappers (normalizeProduct, toDatabasePayload, fromDatabaseRow)`);
}

// --- 5b. And the FOURTH mapper, the public one --------------------------------------------------------
// deadProductInputs caught this one: a field typed into the Studio form that never reaches the buyer.
// toPublicFragrance is a separate hand-written list in data/publicStorefront.js, and three mappers
// agreeing is not four.
{
  const publicShape = read('data', 'publicStorefront.js');
  assert.match(publicShape, /limited: Boolean\(product\.limited\)/,
    'toPublicFragrance drops the badge, so nothing a buyer sees can read it');
  assert.match(publicShape, /'limited'/,
    'the public mapper must also keep honouring a product still FILED as Limited, or the badge vanishes '
    + 'from ten perfumes the moment this ships and before anything is re-filed');
}

// --- 5c. And the view the shop actually reads ---------------------------------------------------------
// The storefront does not read storefront_products; it reads storefront_products_public. A Postgres view
// freezes its column list at creation, so a column added to the table is invisible through a view built
// before it. Measured with the anon key after the first migration ran:
//
//   GET /storefront_products_public?select=limited -> 400 42703 column does not exist
//
// Third time in this repo: the English copy columns needed the same follow-up in #181, which is why
// productCopy.selfcheck asserts the same pair of statements.
{
  const dir = join(here, '..', '..', '..', '..', 'supabase', 'migrations');
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(dir).filter((name) => name.endsWith('.sql'));
  const addsColumn = files.filter((name) => /limited/i.test(readFileSync(join(dir, name), 'utf8'))
    && /add column if not exists limited/i.test(readFileSync(join(dir, name), 'utf8')));
  assert.ok(addsColumn.length, 'no migration adds the limited column');

  const recreatesView = files.filter((name) => {
    const sql = readFileSync(join(dir, name), 'utf8');
    return /create or replace view public\.storefront_products_public/.test(sql)
      && /grant select on public\.storefront_products_public to anon, authenticated;/.test(sql);
  });
  assert.ok(recreatesView.length, 'the public view is never recreated, so the shop cannot read new columns');
  // The view must be recreated AFTER the column is added — file names are timestamps, so order is name order.
  assert.ok(recreatesView.sort().at(-1) > addsColumn.sort().at(-1),
    `the newest view rebuild (${recreatesView.sort().at(-1)}) predates the column (${addsColumn.sort().at(-1)}), `
    + 'so the column is still invisible to every buyer');
}

// --- 6. Both product forms can set it, or the flag is unreachable ------------------------------------
for (const [name, file] of [
  ['desktop', ['components', 'product', 'ProductForm.jsx']],
  ['phone', ['components', 'product', 'MobileProductForm.jsx']],
]) {
  const source = read(...file);
  assert.match(source, /checked=\{Boolean\(form\.limited\)\}/, `${name} form cannot set the badge`);
  // The form must LOAD it from the product, asked as the two things that make that true: a default in
  // the empty form, and the product spread into the editable copy.
  //
  // This line used to match `limited: Boolean(product.limited)`, which was the unsaved-changes SNAPSHOT
  // rather than the loader. When that snapshot moved into a shared module the assertion failed on two
  // forms that load `limited` perfectly well — a guard pinned to a line that merely happened to contain
  // the words it wanted.
  assert.match(source, /^ {2}limited: false,$/m, `${name} form has no default for the badge`);
  // ...and the same assertion broke a SECOND time, for the same reason, when the LOADER moved into a
  // shared module too. Twice is a pattern: what this rule cares about is that the product reaches the
  // editable copy, not which file the copy is built in. So it follows the delegation — if the form
  // hands the job to a shared builder, the spread is checked there.
  const loaderDelegate = source.match(/=\s*(toProductFormState)\s*;/)?.[1];
  const loader = loaderDelegate ? read('utils', 'productFormState.js') : source;
  assert.match(loader, /\.\.\.product,/,
    `${name} form does not load the product into its editable copy`
    + (loaderDelegate ? ` (checked in the shared ${loaderDelegate} it delegates to)` : ''));
}

// --- 7. Every surface that printed the raw category now composes both --------------------------------
// Five of them, and they have drifted apart before.
for (const [name, file] of [
  ['catalogue (desktop)', ['pages', 'CatalogPage.jsx']],
  ['product (desktop)', ['pages', 'PublicProductDetailPage.jsx']],
]) {
  const source = read(...file);
  assert.match(source, /cardLabels\(product\)/, `${name} still prints the raw category`);
}

// --- The mirror: a pill named after the badge must find everything wearing it -------------------------
// Splitting `limited` out of `category` is what let FLORAL find Maskumambang. Nobody did the other half.
// The pills are still built from categories and matched by string equality, so tapping LIMITED found the
// perfumes still FILED as Limited and missed every one that had been re-filed — measured on the live
// shop the day this was written: ten wear the badge, the pill returned seven. The three it dropped were
// Aquilaria tuberosa, Maskumambang and Sudra, the three most expensive bottles in the shop, absent from
// exactly the filter someone hunting rare pieces would reach for.
const refiled = { name: 'Sudra', category: 'Woody', limited: true };
const stillFiled = { name: 'old', category: 'Limited', limited: true };
const ordinary = { name: 'HUG', category: 'Floral', limited: false };

assert.equal(matchesCatalogCategory(refiled, 'Limited'), true,
  'a re-filed limited perfume must still answer to the LIMITED pill — that is what the badge promises');
assert.equal(matchesCatalogCategory(refiled, 'Woody'), true,
  'and to its family, which is the whole reason it was re-filed');
assert.equal(matchesCatalogCategory(stillFiled, 'Limited'), true, 'one not yet re-filed still answers too');
// The direction that matters just as much: LIMITED must not become a pill that matches everything.
assert.equal(matchesCatalogCategory(ordinary, 'Limited'), false, 'an ordinary perfume is not limited');
assert.equal(matchesCatalogCategory(ordinary, 'Floral'), true, 'and families still match on the category');
assert.equal(matchesCatalogCategory(ordinary, 'All'), true, 'All matches everything');

// --- A finer family name (Dekito's doc, 25 Dec 2026) answers to every main family in it ---------------
assert.deepEqual(familiesOf('Woody Floral'), ['Woody', 'Floral']);
assert.deepEqual(familiesOf('Dark Woody'), ['Woody']);
assert.deepEqual(familiesOf('Discovery Set'), ['Discovery Set'], 'a name with no main family stays whole');
assert.deepEqual(familiesOf(''), []);
const fine = { slug: 'f', category: 'Woody Floral', limited: true };
for (const pill of ['Woody', 'Floral', 'Limited']) assert.equal(matchesCatalogCategory(fine, pill), true, pill);
assert.equal(matchesCatalogCategory(fine, 'Gourmand'), false);
assert.deepEqual(catalogCategoryPills([fine, { category: 'Dark Woody' }]), ['All', 'Floral', 'Woody', 'Limited'],
  'no pill for a name only one bottle carries (families in their fixed order since 30 Dec 2026)');
assert.deepEqual(cardLabels(fine), ['Woody Floral', 'Limited'], 'the card prints his words, not the pill');

// --- The pill LIST is the other half, and it is built from the category too ---------------------------
// The matcher above finds all ten. It can only be reached through a pill, and the pills come from the
// products' categories — so every perfume re-filed out of 'Limited' removes one of the seven still
// holding that pill on screen. Re-file the last and the pill goes, and with it the only way to reach a
// matcher written for exactly this.
//
// Today's screen must not move, though: while anything is still filed under it, the pill comes from the
// category exactly as before, in the same position.
const asFiled = [
  { slug: 'a', category: 'Limited', limited: true },
  { slug: 'b', category: 'Floral', limited: false },
  { slug: 'c', category: 'Woody', limited: true },
  { slug: 'd', category: 'Floral', limited: false },
];
const byCategoryAlone = ['All', ...new Set(asFiled.map((p) => p.publicCategory || p.category).filter(Boolean))];
// The same pills; since 30 Dec 2026 (Dekito, tidiness pass) the families come first in a fixed order and
// Limited / Discovery Set follow, instead of whatever order the catalogue arrived in.
assert.deepEqual([...catalogCategoryPills(asFiled)].sort(), [...byCategoryAlone].sort(),
  'while a perfume is still filed under Limited the pills must be exactly what the category alone gave');
assert.deepEqual(catalogCategoryPills(asFiled), ['All', 'Floral', 'Woody', 'Limited'], 'families first, then Limited');

// The day the last one is re-filed, which is the stated plan.
const allRefiled = asFiled.map((product) => (
  product.category === 'Limited' ? { ...product, category: 'Woody' } : product
));
// Pinned exactly, position included: the families in their fixed order (30 Dec 2026) and the badge's
// pill goes last. Asserting only that it is present somewhere let it be spliced in among the families,
// which reorders the pills of every shop that has one still filed under Limited.
assert.deepEqual(catalogCategoryPills(allRefiled), ['All', 'Floral', 'Woody', 'Limited'],
  'with every limited perfume re-filed into its family the LIMITED pill must still be offered — ten '
  + 'perfumes wear the badge and the matcher finds all ten, but only if a pill can reach it — and it '
  + 'goes after the families, never among them');

// The direction that matters just as much: it must not become a pill that is always there.
const noneLimited = asFiled.map((product) => ({ ...product, category: 'Floral', limited: false }));
assert.deepEqual(catalogCategoryPills(noneLimited), ['All', 'Floral'],
  'with nothing wearing the badge there must be no LIMITED pill — an empty filter is worse than none');
assert.deepEqual(catalogCategoryPills([]), ['All'], 'and an unloaded catalogue offers only All');

// The pills prefer publicCategory over category, so the matcher has to read it too — a product whose
// inferred public category differs from its own would otherwise be offered a pill it does not answer to,
// which is an empty shop behind a pill the shop itself put there. Equal on every live product today,
// which is exactly why nothing was catching it.
const inferredElsewhere = [{ slug: 'e', category: 'Woody', publicCategory: 'Amber', limited: false }];

// Derived cross-check binding the list to the matcher: no pill may lead to an empty shop.
for (const fixture of [asFiled, allRefiled, noneLimited, inferredElsewhere]) {
  for (const pill of catalogCategoryPills(fixture)) {
    assert.ok(fixture.some((product) => matchesCatalogCategory(product, pill)),
      `the pill "${pill}" is offered but matches no product in the catalogue it was built from`);
  }
}

// And every screen that filters through the shared rule must build its pills through the shared list.
// Counted, not listed: the screens are whichever files filter with matchesCatalogCategory.
const pillScreens = [];
const byHand = [];
const walkPills = (dir) => {
  for (const entry of readdirSync(join(here, '..', dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) { walkPills(rel); continue; }
    if (!/\.jsx$/.test(entry.name)) continue;
    const source = readFileSync(join(here, '..', rel), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (!/matchesCatalogCategory\s*\(/.test(source)) continue;
    pillScreens.push(rel);
    if (!/catalogCategoryPills\s*\(/.test(source) || /publicCategory \|\| \w+\.category/.test(source)) byHand.push(rel);
  }
};
walkPills('pages');
// Floor lowered when the phone storefront retired (2026-10-31): every screen counted here had a phone twin.
assert.ok(pillScreens.length >= 1, `only ${pillScreens.length} catalogue pill screen(s) found — the derivation broke`);
assert.deepEqual(byHand, [],
  'these screens build the pill list out of the category themselves, so the LIMITED pill disappears the '
  + `day the last perfume is re-filed into its family:\n  ${byHand.join('\n  ')}`);

// --- Neither catalogue may start on a category it has not checked -------------------------------------
// The pills are one half of choosing a category; the URL is the other. The desktop page starts at 'All'
// and promotes to ?family= only once that family turns out to be a real category, with a comment saying
// why: "so an unknown ?family= never yields an empty list."
//
// The phone took the URL value straight into useState. Its promotion effect is identical to the
// desktop's — and identical is the problem: the effect only ever SETS a category it recognises, so it
// could never put a wrong one BACK. An unknown ?category= stuck, matchesCatalogCategory matched nothing,
// and the buyer got an empty shop with no way out but tapping a pill. The phone also accepts ?category=
// as well as ?family=, so it has one more way in.
//
// Reachable by a stale link, a shared URL, or the day a category empties: the four mobile mood cards name
// real categories today, and one of them (Fresh) has a single perfume behind it.
//
// Counted, not listed: the catalogues are the files that filter through matchesCatalogCategory.
for (const [name, source] of pillScreens.map((rel) => [rel, readFileSync(join(here, '..', rel), 'utf8')])) {
  // Since 13 Nov 2026 the desktop catalogue DERIVES the category from ?family= on every render instead of
  // seeding state — a derived value corrects itself, so the only thing to hold is the 'All' fallback.
  if (/const activeCategory = useMemo\(/.test(source)) {
    // (Matched without regard to case since 19 Nov 2026: capitalising the first letter could not find the
    // two-word family "Discovery Set", so its pill did nothing.)
    assert.match(source, /return \(wanted && catalogCategories\.find\(\(category\) => String\(category\)\.toLowerCase\(\) === wanted\)\) \|\| 'All';/,
      `${name} derives its category from the address without falling back to 'All' for an unknown family`);
    continue;
  }
  assert.match(source, /const \[activeCategory, setActiveCategory\] = useState\('All'\);/,
    `${name} seeds its active category from somewhere other than 'All'. If that value is not a real `
    + 'category the promotion effect cannot correct it — it only sets categories it recognises — and the '
    + 'shop reads as empty until the buyer taps a pill.');
  // And the correction must still exist, or starting at 'All' would simply ignore the link.
  assert.match(source, /if \((?:categories|catalogCategories)\.includes\(\w+\)\)/,
    `${name} no longer promotes a valid family from the URL, so the mood cards stop filtering anything`);
}

console.log('productBadge selfcheck OK (limited is a badge, the category is free to say the family, and today\'s screen is unchanged)');
