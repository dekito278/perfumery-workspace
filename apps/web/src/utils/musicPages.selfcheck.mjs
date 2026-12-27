// `node src/utils/musicPages.selfcheck.mjs`: music on the browsing pages, never on a product page or checkout.
import assert from 'node:assert/strict';
import { musicAllowedOn } from './musicPages.js';

for (const path of ['/', '/home', '/catalog', '/catalog/', '/journal', '/articles/oud', '/about', '/help', '/reviews', '/bespoke']) {
  assert.ok(musicAllowedOn(path), `music plays on ${path}`);
}
for (const path of ['/products/hug-n-1', '/catalog/hug-n-1', '/hug', '/cart', '/checkout', '/payment', '/pay/abc', '/track-order', '/customer', '/login', '/studio', '/mobile/studio', '/privacy']) {
  assert.ok(!musicAllowedOn(path), `no music on ${path}`);
}
console.log('[musicPages] browsing pages only');
