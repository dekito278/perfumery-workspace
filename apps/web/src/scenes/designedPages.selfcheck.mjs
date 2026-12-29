// Designed perfume pages (Dekito, 26 Dec 2026, Maskumambang first). What must not drift:
// the words are HIS description, never copied into the code; every picture of the journey exists for phone and laptop,
// small enough for a phone; the music starts by itself but can be turned off, and stays off; the opening can sell the bottle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hugLines, waybackLines, samhainLines, eldfLines, luwakLines, jasonLines, farmLines, irisLines, tulipeLines, aquilariaLines, ambarLines, ayangLines, chypreLines, patchouliLines, vetiverLines, vanilleLines, planifoliaLines, roseLines, jataLines, lintangLines, maskumambangLines, panturaLines, sceneLinesFor, sudraLines, wongkaLines } from './sceneLines.js';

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

// Lintang Asmoro (26 Dec 2026): the name; the woman and her star; the washing, the yard and kantil; the late night.
const LA_ID = 'Lintang Asmoro, "bintang cinta".\n\nDi bayanganku ada perempuan yang sedang jatuh cinta, duduk di teras, memandangi langit sampai larut. Langitnya putih, tapi ada satu bintang yang paling terang, dan dia memilih bintang itu.\n\nBajunya masih wangi cucian yang baru kering. Dari halaman ada melati, muguet, dan kantil. Orang Jawa bilang kantil itu kumantil, selalu melekat, seperti perasaan yang tidak mau pergi.\n\nLalu malam makin larut, dan yang tinggal cuma musk dan cendana yang hangat di kulit.';
const LA_EN = 'Lintang Asmoro, "the star of love".\n\nIn my head there is a woman who has just fallen in love, sitting on a porch, watching the sky until it is late. The sky is white, but one star is the brightest, and that is the one she chooses.\n\nHer clothes still smell of laundry that has just dried. From the yard come jasmine, lily-of-the-valley and kantil, the white champaca. The Javanese say kantil is kumantil, always clinging, like a feeling that will not leave.\n\nThen the night gets later, and all that stays is musk and sandalwood, warm on the skin.';
for (const text of [LA_ID, LA_EN]) {
  const lines = lintangLines(text);
  assert.ok(lines, 'Lintang Asmoro\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(lintangLines(AY_ID), null, 'another perfume\'s shape is not read as Lintang Asmoro\'s');

// Sudra (26 Dec 2026): the tribute; the field at dawn; the scent; the wood; what it is about (the English has two sentences there).
const SU_ID = 'Sudra adalah penghormatan untuk tangan-tangan yang jarang disorot, untuk mereka yang hidupnya berdenyut dari tanah, keringat, dan waktu.\n\nBayangkan sawah pagi-pagi sekali. Embunnya belum kering, tanahnya masih basah, dan ada orang yang sudah mendorong gerobak penuh padi.\n\nKapulaga hijau, allspice, dan cengkeh datang duluan, seperti udara dingin yang pelan-pelan jadi hangat. Lalu padi, rumput basah, dan jerami.\n\nYang tinggal cuma kayu yang hangat dan tidak minta diperhatikan.\n\nSudra bukan tentang kemewahan, tapi tentang keberlangsungan, tentang kerja yang sunyi.';
const SU_EN = 'Sudra is a tribute to the hands nobody photographs, to people whose lives run on soil, sweat, and time.\n\nPicture a rice field very early in the morning. The dew has not dried, the soil is still wet, and someone is already pushing a cart full of rice.\n\nGreen cardamom, allspice and clove come first, like cold air slowly turning warm. Then rice, wet grass and hay.\n\nAll that stays is a warm wood that asks for no attention.\n\nSudra is not about luxury. It is about continuing, about quiet work.';
for (const text of [SU_ID, SU_EN]) {
  const lines = sudraLines(text);
  assert.ok(lines, 'Sudra\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(sudraLines(LA_ID), null, 'another perfume\'s shape is not read as Sudra\'s');

// Jata Bhumi (26 Dec 2026): the invitation; the offerings and the boat; the scent from the deck.
const JB_ID = 'Bayangin, lo lagi ikut upacara Nadran di Indramayu.\n\nSesajen dilepas ke laut sebagai penghormatan untuk yang menjaga air. Perahu goyang, langitnya terang, dan angin laut lewat di mana-mana.\n\nJata Bhumi adalah aroma dari atas kapal itu: udara laut yang lapang, asap kayu bakar yang tipis, tanah basah, dan sisi animalik yang tetap segar.';
const JB_EN = 'Picture yourself at a Nadran ceremony in Indramayu.\n\nOfferings are released into the sea in honour of whatever keeps the water. The boat rocks, the sky is bright, and the sea wind gets into everything.\n\nJata Bhumi is the scent from the deck of that boat: open sea air, a thin line of firewood smoke, wet earth, and an animalic side that stays fresh.';
for (const text of [JB_ID, JB_EN]) {
  const lines = jataLines(text);
  assert.ok(lines, 'Jata Bhumi\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(jataLines(SU_ID), null, 'another perfume\'s shape is not read as Jata Bhumi\'s');

// Journey pages: the words each beat names exist in that perfume's lines, so no beat is ever empty.
// Pantura (26 Dec 2026): the road and the fish by it; the verge; the dry-down and home; the note on the second blend.
const PA_ID = 'Pantura adalah aroma perjalanan panjang menuju pulang. Dibuka citrus yang tipis dan angin asin dari laut jauh, lalu perlahan membawa debu jalan, aspal panas, dan asin yang datang dari ikan yang dijemur di pinggir jalan.\n\nDi tengahnya floral lembut muncul seperti bunga-bunga di bahu jalan. Sederhana, hidup, dan penuh kenangan.\n\nSemuanya kemudian mengering jadi musk hangat, powder lembut, dan woody amber yang teduh. Sebuah aroma tentang jalan, jarak, dan rasa "akhirnya pulang" yang tinggal lama di kulit.\n\nIni racikan kedua Pantura, lebih terang dari yang pertama. Racikan pertamanya ada di Gallery by Flo.';
const PA_EN = 'Pantura is the smell of a long road home. It opens with thin citrus and salt air off a distant sea, then slowly brings in road dust, hot asphalt, and the salt that comes off fish drying at the roadside.\n\nIn the middle, soft florals appear like the flowers on the verge. Plain, alive, and full of memory.\n\nEverything then dries down into warm musk, soft powder, and a sheltering woody amber. A scent about roads, distance, and the feeling of finally being home, which stays on skin a long time.\n\nThis is the second blend of Pantura, brighter than the first. The first is at Gallery by Flo.';
for (const text of [PA_ID, PA_EN]) {
  const lines = panturaLines(text);
  assert.ok(lines, 'Pantura\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(panturaLines(SU_ID), null, 'another perfume\'s shape is not read as Pantura\'s');
assert.equal(panturaLines(LA_ID), null, 'another perfume\'s shape is not read as Pantura\'s');

// Wongka! (26 Dec 2026): the strange place; the breathing waterfall; that moment; the playful zen; the magic. Its name ends in "!".
const WK_ID = 'Kadang, ketenangan datang dari tempat yang aneh.\n\nDari suara air terjun yang seolah bernafas, dari aroma dedaunan basah yang terasa hidup, dan dari keheningan yang justru bermain-main dengan imajinasi.\n\nWongka! adalah tentang momen itu. Tentang zen yang tak kaku, tentang tenang yang punya jiwa bermain. Sebuah aroma yang menenangkan, lembut, tapi diam-diam punya sihir di baliknya.';
const WK_EN = 'Sometimes calm arrives from somewhere strange.\n\nFrom the sound of a waterfall that seems to be breathing, from the smell of wet leaves that feels alive, and from a silence that plays with your imagination instead of settling it.\n\nWongka! is about that moment. About a zen that is not stiff, about a calm with a sense of play in it. A scent that soothes, gentle, and quietly keeps some magic behind it.';
for (const text of [WK_ID, WK_EN]) {
  const lines = wongkaLines(text);
  assert.ok(lines, 'Wongka!\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
  assert.match(lines.moment, /^Wongka! /, 'the name is not cut off as a sentence of its own');
}
assert.equal(wongkaLines(SU_ID), null, 'another perfume\'s shape is not read as Wongka!\'s');
assert.equal(wongkaLines(PA_ID), null, 'another perfume\'s shape is not read as Wongka!\'s');

// Chypre Oud (26 Dec 2026): the classic; the opening; the flowers; the chypre base; leather, tobacco and dry oud; when to wear it.
const CO_ID = 'Chypre yang klasik, dengan oud di dasarnya.\n\nDibukanya terang dan sedikit pedas: bergamot, jeruk nipis dan jeruk pahit, lalu lada merah muda dan kapulaga. Setelah itu mawar, iris dan melati sambac masuk pelan, bersama olibanum dan suede yang lembut.\n\nDasarnya yang bikin dia chypre: oakmoss, patchouli dan labdanum. Di sana juga ada kulit, tembakau, nada cendana, dan oud yang kering dan gelap. Paling pas buat sore yang hujan dan malam yang sejuk.';
const CO_EN = 'A classic chypre, with oud at its base.\n\nIt opens bright and a little spicy: bergamot, lime and bitter orange, then pink pepper and cardamom. Rose, orris and jasmine sambac follow slowly, with olibanum and a soft suede.\n\nThe base is what makes it a chypre: oakmoss, patchouli and labdanum. Down there too are leather, tobacco, a sandalwood note, and an oud that is dry and dark. Best on a rainy afternoon or a cool night.';
for (const text of [CO_ID, CO_EN]) {
  const lines = chypreLines(text);
  assert.ok(lines, 'Chypre Oud\'s description as it stands on 26 Dec 2026 fills its scene');
  assert.equal(Object.values(lines).join(' '), text.replace(/\s+/g, ' '), 'every word of the description is on the page, in order, and nothing else');
}
assert.equal(chypreLines(WK_ID), null, 'another perfume\'s shape is not read as Chypre Oud\'s');
assert.equal(chypreLines(SU_ID), null, 'another perfume\'s shape is not read as Chypre Oud\'s');

// La rose (26 Dec 2026): the nectar; sweet like honey, the bees' rose; just cut, wet and green; the musk that keeps it.
const LR_ID = 'Seperti mencium kelopak mawar Jawa yang masih mengeluarkan nektarnya. Manis, sedikit asam seperti madu, mawar yang paling disenangi lebah.\n\nBukan mawar parfum yang rapi, tapi mawar yang baru dipetik: basah, dan masih hijau di pangkalnya.\n\nMusk di bawahnya membuat mawar ini bertahan di kulit jauh lebih lama daripada bunganya sendiri.';
const LR_EN = "Like smelling the petals of a Javanese rose that is still giving up its nectar. Sweet, a little tart like honey, the kind of rose bees love most.\n\nNot a tidy perfumer's rose, but one just cut: wet, and still green at the stem.\n\nThe musk underneath keeps this rose on skin far longer than the flower itself would last.";
for (const text of [LR_ID, LR_EN]) {
  const lines = roseLines(text);
  assert.ok(lines, 'La rose\'s description gives its four lines');
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), 'every word of La rose\'s description, in order');
}
assert.equal(roseLines(CO_ID), null, 'another perfume\'s shape is not read as La rose\'s');
assert.equal(roseLines(WK_ID), null, 'another perfume\'s shape is not read as La rose\'s');

// Patchouli so sexy (26 Dec 2026): old and dark, made seductive; Java and Aceh with white chocolate; amber and balsamic;
// vanilla; the last line. The paragraph naming the perfume it reconstructs never reaches the page.
const PS_ID = 'Nilam biasanya dibilang aroma tua, berat, dan gelap. Di sini nilamnya justru dibuat menggoda.\n\nAku suka banget sama Coromandel dari Chanel. Patchouli so sexy adalah rekonstruksi versiku, dan yang ditonjolkan dua nilam Indonesia: nilam Jawa dan nilam Aceh.\n\nDibuka nilam Jawa dan nilam Aceh yang pekat dengan sentuhan coklat putih, lalu amber dan balsamic membuatnya melunak dan menempel. Vanilla di bawah menutupnya jadi hangat.\n\nPatchouli so sexy: nilam yang tidak minta izin dulu.';
const PS_EN = 'Patchouli usually gets called old, heavy, and dark. Here it has been made seductive instead.\n\nI love Coromandel by Chanel. Patchouli so sexy is my own reconstruction of it, and what stands out here is two Indonesian patchoulis: Javanese and Acehnese.\n\nIt opens with dense Javanese and Acehnese patchouli and a touch of white chocolate, then amber and balsamic soften it and make it cling. Vanilla underneath closes it in warmth.\n\nPatchouli so sexy: patchouli that does not ask permission first.';
for (const text of [PS_ID, PS_EN]) {
  const lines = patchouliLines(text);
  assert.ok(lines, 'Patchouli so sexy\'s description gives its six lines');
  const [one, , three, four] = text.split(/\n\s*\n/);
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), [one, three, four].join(' ').replace(/\s+/g, ' '), 'every word of Patchouli so sexy\'s first, third and last paragraphs, in order');
  assert.doesNotMatch(Object.values(lines).join(' '), /Chanel|Coromandel|rekonstruksi|reconstruction/, 'the page never names the perfume it reconstructs');
}
assert.equal(patchouliLines(PS_ID.replace('Patchouli so sexy: nilam', 'Chanel: nilam')), null, 'a line that names Chanel keeps the ordinary page');
assert.equal(patchouliLines(CO_ID), null, 'another perfume\'s shape is not read as Patchouli so sexy\'s');
assert.equal(patchouliLines(LR_ID), null, 'another perfume\'s shape is not read as Patchouli so sexy\'s');

// J'adore la Vetiver (26 Dec 2026): the tribute; lime; down into the earth; amber holding it; clean, near the ground.
const JV_ID = 'Sebuah penghormatan kepada akar wangi.\n\nDibuka lime yang tipis, lalu turun ke tanah: vetiver yang kering, pahit, dan berakar. Amber menahannya supaya tidak terlalu tajam.\n\nAroma yang bersih, tapi tidak pernah jauh dari tanah.';
const JV_EN = 'A tribute to vetiver root.\n\nIt opens with a thin line of lime, then goes down into the earth: vetiver, dry, bitter, rooted. Amber holds it back from turning sharp.\n\nA clean scent that never gets far from the ground.';
for (const text of [JV_ID, JV_EN]) {
  const lines = vetiverLines(text);
  assert.ok(lines, 'J\'adore la Vetiver\'s description gives its five lines');
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), 'every word of J\'adore la Vetiver\'s description, in order');
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID]) assert.equal(vetiverLines(other), null, 'another perfume\'s shape is not read as J\'adore la Vetiver\'s');

