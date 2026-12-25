// One line under each perfume's name: what it smells like, in a few words (catalogue card + product page).
//
// Taken from Dekito's own descriptions and notes, and approved by him line by line ("Pasang semua",
// 11 Dec 2026). Bloody Luwak, Everyone Like Dark Fragrance and Samhain are the lines he typed in his product
// doc on 25 Dec 2026. Product content is his: never add or reword a line here without his say-so. A perfume
// with no line (Ambar Segara) shows its notes.
//
// Import-free so the guard can read it.
export const PERFUME_TAGLINES = {
  wayback: ['Cherry, almond pahit, oud gelap.', 'Cherry, bitter almond, dark oud.'],
  'animal-farm': ['Hijau basah, kulit, tanah.', 'Wet green, leather, earth.'],
  'aquilaria-tuberosa': ['Tuberose putih bertemu oud gelap.', 'White tuberose meets dark oud.'],
  'ayang-ayang': ['Bunga putih, dihangatkan amber.', 'White flowers, warmed by amber.'],
  'bloody-luwak': ['Kopi dan animalik.', 'Coffee, animalic.'],
  'chypre-oud': ['Chypre klasik, oud di dasarnya.', 'A classic chypre, oud beneath.'],
  'everyone-like-dark-fragrance': ['Wangi yang sangat gelap.', 'A very dark fragrance.'],
  'hug-n-1': ['Kulit hangat, sabun, susu.', 'Warm skin, soap, milk.'],
  'j-adore-la-vanille': ['Vanila tua, gelap, resinous.', 'Old vanilla, dark and resinous.'],
  'j-adore-la-vetiver': ['Akar wangi kering, lime tipis.', 'Dry vetiver, a thin lime.'],
  'jason-voorhees': ['Lumut basah, kulit, asap tipis.', 'Wet moss, leather, thin smoke.'],
  'jata-bhumi': ['Udara laut, asap, tanah basah.', 'Sea air, smoke, wet earth.'],
  'l-iris': ['Powdery, lalu leathery.', 'Powdery, then leathery.'],
  'la-rose': ['Mawar baru dipetik, masih basah.', 'A fresh-picked rose, still wet.'],
  'la-tulipe': ['Muguet bening, tulip yang diam.', 'Clear muguet, a quiet tulip.'],
  'lintang-asmoro': ['Bersih, berkilau, musk hangat.', 'Clean, shimmering, warm musk.'],
  maskumambang: ['Melati sambac, cempaka, olibanum.', 'Sambac jasmine, cempaka, frankincense.'],
  pantura: ['Citrus, angin asin, aspal panas.', 'Citrus, salt wind, hot asphalt.'],
  'patchouli-so-sexy': ['Nilam pekat, coklat putih.', 'Dense patchouli, white chocolate.'],
  samhain: ['Gourmand yang gelap.', 'Dark gourmand.'],
  sudra: ['Rempah kering, beras, kayu hangat.', 'Dry spice, rice, warm wood.'],
  'vanille-planifolia': ['Vanila wiski, rum, creamy.', 'Whisky vanilla, rum, cream.'],
  wongka: ['Daun basah, air terjun, tenang.', 'Wet leaves, a waterfall, calm.'],
};

/** The line for this shop's language, or '' when the perfume has none. */
export const taglineFor = (product, region) => {
  const pair = PERFUME_TAGLINES[String(product?.slug || '')];
  return pair ? pair[region === 'en' ? 1 : 0] : '';
};

// The character of the scent in his own words, typed per perfume in the same doc (25 Dec 2026, "Ya boleh"
// to showing them as the scent's character). Shown among the details on the product page. Left out where it
// would only repeat the category (J'adore la Vanille) or the tagline (Samhain).
export const PERFUME_CHARACTERS = {
  'j-adore-la-vetiver': ['Woody vetiver Garut', 'Woody Garut vetiver'],
  'jata-bhumi': ['Earthy marine', 'Earthy marine'],
  'l-iris': ['Soft iris', 'Soft iris'],
  'la-rose': ['Rose honey', 'Rose honey'],
  'la-tulipe': ['Airy floral', 'Airy floral'],
  'lintang-asmoro': ['Clean musk', 'Clean musk'],
  pantura: ['Marine oceanic', 'Marine oceanic'],
  'patchouli-so-sexy': ['50% nilam Jawa, 50% nilam Aceh', '50% Java patchouli, 50% Aceh patchouli'],
  sudra: ['Woody green rice', 'Woody green rice'],
  'vanille-planifolia': ['Spicy vanilla', 'Spicy vanilla'],
  wongka: ['Fresh green', 'Fresh green'],
};

/** The scent's character for this shop's language, or ''. */
export const characterFor = (product, region) => {
  const pair = PERFUME_CHARACTERS[String(product?.slug || '')];
  return pair ? pair[region === 'en' ? 1 : 0] : '';
};
