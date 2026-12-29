// `node src/utils/catalogCategory.selfcheck.mjs`
//
// A catalogue card prints product.category; the filter pills are built from publicCategory. Those were
// two different vocabularies on one screen: the cards read "Limited" and "Fresh" while the pills offered
// "Aquatic", which no card ever showed — and ten of eighteen products, the most expensive ones, could not
// be filtered for at all.
//
// They agree because inferPublicCategory returns the owner's own category when there is one, and guesses
// only for a product that has none. This holds that.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..');
const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^[ \t]*\/\/.*$/gm, ' ');

const storefront = strip(readFileSync(join(src, 'data', 'publicStorefront.js'), 'utf8'));
const infer = storefront.slice(storefront.indexOf('const inferPublicCategory'), storefront.indexOf('const inferMaterialHighlights'));

// The explicit category must be consulted before any keyword rule runs.
const explicitAt = infer.indexOf('product.category');
const firstGuessAt = infer.search(/if \(\/[a-z|]+\/\.test\(searchText\)\)/);
assert.ok(explicitAt !== -1, 'inferPublicCategory no longer looks at product.category');
assert.ok(firstGuessAt !== -1, 'the keyword rules are gone — update this guard');
assert.ok(
  explicitAt < firstGuessAt,
  'inferPublicCategory guesses before checking the category the owner set, so the filter pills and the '
  + 'card labels will disagree again',
);
assert.match(infer, /if \(explicit\) return explicit;/, 'the explicit category is read but not returned');

// Both catalogue pages must build their pills from the same field, and the card must print a value that
// can appear as a pill.
//
// Held as the RULE, for the second time in this file and for the same reason the card label below is:
// the two pages used to spell the expression out themselves and this asserted that spelling, so moving
// it into one shared builder — which is the fix for the LIMITED pill vanishing as perfumes are re-filed
// — read as a regression. What has to be true is that the pills come from the field the card prints,
// wherever that sentence now lives.
for (const page of ['pages/CatalogPage.jsx']) {
  const text = strip(readFileSync(join(src, page), 'utf8'));
  assert.match(text, /catalogCategoryPills\(/,
    `${page}: the pill list is built by hand again instead of by the one shared builder`);
}
{
  // Sliced to the builder's own body: matchesCatalogCategory in the same file reads the same two fields,
  // so a whole-file search for them stayed green with the builder reading neither.
  const badge = strip(readFileSync(join(src, 'utils', 'productBadge.js'), 'utf8'));
  const builder = badge.slice(badge.indexOf('export const catalogCategoryPills'));
  const body = builder.slice(0, builder.indexOf('\n};') + 1);
  assert.ok(body.length > 40 && body.length < builder.length, 'could not isolate catalogCategoryPills — update this guard');
  assert.match(body, /publicCategory \|\| product\?\.category/,
    'catalogCategoryPills stopped building the pills from publicCategory || category, so the pills and '
    + 'the card labels now speak different languages');
}

const desktop = strip(readFileSync(join(src, 'pages', 'CatalogPage.jsx'), 'utf8'));
// Held as the RULE — the card's label comes from the same field the pills filter on — rather than as the
// expression that used to carry it. "Limited" moved out of the category into its own badge column, so the
// card now composes familyLabel (which IS product.category when it names a family) with that badge. The
// vocabularies still match; pinning the old shape made a correct change look like a regression.
assert.match(
  desktop,
  /(catalog-card__category|ng-cat-row__label|ng-cat-card__label)[^"]*">\{(product\.(public)?[Cc]ategory|cardLabels\(product\))/,
  'the card label no longer prints a category field — check it still matches what the pills filter on',
);

// And cardLabels must still be BUILT from the category, or the two vocabularies part company quietly.
{
  const badge = strip(readFileSync(join(src, 'utils', 'productBadge.js'), 'utf8'));
  assert.match(badge, /const category = String\(product\?\.category \|\| ''\)\.trim\(\);/,
    'familyLabel stopped reading product.category, so the card and the pills now speak different languages');
}


// The chip row and the search field never share a row: side by side, the field dropped to a new row when the
// real chips replaced the placeholders and the grid jumped 60px on desktop (CLS 0.28, 29 Dec 2026).
assert.match(desktop, /<div className="flex flex-col gap-4">\s*(?:\{ ?\}\s*)*<div className="[^"]*" role="list"/, 'catalogue chips and search sit on rows of their own');
assert.match(desktop, /<div className="flex min-w-\[240px\] flex-1 basis-0 flex-col gap-5">/, 'the catalogue title block sizes from zero, so a longer eyebrow never pushes the lead down');
assert.match(desktop, /xl:flex-wrap xl:overflow-visible xl:px-0" role="list"/, 'the chip row wraps only from 1280px, where the chips fit on one line');
// The English catalogue jumped 0.11 on a slow phone (29 Dec 2026): the wear row arrived with the data and is two
// rows tall in English, and the count above the title wraps to two lines on a phone. Both hold their room.
assert.match(desktop, /<WearFilter products=\{products\} pending=\{isLoading\}/, 'the wear row is drawn, inert, while the catalogue loads');
assert.match(strip(readFileSync(join(src, 'components', 'storefront', 'WearFilter.jsx'), 'utf8')), /const facets = pending \? WEAR_KEYS :/, 'a pending wear row shows every facet');
assert.match(desktop, /className="ng-eyebrow ng-mono m-0 min-h-\[2lh\] md:min-h-0"/, 'the count above the title holds two lines on a phone');

console.log('catalogCategory selfcheck OK (owner category wins, pills and cards share one vocabulary)');
