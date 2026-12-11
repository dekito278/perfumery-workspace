// One line under each perfume's name: what it smells like, in a few words (catalogue card + product page).
//
// Taken from Dekito's own descriptions and notes, and approved by him line by line ("Pasang semua",
// 11 Dec 2026). Product content is his: never add or reword a line here without his say-so. A perfume
// with no line (Samhain, Bloody Luwak, Ambar Segara — no description yet) shows its notes, as before.
//
// Import-free so the guard can read it.
export const PERFUME_TAGLINES = {
  wayback: ['Cherry, almond pahit, oud gelap.', 'Cherry, bitter almond, dark oud.'],
  'animal-farm': ['Hijau basah, kulit, tanah.', 'Wet green, leather, earth.'],
  'aquilaria-tuberosa': ['Tuberose putih bertemu oud gelap.', 'White tuberose meets dark oud.'],
  'ayang-ayang': ['Bunga putih, dihangatkan amber.', 'White flowers, warmed by amber.'],
  'chypre-oud': ['Chypre klasik, oud di dasarnya.', 'A classic chypre, oud beneath.'],
  'hug-n-1': ['Kulit hangat, sabun, susu.', 'Warm skin, soap, milk.'],
  'j-adore-la-vanille': ['Vanila tua, gelap, resinous.', 'Old vanilla, dark and resinous.'],
  'j-adore-la-vetiver': ['Akar wangi kering, lime tipis.', 'Dry vetiver, a thin lime.'],
  'jason-voorhees': ['Lumut basah, kulit, asap tipis.', 'Wet moss, leather, thin smoke.'],
  'jata-bhumi': ['Laut asin dan asap dupa.', 'Salt sea and incense smoke.'],
  'l-iris': ['Powdery, lalu leathery.', 'Powdery, then leathery.'],
  'la-rose': ['Mawar baru dipetik, masih basah.', 'A fresh-picked rose, still wet.'],
  'la-tulipe': ['Muguet bening, tulip yang diam.', 'Clear muguet, a quiet tulip.'],
  'lintang-asmoro': ['Bersih, berkilau, musk hangat.', 'Clean, shimmering, warm musk.'],
  maskumambang: ['Melati sambac, cempaka, olibanum.', 'Sambac jasmine, cempaka, frankincense.'],
  pantura: ['Citrus, angin asin, aspal panas.', 'Citrus, salt wind, hot asphalt.'],
  'patchouli-so-sexy': ['Nilam pekat, coklat putih.', 'Dense patchouli, white chocolate.'],
  sudra: ['Rempah kering, beras, kayu hangat.', 'Dry spice, rice, warm wood.'],
  'vanille-planifolia': ['Vanila wiski, rum, creamy.', 'Whisky vanilla, rum, cream.'],
  wongka: ['Daun basah, air terjun, tenang.', 'Wet leaves, a waterfall, calm.'],
};

/** The line for this shop's language, or '' when the perfume has none. */
export const taglineFor = (product, region) => {
  const pair = PERFUME_TAGLINES[String(product?.slug || '')];
  return pair ? pair[region === 'en' ? 1 : 0] : '';
};
