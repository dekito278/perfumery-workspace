// One perfume's unfinished copy must not stop a deploy (30 Nov 2026).
//
// The build compares each perfume's search snippet between the two shops, to catch the snippet being built
// from the wrong field. But the snippets are Dekito's own words: on 29 Nov he published Chypre Oud with no
// description yet — three words of notes in one shop, the full note list in the other — and that one product
// failed the build. Every deploy after it failed too, and nothing told him. Found only because two unrelated
// pull requests went red.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { snippetImbalanceLimit } from './snippetBalance.js';

assert.equal(snippetImbalanceLimit(28), 7, 'a quarter of the catalogue');
assert.equal(snippetImbalanceLimit(3), 2, 'never fewer than two — one or two unfinished perfumes are content');
assert.equal(snippetImbalanceLimit(0), 2);
// The regression this check was written for moved all 18 products at once: still caught.
assert.ok(18 > snippetImbalanceLimit(18));

const build = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'tools', 'build.mjs'), 'utf8');
assert.match(build, /if \(lopsided\.length > snippetImbalanceLimit\(comparedSnippets\)\) problems\.push\(\.\.\.lopsided\);/,
  'only a catalogue-wide imbalance is a build problem');
assert.match(build, /else if \(lopsided\.length\) \{\s*console\.warn\(/, 'a few are named in the log, so they can be filled in');
assert.doesNotMatch(build, /if \(ratio < 0\.6\) \{\s*problems\.push\(/, 'one product must not reach `problems` directly again');

console.log('ownerCopyNeverStopsADeploy selfcheck OK');
