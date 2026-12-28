// Sections reveal just before they enter (Dekito, 29 Dec 2026: a quick scroll on a phone showed a
// black screen). `node src/hooks/revealBeforeEnter.selfcheck.mjs`
import assert from 'node:assert/strict';
import fs from 'node:fs';
const hook = fs.readFileSync(new URL('./useScrollReveal.js', import.meta.url), 'utf8');
assert.match(hook, /export function useScrollReveal\(\{ threshold = 0, rootMargin = '0px 0px \d+% 0px' \}/,
  'default: no share of a tall section has to be on screen first, and the margin reaches BELOW the screen');
const css = fs.readFileSync(new URL('../styles/storefront.css', import.meta.url), 'utf8');
const ms = Number(css.match(/--duration-reveal:\s*(\d+)ms/)?.[1]);
assert.ok(ms > 0 && ms <= 600, `the reveal fade stays short (${ms}ms)`);
console.log('revealBeforeEnter selfcheck OK');