// J'adore la Vanille (26 Dec 2026): the tribute; not a cake's vanilla but old; dark with frankincense until it burns slowly; held back.
const JL_ID = 'Sebuah penghormatan untuk vanila.\n\nBukan vanila manis seperti kue, tapi vanila yang tua. Gelap, resinous, ditemani kemenyan dan nada cendana sampai terasa seperti sesuatu yang dibakar pelan di ruangan tertutup.\n\nManisnya ada, tapi selalu ditahan.';
const JL_EN = 'A tribute to vanilla.\n\nNot the sweet vanilla of a cake, but old vanilla. Dark, resinous, kept company by frankincense and a sandalwood note until it smells like something burning slowly in a closed room.\n\nThe sweetness is there, but it is always held back.';
for (const text of [JL_ID, JL_EN]) {
  const lines = vanilleLines(text);
  assert.ok(lines, 'J\'adore la Vanille\'s description gives its six lines');
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), 'every word of J\'adore la Vanille\'s description, in order');
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(vanilleLines(other), null, 'another perfume\'s shape is not read as J\'adore la Vanille\'s');
assert.equal(vetiverLines(JL_ID), null, 'J\'adore la Vanille is not read as J\'adore la Vetiver');

// Vanille Planifolia (26 Dec 2026): the bean; the whisky tincture, never even; spice and rum, cream, musk and vanilla; it lasts.
const PL_ID = 'Vanilla bin yang dibiarkan bicara apa adanya.\n\nSaya membuat parfum ini dari tincture Vanilla Planifolia dengan pelarut wiski, jadi manisnya tidak pernah rata. Ada spicy dan rum di awal, creamy di tengah, lalu musk dan vanilla yang tinggal lama di kulit.\n\nKetahanannya cukup bagus.';
const PL_EN = 'A vanilla bean left to speak for itself.\n\nI made this from a Vanilla Planifolia tincture with whisky as the solvent, so the sweetness is never even. There is spice and rum at the opening, cream in the middle, then musk and vanilla that stay on skin a long while.\n\nIt lasts well.';
for (const text of [PL_ID, PL_EN]) {
  const lines = planifoliaLines(text);
  assert.ok(lines, 'Vanille Planifolia\'s description gives its seven lines');
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), 'every word of Vanille Planifolia\'s description, in order');
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID, JL_ID]) assert.equal(planifoliaLines(other), null, 'another perfume\'s shape is not read as Vanille Planifolia\'s');
assert.equal(vetiverLines(PL_ID), null, 'Vanille Planifolia is not read as J\'adore la Vetiver');
assert.equal(vanilleLines(PL_ID), null, 'Vanille Planifolia is not read as J\'adore la Vanille');

