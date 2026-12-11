// `node src/utils/reviews.selfcheck.mjs`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// English shop: each review can be opened in Google Translate (11 Dec 2026). Only the words travel, never
// the buyer's name, and the Indonesian shop does not show the link.
{
  const item = readFileSync(new URL('../components/storefront/ProductReviews.jsx', import.meta.url), 'utf8');
  assert.match(item, /isInternational && review\.body \? \(\s*<a\s*href=\{translateUrl\(\[review\.body, review\.reply\]/,
    'the Translate link is English-shop only and sends the review text alone');
  assert.match(item, /translate\.google\.com\/\?sl=id&tl=en/, 'Indonesian → English');
  assert.doesNotMatch(item.slice(item.indexOf('translateUrl([')).split(')}')[0], /displayName/, 'no name in the URL');
}
