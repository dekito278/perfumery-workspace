// Designed perfume pages (Dekito, 26 Dec 2026, Maskumambang first). What must not drift:
// the words are HIS description, never copied into the code; every picture of the journey exists for phone and laptop,
// small enough for a phone; the music starts by itself but can be turned off, and stays off; the opening can sell the bottle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maskumambangLines, sceneLinesFor } from './sceneLines.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(HERE, '../..');
const read = (file) => fs.readFileSync(path.join(WEB, file), 'utf8');

const ID = 'Dari seri Macapat.\n\nMaskumambang adalah tembang yang pertama, tentang sesuatu yang masih mengambang: kehidupan yang baru mulai terbentuk di dalam perut ibu. Belum punya nama, belum punya wujud, tapi sudah ada.\n\nIbu di sini adalah melati sambac yang basah, ditemani cempaka yang sama basahnya. Olibanum memberi hangat yang tenang seperti doa, lalu musk menutupnya seperti selimut.';
const EN = 'From the Macapat series.\n\nMaskumambang is the first of the songs: about something still floating — a life only beginning to take shape inside a mother. No name yet, no form yet, and already there.\n\nThe mother here is a wet jasmine sambac, with cempaka just as wet beside it. Olibanum gives a warmth as quiet as a prayer, then musk closes over it like a blanket.';
for (const text of [ID, EN]) {
  const lines = maskumambangLines(text);
  assert.ok(lines, 'the description as it stands on 26 Dec 2026 fills the scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(maskumambangLines(ID).birth, 'Belum punya nama, belum punya wujud, tapi sudah ada.');
assert.equal(maskumambangLines(EN).blanket, 'then musk closes over it like a blanket.');
assert.equal(maskumambangLines('Satu paragraf saja.'), null, 'a description of another shape falls back to the ordinary page');
assert.equal(maskumambangLines(''), null);
assert.equal(sceneLinesFor('wongka', ID), null, 'a perfume without a design keeps the ordinary page');

const scene = read('src/scenes/maskumambang/MaskumambangScene.jsx') + read('src/scenes/maskumambang/engine.js');
assert.doesNotMatch(scene, /Belum punya|Olibanum memberi|No name yet/, 'the story is read from the product, not written in the code');

const media = path.join(WEB, 'public/brand/scenes/maskumambang');
const FRAMES = Number(read('src/scenes/maskumambang/engine.js').match(/const FRAMES = (\d+);/)[1]);
for (const [dir, cap] of [['j', 30], ['jw', 60]]) {
  let total = 0;
  for (let i = 0; i < FRAMES; i += 1) {
    const file = path.join(media, dir, `${String(i).padStart(3, '0')}.webp`);
    assert.ok(fs.existsSync(file), `${dir}/${path.basename(file)} is missing: the journey would stop there`);
    const size = fs.statSync(file).size;
    assert.ok(size < cap * 1024, `${dir}/${path.basename(file)} is over ${cap} KB`);
    total += size;
  }
  assert.ok(total < (dir === 'j' ? 4 : 8) * 1024 * 1024, `the ${dir} journey weighs ${Math.round(total / 1024)} KB: too heavy for a phone line`);
}
for (const name of ['drop', 'fall']) for (const size of ['', '-wide']) {
  const film = path.join(media, `${name}${size}.mp4`);
  assert.ok(fs.existsSync(film), `${name}${size}.mp4 is missing`);
  assert.ok(fs.statSync(film).size < 1400 * 1024, `${name}${size}.mp4 is over 1.4 MB: too heavy for a phone line`);
}
for (const size of ['', '-wide']) assert.ok(fs.existsSync(path.join(media, `drop${size}.jpg`)), `drop${size}.jpg stands in until the film plays`);
assert.ok(fs.statSync(path.join(media, 'udan-mas.mp3')).size < 800 * 1024, 'the music stays under 800 KB');
assert.match(read('vercel.json'), /media-src 'self' blob:/, 'the films play from memory, which the security header must allow');

const music = read('src/scenes/sceneMusic.js');
assert.match(music, /listen\(\);[\s\S]*start\(\)/, 'the music starts by itself, or on the first tap where the browser asks for one');
assert.match(music, /remember\('off'\)/, 'turned off stays off');
assert.match(scene, /data-music-toggle/, 'music that starts by itself always has its off button');

const page = read('src/pages/PublicProductDetailPage.jsx');
assert.match(page, /lazy\(\(\) => import\('@\/scenes\/maskumambang/, 'the scene is loaded on its own page only');
assert.match(page, /<Opening[\s\S]*?onClick=\{\(\) => handleAddToCart\(\)\} disabled=\{soldOut\}>\{buyLabel\}[\s\S]*?<\/Opening>/, 'the opening sells the bottle with the page\'s own button');
console.log('designedPages.selfcheck ok');
