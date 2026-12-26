// Designed perfume pages (Dekito, 26 Dec 2026, Maskumambang first). What must not drift:
// the words are HIS description, never copied into the code; every picture of the journey exists for phone and laptop,
// small enough for a phone; the music starts by itself but can be turned off, and stays off; the opening can sell the bottle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ayangLines, maskumambangLines, sceneLinesFor } from './sceneLines.js';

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

// Ayang-ayang (26 Dec 2026): a question, where it came from, and the scent in three sentences.
const AY_ID = 'Sakit gak, jatuh cinta sama orang yang gak bisa kita gapai?\n\nAyang-ayang lahir dari rasa itu. Sesuatu yang tidak pernah selesai, yang akhirnya cuma tinggal jadi angan-angan.\n\nWanginya white floral yang lembut, lalu dihangatkan amber dan musk. Sedih, tapi menghangatkan. Seperti mengenang seseorang yang memang tidak pernah jadi milik kita.';
const AY_EN = 'Does it hurt, loving someone you can never reach?\n\nAyang-ayang came out of that feeling. Something that never resolves, and in the end is only ever a daydream.\n\nWhite florals, soft, then warmed by amber and musk. Sad, but warming. Like remembering someone who was never going to be yours.';
for (const text of [AY_ID, AY_EN]) {
  const lines = ayangLines(text);
  assert.ok(lines, 'Ayang-ayang\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(ayangLines(AY_ID).memory, 'Seperti mengenang seseorang yang memang tidak pernah jadi milik kita.');
assert.equal(ayangLines(ID), null, 'another perfume\'s shape is not read as Ayang-ayang\'s');
assert.ok(sceneLinesFor('ayang-ayang', AY_EN), 'the English shop gets the scene too');

const SCENES = [['maskumambang', 'MaskumambangScene.jsx'], ['ayang-ayang', 'AyangScene.jsx']];
const scene = SCENES.map(([dir, file]) => read(`src/scenes/${dir}/${file}`) + read(`src/scenes/${dir}/engine.js`)).join('\n');
assert.doesNotMatch(scene, /Belum punya|Olibanum memberi|No name yet|angan-angan|Sedih, tapi|can never reach/, 'the story is read from the product, not written in the code');

for (const [slug] of SCENES) {
const media = path.join(WEB, `public/brand/scenes/${slug}`);
const FRAMES = Number(read(`src/scenes/${slug}/engine.js`).match(/const FRAMES = (\d+);/)[1]);
for (const [dir, cap] of [['j', 30], ['jw', 60]]) {
  let total = 0;
  for (let i = 0; i < FRAMES; i += 1) {
    const file = path.join(media, dir, `${String(i).padStart(3, '0')}.webp`);
    assert.ok(fs.existsSync(file), `${dir}/${path.basename(file)} is missing: the journey would stop there`);
    const size = fs.statSync(file).size;
    assert.ok(size < cap * 1024, `${dir}/${path.basename(file)} is over ${cap} KB`);
    total += size;
  }
  assert.ok(total < (dir === 'j' ? 4 : 8) * 1024 * 1024, `the ${slug} ${dir} journey weighs ${Math.round(total / 1024)} KB: too heavy for a phone line`);
}
}
const media = path.join(WEB, 'public/brand/scenes/maskumambang');
for (const name of ['drop', 'fall']) for (const size of ['', '-wide']) {
  const film = path.join(media, `${name}${size}.mp4`);
  assert.ok(fs.existsSync(film), `${name}${size}.mp4 is missing`);
  assert.ok(fs.statSync(film).size < 1400 * 1024, `${name}${size}.mp4 is over 1.4 MB: too heavy for a phone line`);
}
for (const size of ['', '-wide']) assert.ok(fs.existsSync(path.join(media, `drop${size}.jpg`)), `drop${size}.jpg stands in until the film plays`);
for (const file of ['maskumambang/udan-mas.mp3', 'ayang-ayang/ayang.mp3']) assert.ok(fs.statSync(path.join(WEB, 'public/brand/scenes', file)).size < 800 * 1024, `${file}: the music stays under 800 KB`);
assert.match(read('vercel.json'), /media-src 'self' blob:/, 'the films play from memory, which the security header must allow');

const music = read('src/scenes/sceneMusic.js');
assert.match(music, /listen\(\);[\s\S]*start\(\)/, 'the music starts by itself, or on the first tap where the browser asks for one');
assert.match(music, /remember\('off'\)/, 'turned off stays off');
for (const [dir, file] of SCENES) assert.match(read(`src/scenes/${dir}/${file}`), /data-music-toggle/, `${dir}: music that starts by itself always has its off button`);

const page = read('src/pages/PublicProductDetailPage.jsx');
for (const [dir] of SCENES) assert.match(page, new RegExp(`lazy\\(\\(\\) => import\\('@/scenes/${dir}/`), `the ${dir} scene is loaded on its own page only`);
assert.match(page, /<Opening[\s\S]*?onClick=\{\(\) => handleAddToCart\(\)\} disabled=\{soldOut\}>\{buyLabel\}[\s\S]*?<\/Opening>/, 'the opening sells the bottle with the page\'s own button');
console.log('designedPages.selfcheck ok');
