// `node src/utils/moodTwins.selfcheck.mjs` — 30 Dec 2026 ("atur lau aje"): Studio held one file in the Fresh
// and Gourmand mood tiles and the hero's photo in Floral, so Home showed the same picture twice. A tile
// whose file is already on Home shows its own film still; a new, different upload shows at once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { siteImageEntries, HOME_PHOTO_ORDER } from './siteImageMap.js';

const file = (name, eTag, updated_at = '2026-09-08') => ({ name, updated_at, metadata: { eTag: `"${eTag}"` } });
const slots = (files) => siteImageEntries(files).map(([slot]) => slot).sort();

// The live bucket on 30 Dec 2026.
const live = [
  file('home-hero.png', 'A'), file('home-statement.png', 'A'), file('about-hero.png', 'A'), file('mood-floral.png', 'A'),
  file('mood-fresh.jpg', 'B'), file('mood-gourmand.jpg', 'B'), file('mood-woody.png', 'C'), file('catalog-banner.png', 'C'),
];
assert.deepEqual(slots(live), ['about-hero', 'catalog-banner', 'home-hero', 'home-statement', 'mood-fresh', 'mood-woody'],
  'Gourmand (twin of Fresh) and Floral (the hero) fall back to their stills; pages other than Home keep theirs');

// He uploads a different Gourmand photo: it shows.
assert.ok(slots([...live.filter((f) => f.name !== 'mood-gourmand.jpg'), file('mood-gourmand.webp', 'D', '2026-12-31')]).includes('mood-gourmand'));
// No eTag (an older listing) is never read as a twin.
assert.deepEqual(slots([{ name: 'mood-fresh.jpg' }, { name: 'mood-gourmand.jpg' }]), ['mood-fresh', 'mood-gourmand']);

// The order is Home's own: hero first, the tiles as HomePage lists them.
const home = readFileSync(new URL('../pages/HomePage.jsx', import.meta.url), 'utf8');
const tiles = [...home.matchAll(/siteImageKey: '(mood-[a-z]+)'/g)].map((m) => m[1]);
assert.deepEqual(HOME_PHOTO_ORDER.filter((slot) => slot.startsWith('mood-')), tiles, 'HOME_PHOTO_ORDER drifted from the tiles on Home');
assert.equal(HOME_PHOTO_ORDER[0], 'home-hero');
console.log('moodTwins: ok');
