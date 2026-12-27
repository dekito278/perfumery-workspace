// `node src/utils/musicPages.selfcheck.mjs`: music on every shop page except a perfume's own page; never Studio.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { musicAllowedOn } from './musicPages.js';

for (const path of ['/', '/home', '/catalog', '/catalog/', '/journal', '/articles/oud', '/about', '/help', '/reviews', '/bespoke',
  '/terms', '/privacy', '/cart', '/checkout', '/payment', '/pay/abc', '/welcome', '/customer', '/customer/invoice/SV-1',
  '/track', '/track/abc', '/track-order', '/track-order/abc']) {
  assert.ok(musicAllowedOn(path), `music plays on ${path}`);
}
for (const path of ['/products/hug-n-1', '/catalog/hug-n-1', '/hug', '/login', '/studio', '/mobile/studio', '/dashboard', '/formulas']) {
  assert.ok(!musicAllowedOn(path), `no music on ${path}`);
}

// Our own file, not a YouTube player (28 Dec 2026: the player cost a slow phone 3–4 MB and doubled the load time).
const player = readFileSync(new URL('../components/storefront/BackgroundMusic.jsx', import.meta.url), 'utf8');
const src = player.match(/MUSIC_SRC = '([^']+)'/)?.[1];
assert.ok(src && existsSync(new URL(`../../public${src}`, import.meta.url)), `the music file ${src} is in public/`);
assert.ok(!/youtube|<iframe/i.test(player.replace(/\/\/.*$/gm, '')), 'the background music never loads a YouTube player');
assert.match(player, /preload = 'none'/, 'nothing of the music is downloaded before it is asked to play');
console.log('[musicPages] every shop page but a perfume page; own file, no YouTube');