// Ambar Sagara (26 Dec 2026): curious; not the price; nobody works it; left in the sea; nothing can hurry it; gold at the bottom; two forms; built around it; the notes.
const AS_ID = "Sudah lama aku penasaran dengan ambergris.\n\nHarganya mahal dan susah dicari, tapi bukan itu yang bikin aku suka.\n\nAmbergris tidak jadi wangi karena ada yang mengerjakannya.\n\nIa cuma dibiarkan di laut, bertahun-tahun, sampai jadi dirinya sendiri. Tidak ada yang bisa mempercepatnya.\n\nAmbar Sagara, emas di dasar laut. Ambergris ada di dalamnya dalam dua bentuk, attar dan tincture.\n\nSisanya aku bangun di sekitarnya. Saffron dan davana di awal, tembakau dan kulit di tengah, lalu labdanum dan cendana yang paling lama tinggal di kulit.";
const AS_EN = "I have been curious about ambergris for a long time.\n\nIt is expensive and hard to find, but that is not what I like about it.\n\nAmbergris does not turn fragrant because someone worked on it.\n\nIt is just left in the sea, for years, until it becomes what it is. Nothing can hurry that.\n\nAmbar Sagara, gold at the bottom of the sea. Ambergris sits inside it in two forms, attar and tincture.\n\nThe rest I built around them. Saffron and davana at the start, tobacco and leather in the middle, then labdanum and sandalwood that stay longest on the skin.";
for (const text of [AS_ID, AS_EN]) {
  const lines = ambarLines(text);
  assert.ok(lines, "Ambar Sagara's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Ambar Sagara's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(ambarLines(other), null, "another perfume's shape is not read as Ambar Sagara's");

// Aquilaria tuberosa (26 Dec 2026): two things side by side; the tuberose first; cooled, until the oud rises; the meeting; dark; mysterious.
const AQ_ID = "Dua hal yang jarang mau duduk berdampingan: tuberose yang mekar penuh, dan oud yang gelap dan berat.\n\nDi awal tuberose bicara lebih dulu, putih, creamy, sedikit memabukkan. Lalu nada cendana dan orris menurunkan suhunya, sampai oud naik dari bawah dan mengambil alih.\n\nAquilaria tuberosa adalah pertemuan itu: bunga yang tidak mau mengalah, dan kayu yang tidak perlu bicara keras.\n\nGelap, tapi dihangatkan tuberose-nya. Cantik, sekaligus misterius.";
const AQ_EN = "Two things that rarely sit side by side: tuberose in full bloom, and oud, dark and heavy.\n\nAt first the tuberose speaks — white, creamy, slightly intoxicating. Then a sandalwood note and orris bring the temperature down, until the oud rises from underneath and takes over.\n\nAquilaria tuberosa is that meeting: a flower that will not give way, and a wood that never needs to raise its voice.\n\nDark, but warmed by its tuberose. Beautiful, and mysterious at the same time.";
for (const text of [AQ_ID, AQ_EN]) {
  const lines = aquilariaLines(text);
  assert.ok(lines, "Aquilaria tuberosa's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Aquilaria tuberosa's description, in order");
}
for (const other of [LA_ID, PS_ID, PA_ID, CO_ID, JV_ID]) assert.equal(aquilariaLines(other), null, "another perfume's shape is not read as Aquilaria tuberosa's");

// La tulipe (26 Dec 2026): the tribute; a shadow, not a recording; muguet and the cold petal; musk; its silence.
const TU_ID = "Sebuah penghargaan untuk bunga tulip.\n\nTulip hampir tidak punya wangi yang bisa ditangkap, jadi ini bukan rekaman, tapi bayangan. Muguet yang bening di awal, kelopak tulip yang dingin dan sedikit hijau di tengah, lalu musk yang lembut menutup.\n\nAroma tentang bunga yang cantiknya justru karena diam.";
const TU_EN = "A tribute to the tulip.\n\nA tulip has almost no scent to capture, so this is not a recording but a shadow of one: clear muguet at the opening, the cold, faintly green flesh of the petal in the middle, then a soft musk to close.\n\nA scent about a flower whose beauty is exactly its silence.";
for (const text of [TU_ID, TU_EN]) {
  const lines = tulipeLines(text);
  assert.ok(lines, "La tulipe's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of La tulipe's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID, JL_ID]) assert.equal(tulipeLines(other), null, "another perfume's shape is not read as La tulipe's");

// L'iris (26 Dec 2026): from the root; dried for years; a powder box; pallida and violet; white suede; a worn glove; what stays; quiet.
const IR_ID = "Wangi iris tidak datang dari bunganya, tapi dari akarnya. Akar itu dikeringkan dan disimpan bertahun-tahun dulu, baru keluar wanginya.\n\nL'iris dibuka bersih, seperti bedak yang baru dibuka tutupnya. Di tengah ada iris pallida yang dingin dan halus, ditemani violet.\n\nLama-lama jadi suede putih. Lembut dan hangat, seperti bagian dalam sarung tangan yang sering dipakai.\n\nVanila, cendana, dan musk yang paling lama tinggal di kulit.\n\nWangi yang nggak minta diperhatiin.";
const IR_EN = "The scent of iris does not come from the flower but from the root. The root is dried and kept for years before it gives anything up.\n\nL'iris opens clean, like a powder box with the lid just lifted. In the middle is iris pallida, cool and fine, with violet beside it.\n\nSlowly it turns to white suede. Soft and warm, like the inside of a glove that has been worn often.\n\nVanilla, sandalwood and musk stay longest on the skin.\n\nA scent that does not ask to be noticed.";
for (const text of [IR_ID, IR_EN]) {
  const lines = irisLines(text);
  assert.ok(lines, "L'iris's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of L'iris's description, in order");
}
for (const other of [SU_ID, LA_ID, PS_ID, CO_ID, JV_ID]) assert.equal(irisLines(other), null, "another perfume's shape is not read as L'iris's");

// Animal Farm (26 Dec 2026): the farmyard morning; earth, straw, pens; wild and honest; the idea and the name; real; green and wet; leather and musk; the most honest part.
const AF_ID = "Bayangin lo lagi jalan di peternakan pagi-pagi. Tanah basah, jerami, kandang, suara ternak dari kejauhan. Semua campur jadi satu suasana yang liar, kacau, tapi jujur.\n\nDari sanalah aku dapet ide bikin parfum ini. Namanya Animal Farm. Sebuah eksperimen aroma yang gak manis, gak indah, tapi nyata, kayak hidup yang apa adanya.\n\nDibuka hijau dan basah: rumput di tengah kandang, bercampur lumpur, dengan ayam dan ternak lain di sekitarnya. Lalu leather dan musk naik, sampai akhirnya tinggal yang paling jujur: animalic dan tanah.";
const AF_EN = "Picture yourself walking through a farmyard early in the morning. Wet earth, straw, pens, livestock somewhere in the distance. It all runs together into one atmosphere: wild, chaotic, and honest.\n\nThat is where I got the idea for this perfume. Animal Farm. A scent experiment that is not sweet and not beautiful, but real — the way life is.\n\nIt opens green and wet: grass in the middle of the pens, mixed with mud, with chickens and other livestock all around. Then leather and musk rise, until all that remains is the most honest part: animalic notes and earth.";
for (const text of [AF_ID, AF_EN]) {
  const lines = farmLines(text);
  assert.ok(lines, "Animal Farm's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Animal Farm's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(farmLines(other), null, "another perfume's shape is not read as Animal Farm's");

// Jason Voorhees (26 Dec 2026): the lake after dark; gunpowder, clove, fir; the metallic edge; rust and charred wood; soil and ash; not for everyone; never meant to be.
const JA_ID = "Terinspirasi dari danau dan hutan yang mengelilinginya, dan dari apa yang terjadi di sana setelah gelap.\n\nDibuka mesiu, cengkeh, dan cemara yang tajam, dengan bau darah yang metalik sampai kamu berhenti sebentar. Lalu daging, karat, dan kulit, di atas kayu yang hangus.\n\nDi dasarnya tanah basah, lumut, dan akar wangi, dengan abu dan benzoin yang menahannya tetap dekat di kulit.\n\nBukan parfum untuk semua orang. Memang nggak dibuat begitu.";
const JA_EN = "Inspired by a lake and the forest around it, and by what happens there after dark.\n\nIt opens sharp with gunpowder, clove and fir, and a metallic edge of blood that makes you stop for a second. Then meat, rust and leather, over charred wood.\n\nUnderneath, damp soil, moss and vetiver, with ash and benzoin keeping it close to the skin.\n\nNot a perfume for everyone. It was never meant to be.";
for (const text of [JA_ID, JA_EN]) {
  const lines = jasonLines(text);
  assert.ok(lines, "Jason Voorhees's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Jason Voorhees's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(jasonLines(other), null, "another perfume's shape is not read as Jason Voorhees's");

// Bloody Luwak (26 Dec 2026): the name; dark roasted coffee; dry, bitter, earthy; white florals; nothing clean; humid jasmine; the animal side.
const BL_ID = "Bloody Luwak mengambil namanya dari kopi luwak, kopi Indonesia dari biji yang sudah melewati pencernaan luwak.\n\nWanginya dibuka dengan kopi sangrai gelap: kering, pahit, dan bernuansa tanah. Bunga-bunga putih muncul dari balik kopinya, tapi sama sekali tidak terasa bersih. Melatinya lembap dan indolik. Begitu bertemu kopi, dari situlah sisi hewannya keluar.";
const BL_EN = "Bloody Luwak takes its name from kopi luwak, the Indonesian coffee produced from beans that have passed through the Asian palm civet.\n\nThe fragrance begins with dark roasted coffee: dry, bitter and earthy. White florals appear through the coffee, but there is nothing particularly clean about them. The jasmine is humid and indolic. Where it meets the coffee, the animal side comes out.";
for (const text of [BL_ID, BL_EN]) {
  const lines = luwakLines(text);
  assert.ok(lines, "Bloody Luwak's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Bloody Luwak's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(luwakLines(other), null, "another perfume's shape is not read as Bloody Luwak's");

// Everyone Like Dark Fragrance (26 Dec 2026): everyone says; plum, rum, wood; comfortable dark; going past it; the opening and the end; warm; to hold; low.
const EL_ID = "Semua orang bilang suka parfum yang gelap.\n\nBiasanya maksudnya plum gelap, rum gelap, kayu gelap. Gelap yang masih nyaman.\n\nAku pengin tahu rasanya kalau terus jalan melewati itu.\n\nJadi ada cadaverine di pembukaan, lalu civet dan skatole di akhir. Mawar, jerami, dan beeswax duduk di tengah supaya tetap hangat, suede dan wol memberinya sesuatu untuk digenggam, lalu oakmoss, birch tar, dan gaharu menjaga semuanya tetap rendah.";
const EL_EN = "Everyone says they like dark fragrance.\n\nMost of the time that means dark plum, dark rum, dark wood. Dark that is still comfortable.\n\nI wanted to know what it is like when it keeps going past that.\n\nSo there is cadaverine in the opening, and civet and skatole at the end. Rose, hay and beeswax sit in the middle to keep it warm, suede and wool give it something to hold, and oakmoss, birch tar and agarwood keep the whole thing low.";
for (const text of [EL_ID, EL_EN]) {
  const lines = eldfLines(text);
  assert.ok(lines, "Everyone Like Dark Fragrance's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Everyone Like Dark Fragrance's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(eldfLines(other), null, "another perfume's shape is not read as Everyone Like Dark Fragrance's");

// Samhain (26 Dec 2026): the door; the field; the circle; food; apples, rum, pumpkin; one too many; the sugar burns; your hand.
const SH_ID = "Satu malam dalam setahun, kata orang dulu, pintu antara yang hidup dan yang mati tidak tertutup rapat.\n\nMalam itu orang berkumpul di lapangan. Mereka berdiri melingkar, api di tengah, tidak ada yang bicara.\n\nDi dalam lingkaran ada makanan untuk yang datang. Apel yang terlalu matang, rum yang tumpah, labu yang masih hangat. Manis, sampai kamu hitung lagi orangnya dan jumlahnya lebih satu.\n\nLalu gulanya gosong, apinya mengecil, dan yang tersisa cuma vanila hitam dan kayu peti.\n\nKalau ada yang menggandeng tanganmu, jangan menoleh dulu.";
const SH_EN = "One night a year, people used to say, the door between the living and the dead does not quite close.\n\nThat night they gathered in a field. They stood in a circle, a fire in the middle, and nobody spoke.\n\nInside the circle was food for whatever came. Apples left too long, spilled rum, pumpkin still warm. Sweet, until you count the people again and there is one too many.\n\nThen the sugar burns, the fire sinks, and all that is left is black vanilla and coffin wood.\n\nIf someone takes your hand, do not look just yet.";
for (const text of [SH_ID, SH_EN]) {
  const lines = samhainLines(text);
  assert.ok(lines, "Samhain's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of Samhain's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(samhainLines(other), null, "another perfume's shape is not read as Samhain's");

// .Wayback (29 Dec 2026): the memory; the wrong road home (with its dot); cherry; almond; the darkening; oud and something wild; lost, on cream.
const WB_ID = "Ada kenangan yang tidak ingin kita buka lagi, tapi tetap kita simpan.\n\n.Wayback adalah jalan pulang yang salah arah. Cherry yang matang terlalu jauh, almond yang pahit, lalu gelap pelan-pelan sampai tinggal oud dan sesuatu yang liar di baliknya.\n\nAroma untuk seseorang yang tersesat, dan tidak buru-buru ditemukan.";
const WB_EN = "There are memories we never want to open again, and keep anyway.\n\n.Wayback is the wrong road home. Cherry gone too far past ripe, bitter almond, then a slow darkening until only oud is left and something wild behind it.\n\nFor someone who is lost, and in no hurry to be found.";
for (const text of [WB_ID, WB_EN]) {
  const lines = waybackLines(text);
  assert.ok(lines, ".Wayback's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of .Wayback's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(waybackLines(other), null, "another perfume's shape is not read as .Wayback's");

// HUG N°1 (29 Dec 2026): the moment of birth; HUG and the first embrace; the clean room, warm skin; soap and the first milk; it opens metallic; something living, on cream.
const HG_ID = "Terinspirasi dari momen kelahiran, saat waktu terasa berhenti, dan segalanya berubah.\n\nHUG adalah parfum yang menangkap keajaiban pelukan pertama: ruang bersalin yang bersih, kulit yang hangat, sabun lembut, dan susu pertama yang menyambut hidup.\n\nDibuka metallic, lalu pelan-pelan jadi manis, hangat, dan milky. Bersih tapi tetap ada yang hidup di dalamnya, dan itu bagian yang paling sulit dijelaskan.";
const HG_EN = "Inspired by the moment of birth, when time seems to stop and everything changes.\n\nHUG is a perfume that holds the wonder of a first embrace: the clean air of a delivery room, warm skin, mild soap, and the first milk that meets a life.\n\nIt opens metallic, then slowly turns sweet, warm and milky. Clean, and yet something living stays inside it. That part is the hardest to explain.";
for (const text of [HG_ID, HG_EN]) {
  const lines = hugLines(text);
  assert.ok(lines, "HUG N\u00b01's description gives its lines");
  assert.equal(Object.values(lines).join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '), "every word of HUG N\u00b01's description, in order");
}
for (const other of [CO_ID, LR_ID, WK_ID, PS_ID, JV_ID]) assert.equal(hugLines(other), null, "another perfume's shape is not read as HUG N\u00b01's");

const JOURNEYS = [['ayang-ayang', ayangLines(AY_ID)], ['lintang-asmoro', lintangLines(LA_ID)], ['sudra', sudraLines(SU_ID)], ['jata-bhumi', jataLines(JB_ID)], ['pantura', panturaLines(PA_ID)], ['wongka', wongkaLines(WK_ID)], ['chypre-oud', chypreLines(CO_ID)], ['la-rose', roseLines(LR_ID)], ['patchouli-so-sexy', patchouliLines(PS_ID)], ['j-adore-la-vetiver', vetiverLines(JV_ID)], ['j-adore-la-vanille', vanilleLines(JL_ID)], ['vanille-planifolia', planifoliaLines(PL_ID)], ['ambar-segara', ambarLines(AS_ID)], ['aquilaria-tuberosa', aquilariaLines(AQ_ID)], ['la-tulipe', tulipeLines(TU_ID)], ['l-iris', irisLines(IR_ID)], ['animal-farm', farmLines(AF_ID)], ['jason-voorhees', jasonLines(JA_ID)], ['bloody-luwak', luwakLines(BL_ID)], ['everyone-like-dark-fragrance', eldfLines(EL_ID)], ['samhain', samhainLines(SH_ID)], ['wayback', waybackLines(WB_ID)], ['hug-n-1', hugLines(HG_ID)]];
const settings = Object.fromEntries(await Promise.all(JOURNEYS.map(async ([slug]) => [slug, (await import(`./${slug}/scene.js`)).default])));
for (const [slug, lines] of JOURNEYS) {
  const { beats, slug: own, frames, key } = settings[slug];
  assert.equal(own, slug);
  for (const beat of beats) for (const part of [beat.small, beat.say].filter(Boolean)) assert.ok(lines[part], `${slug}: the beat "${part}" has words`);
  assert.equal(key[key.length - 1][1], frames - 1, `${slug}: the journey ends on its last picture`);
  for (let i = 1; i < key.length; i += 1) assert.ok(key[i][0] > key[i - 1][0] && key[i][1] >= key[i - 1][1], `${slug}: the pictures never run backwards down the page`);
}

const SCENES = [['maskumambang', 'MaskumambangScene.jsx'], ['ayang-ayang', 'AyangScene.jsx'], ['lintang-asmoro', 'LintangScene.jsx'], ['sudra', 'SudraScene.jsx'], ['jata-bhumi', 'JataScene.jsx'], ['pantura', 'PanturaScene.jsx'], ['wongka', 'WongkaScene.jsx'], ['chypre-oud', 'ChypreScene.jsx'], ['la-rose', 'RoseScene.jsx'], ['patchouli-so-sexy', 'PatchouliScene.jsx'], ['j-adore-la-vetiver', 'VetiverScene.jsx'], ['j-adore-la-vanille', 'VanilleScene.jsx'], ['vanille-planifolia', 'PlanifoliaScene.jsx'], ['ambar-segara', 'AmbarScene.jsx'], ['aquilaria-tuberosa', 'AquilariaScene.jsx'], ['la-tulipe', 'TulipeScene.jsx'], ['l-iris', 'IrisScene.jsx'], ['animal-farm', 'FarmScene.jsx'], ['jason-voorhees', 'JasonScene.jsx'], ['bloody-luwak', 'LuwakScene.jsx'], ['everyone-like-dark-fragrance', 'EldfScene.jsx'], ['samhain', 'SamhainScene.jsx'], ['wayback', 'WaybackScene.jsx'], ['hug-n-1', 'HugScene.jsx']];
const scene = [read('src/scenes/maskumambang/MaskumambangScene.jsx'), read('src/scenes/maskumambang/engine.js'), read('src/scenes/journey/JourneyScene.jsx'), read('src/scenes/journey/engine.js'),
  ...JOURNEYS.map(([slug]) => read(`src/scenes/${slug}/scene.js`))].join('\n');
assert.doesNotMatch(scene, /Belum punya|Olibanum memberi|No name yet|angan-angan|Sedih, tapi|can never reach|kumantil|bintang cinta|star of love|gerobak penuh padi|quiet work|menjaga air|keeps the water|akhirnya pulang|Gallery by Flo|seolah bernafas|zen yang tak kaku|keeps some magic|bikin dia chypre|dry and dark|disenangi lebah|bees love most|minta izin|ask permission|jauh dari tanah|far from the ground|selalu ditahan|always held back|Ketahanannya|It lasts well|Tidak ada yang bisa mempercepatnya|Nothing can hurry that|tidak perlu bicara keras|raise its voice|justru karena diam|exactly its silence|minta diperhatiin|ask to be noticed|liar, kacau, tapi jujur|wild, chaotic, and honest|Memang nggak dibuat begitu|never meant to be|sisi hewannya keluar|the animal side comes out|terus jalan melewati itu|keeps going past that|jangan menoleh dulu|do not look just yet|tidak buru-buru ditemukan|in no hurry to be found|paling sulit dijelaskan|hardest to explain/, 'the story is read from the product, not written in the code');

for (const [slug] of SCENES) {
const media = path.join(WEB, `public/brand/scenes/${slug}`);
const FRAMES = Number(read(`src/scenes/${slug}/${slug === 'maskumambang' ? 'engine' : 'scene'}.js`).match(/const FRAMES = (\d+);/)[1]);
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
for (const file of ['maskumambang/udan-mas.mp3', ...JOURNEYS.map(([slug]) => settings[slug].music.replace('/brand/scenes/', ''))]) assert.ok(fs.statSync(path.join(WEB, 'public/brand/scenes', file)).size < 800 * 1024, `${file}: the music stays under 800 KB`);
assert.match(read('vercel.json'), /media-src 'self' blob:/, 'the films play from memory, which the security header must allow');

const music = read('src/scenes/sceneMusic.js');
assert.match(music, /listen\(\);[\s\S]*start\(\)/, 'the music starts by itself, or on the first tap where the browser asks for one');
assert.match(music, /remember\('off'\)/, 'turned off stays off');
for (const file of ['maskumambang/MaskumambangScene.jsx', 'journey/JourneyScene.jsx']) assert.match(read(`src/scenes/${file}`), /data-music-toggle/, `${file}: music that starts by itself always has its off button`);

const page = read('src/pages/PublicProductDetailPage.jsx');
for (const [dir] of SCENES) assert.match(page, new RegExp(`lazy\\(\\(\\) => import\\('@/scenes/${dir}/`), `the ${dir} scene is loaded on its own page only`);
assert.match(page, /<Opening[\s\S]*?onClick=\{\(\) => handleAddToCart\(\)\} disabled=\{soldOut\}>\{buyLabel\}[\s\S]*?<\/Opening>/, 'the opening sells the bottle with the page\'s own button');
console.log('designedPages.selfcheck ok');
