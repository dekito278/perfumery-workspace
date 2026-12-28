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
assert.match(catalog, /hasWorld\(product, region\)/, 'the catalogue marks the same perfumes (Dekito, 29 Dec 2026)');
console.log('perfumeWorlds selfcheck OK');
