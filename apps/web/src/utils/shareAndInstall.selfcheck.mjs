// `node src/utils/shareAndInstall.selfcheck.mjs`
//
// Audit of what sits outside the pages (29 Dec 2026, Dekito: "Bole kerjakan semua"): the installed app, its
// icons, the bare domain's canonical, and the ready-made WhatsApp greetings.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MESSAGES } from '../i18n/messages.js';

const web = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (...parts) => readFileSync(join(web, ...parts), 'utf8');

// A buyer who installs the shop and long-presses its icon saw "Formulas" and "Materials" — Studio pages.
const manifest = JSON.parse(read('public', 'manifest.webmanifest'));
for (const shortcut of manifest.shortcuts || []) {
  assert.match(shortcut.url, /^\/(catalog|cart|track-order)\b/, `manifest shortcut ${shortcut.name} leads a buyer into Studio`);
}
assert.doesNotMatch(manifest.description, /studio|formula|raw material/i, 'the install description is for buyers');

// The icon is cream on dark like the shop since the redesign; the old green on black was near invisible.
assert.doesNotMatch(read('public', 'favicon.svg'), /#263d27/i, 'favicon is still the old dark green');
assert.ok(existsSync(join(web, 'public', 'favicon.ico')), 'favicon.ico is missing (404 for apps that ask for it)');

// "/" serves the home page from the shared shell, which cannot carry a canonical in its HTML (it also answers
// /cart and the rest), so the bare domain names /home as canonical in a header instead.
const root = JSON.parse(read('vercel.json')).headers.find((rule) => rule.source === '/');
assert.ok(root && root.headers.some((h) => h.key === 'Link' && /\/home>; rel="canonical"/.test(h.value)), 'the bare domain names /home as canonical');

// Every ready-made WhatsApp message greets the same shop, and the footer link carries one.
for (const shop of ['id', 'en']) {
  for (const [key, text] of Object.entries(MESSAGES[shop])) {
    assert.doesNotMatch(text, /^(Halo|Hello) Solivagant\b/, `${shop}.${key} greets "Solivagant" in a different case`);
  }
}
assert.match(read('src', 'components', 'storefront', 'StorefrontFooter.jsx'), /wa\.me\/\$\{whatsapp\}\?text=/, 'the footer WhatsApp link opens an empty chat');

// The name is SOLIVAGANT in every title and line the shop writes (29 Dec 2026); home.ngLead is Dekito's own
// signed sentence and keeps his spelling.
for (const shop of ['id', 'en']) {
  for (const [key, text] of Object.entries(MESSAGES[shop])) {
    if (key !== 'home.ngLead') assert.doesNotMatch(text, /\bSolivagant\b/, `${shop}.${key} writes "Solivagant"`);
  }
}

console.log('shareAndInstall selfcheck OK (buyer shortcuts, cream icons, / canonical, one greeting)');
