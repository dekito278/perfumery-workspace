// "Masuk ke dunianya": every designed perfume page has a door on the home page, and every door's still
// exists in public/. `node src/components/storefront/perfumeWorlds.selfcheck.mjs`
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('./PerfumeWorlds.jsx', import.meta.url), 'utf8');
const frames = Object.fromEntries([...src.matchAll(/^\s+'?([a-z0-9-]+)'?: (\d+),$/gm)].map((m) => [m[1], Number(m[2])]));
const pdp = fs.readFileSync(new URL('../../pages/PublicProductDetailPage.jsx', import.meta.url), 'utf8');
const designed = [...pdp.matchAll(/^\s+'?([a-z0-9-]+)'?: lazy\(\(\) => import\('@\/scenes\//gm)].map((m) => m[1]);
assert.ok(designed.length >= 16, `read the designed pages (${designed.length})`);
for (const slug of designed) {
  assert.ok(frames[slug] !== undefined, `${slug} has a designed page but no door on the home page: add a still to WORLD_FRAMES`);
}
for (const [slug, frame] of Object.entries(frames)) {
  const file = new URL(`../../../public/brand/scenes/${slug}/j/${String(frame).padStart(3, '0')}.webp`, import.meta.url);
  assert.ok(fs.existsSync(file), `${slug}: still ${frame} exists`);
}
const home = fs.readFileSync(new URL('../../pages/HomePage.jsx', import.meta.url), 'utf8');
assert.match(home, /<PerfumeWorlds products=\{publicCatalog\} \/>/, 'the home page shows the doors');
assert.match(src, /sceneLinesFor\(product\.slug, productCopyFor\(product, region\)\.description\)/, 'a door only where the designed page really opens');
const catalog = fs.readFileSync(new URL('../../pages/CatalogPage.jsx', import.meta.url), 'utf8');
// Dekito, 30 Dec 2026: the red "Punya dunianya sendiri" line on the catalogue cards is gone; the Home doors stay.
assert.doesNotMatch(catalog, /catalog\.hasWorld/, 'the catalogue cards carry no world mark');
// The four mood tiles fall back to film stills (29 Dec 2026): each file is there.
const stills = [...home.matchAll(/still: '([a-z0-9-]+\/j\/\d{3})'/g)].map((m) => m[1]);
assert.equal(stills.length, 4, 'every mood tile names a still');
for (const still of stills) {
  assert.ok(fs.existsSync(new URL(`../../../public/brand/scenes/${still}.webp`, import.meta.url)), `mood still ${still} exists`);
}
console.log('perfumeWorlds selfcheck OK');
