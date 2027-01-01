// `node src/utils/firstBundleWeight.selfcheck.mjs`
//
// Seventh visitor audit, 13 Nov 2026: every page shipped the same 449 KB of JavaScript, and the first
// bundle carried all four hand-drawn motifs (217 KB, the 159 KB scribble included) for the one vessel the
// shop draws. Measured after: the entry chunk went from 812 KB to 561 KB raw (227 to 170 KB gzipped).
//   1. a screen imports the motif it draws, never the table of all of them;
//   2. pages that are rarely the first visit (bespoke, tracking, journal) load when visited;
//   3. Studio's DM Sans is not an @import in the shop's stylesheet (it blocked every shop page's render).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(src, ...parts), 'utf8');

const lineArt = read('components', 'line', 'LineArt.jsx');
assert.doesNotMatch(lineArt, /from '\.\/paths\.js'/, 'LineArt must import each motif, not the table of all of them');
assert.match(lineArt, /import vessel from '\.\/motifs\/vessel\.js';/);
assert.deepEqual(readdirSync(join(src, 'components', 'line', 'motifs')).sort(), ['divider.js', 'mark.js', 'scribble.js', 'vessel.js']);

const app = read('App.jsx');
for (const page of ['BespokePage', 'PublicTrackingPage', 'PublicJournalPage']) {
  assert.match(app, new RegExp(`const ${page} = lazyRoute\\(\\(\\) => import\\('@/pages/${page}\\.jsx'\\)\\);`), `${page} loads when visited`);
}
for (const page of ['HomePage', 'CatalogPage', 'PublicProductDetailPage', 'CartPage']) {
  assert.match(app, new RegExp(`^import ${page} from '@/pages/${page}\\.jsx';`, 'm'), `${page} stays in the first bundle — the buying path never waits on a second request`);
}
// Checkout left the first bundle on 15 Nov 2026 (−18 kB brotli for every visitor, most of whom never
// check out). The rule above still holds for it: the chunk is fetched the moment something goes into the
// cart, and again when the cart opens, so the tap on "Lanjut ke checkout" does not wait on it.
assert.match(app, /const CheckoutPage = lazyRoute\(\(\) => import\('@\/pages\/CheckoutPage\.jsx'\)\);/);
assert.match(app, /window\.addEventListener\(CART_ITEM_ADDED_EVENT, prefetch, \{ once: true \}\);/, 'checkout is fetched at the first add-to-cart');
assert.match(app, /<PrefetchCheckoutOnAdd \/>/);

// The catch-all `vendor` chunk is eager. Studio's drawer/select/tooltip (+ floating-ui) and recharts'
// decimal.js-light/fast-equals sat in it until 15 Nov 2026 — 280 kB raw on every buyer's first visit.
{
  const vite = readFileSync(join(src, '..', 'vite.config.js'), 'utf8');
  for (const lib of ['/node_modules/vaul/', '/node_modules/@radix-ui/react-select/', '/node_modules/@floating-ui/', '/node_modules/decimal.js-light/', '/node_modules/fast-equals/']) {
    assert.ok(vite.includes(`'${lib}'`), `${lib} has no chunk of its own, so it falls into the eager vendor chunk again`);
  }
}

assert.doesNotMatch(read('index.css'), /@import url\('https:\/\/fonts\.googleapis\.com/, 'no font @import blocking the shop');
// Since 29 Dec 2026 every face is self-hosted (styles/fonts.css): @font-face files download only when a page
// sets text in them, so Studio's DM Sans costs a shop page nothing, and no other host holds the first paint.
assert.doesNotMatch(readFileSync(join(src, '..', 'index.html'), 'utf8'), /fonts\.googleapis\.com/, 'no font stylesheet from another host');
assert.match(read('main.jsx'), /import '@\/styles\/fonts\.css';/, 'the self-hosted faces are loaded');

// 1 Jan 2027: fontsource's latin-ext faces claim the space (U+20, U+A0, U+0, U+D), so every page downloaded
// each face twice (~110–190 KB on a phone). The build's own PostCSS plugin takes those single points out; a
// range like the latin face's U+20-7E stays, and a real ā or ₹ still pulls the extra file. Run on the real files.
{
  const { default: postcss } = await import('postcss');
  const config = await import(join(src, '..', 'postcss.config.js'));
  assert.ok(config.default.plugins.includes(config.spaceOnlyInLatinFaces), 'the space-point plugin is in the build');
  const face = (file) => readFileSync(join(src, '..', '..', '..', 'node_modules', '@fontsource', file), 'utf8');
  const range = async (file) => (await postcss([config.spaceOnlyInLatinFaces]).process(face(file), { from: undefined })).css.match(/unicode-range:([^;]+)/)[1].split(',').map((p) => p.trim());
  for (const file of ['inter/latin-ext-400.css', 'cormorant-garamond/latin-ext-400.css', 'jetbrains-mono/latin-ext-400.css']) {
    const ext = await range(file);
    assert.ok(!ext.some((p) => /^U\+(0|D|20|A0)$/i.test(p)), `${file} no longer claims the space`);
    assert.ok(ext.some((p) => /^U\+20A0-/i.test(p)) || ext.some((p) => /^U\+100-/i.test(p)), `${file} still covers ā / ₹`);
  }
  assert.ok((await range('inter/latin-400.css')).includes('U+20-7E'), 'the latin face keeps the space');
}
const html = readFileSync(join(src, '..', 'index.html'), 'utf8');
assert.match(html, /<link rel="preconnect" href="%VITE_SUPABASE_URL%" crossorigin \/>/, 'the data connection opens while the scripts download');
assert.match(html, /<link rel="preconnect" href="%VITE_SUPABASE_URL%" \/>/, 'and the image connection too');

console.log('firstBundleWeight selfcheck OK (one motif per screen, rare pages on demand, no blocking font import, no font twice for a space, Supabase preconnected)');
