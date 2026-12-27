// `node src/utils/musicPages.selfcheck.mjs`: music on every shop page except a perfume's own page; never Studio.
import assert from 'node:assert/strict';
import { musicAllowedOn } from './musicPages.js';

for (const path of ['/', '/home', '/catalog', '/catalog/', '/journal', '/articles/oud', '/about', '/help', '/reviews', '/bespoke',
  '/terms', '/privacy', '/cart', '/checkout', '/payment', '/pay/abc', '/welcome', '/customer', '/customer/invoice/SV-1',
  '/track', '/track/abc', '/track-order', '/track-order/abc']) {
  assert.ok(musicAllowedOn(path), `music plays on ${path}`);
}
for (const path of ['/products/hug-n-1', '/catalog/hug-n-1', '/hug', '/login', '/studio', '/mobile/studio', '/dashboard', '/formulas']) {
  assert.ok(!musicAllowedOn(path), `no music on ${path}`);
}
console.log('[musicPages] every shop page but a perfume page');
