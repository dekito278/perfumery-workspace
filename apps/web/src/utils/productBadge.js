/**
 * The label above a product's name, and the badge beside it.
 *
 * `category` did both jobs. The card printed it and the filter pills were built from it, so it had to
 * answer "what does this smell like" — and for ten of nineteen perfumes it answered "Limited", which is
 * how RARE something is. Measured on the live shop: filtering FLORAL returned four perfumes, and
 * Maskumambang — "White floral, olibanum, musk" by its own notes — was not one of them.
 *
 * `limited` is now its own column. The badge reads that; the category is free to say the family. While a
 * product still carries the old category, both show the same word, which is exactly today's screen — the
 * separation is invisible until Dekito re-files a perfume, and then the badge survives the change.
 */
const LIMITED = 'limited';

/**
 * Badges that are NOT scent families.
 *
 * The line's name on screen is "Prive", as printed on the bottle (Dekito, 25 Dec 2026); it was "Reserve"
 * until then, and the column and the code still say `reserve`.
 *
 * LIMITED says how rare something is. RESERVE (added 2026-10-24) is the name of a line — Dekito's own
 * words: "jalan kecil yang aku buka buat bahan-bahan alami yang langka" — heavy on natural, never "100%
 * natural" (28 Dec 2026: there is a synthetic touch; say so plainly, never lead with it). Neither answers "what does
 * this smell like", so neither belongs in `category`, and both need the same three things: a badge on
 * the card, a pill that finds everything wearing it, and a column of its own.
 *
 * One list rather than two copies of the same sixty lines, so a third badge is a row here and nothing
 * else. `category` is the legacy seat: LIMITED still has to answer to it because ten perfumes were
 * filed there before the split, while RESERVE never was and is column-only.
 */
const BADGES = [
  { key: 'limited', label: 'Limited', legacyCategory: true },
  { key: 'reserve', label: 'Prive', legacyCategory: false },
];

/** The badge a pill name refers to, or undefined when the pill is an ordinary scent family. */
const badgeNamed = (category) => {
  const wanted = String(category || '').trim().toLowerCase();
  return BADGES.find((badge) => badge.key === wanted || badge.label.toLowerCase() === wanted);
};

/** Does this perfume wear that badge? Its own column, plus the legacy category seat where there is one. */
const wearsBadge = (product, badge) => (
  Boolean(product?.[badge.key])
  || (badge.legacyCategory && String(product?.category || '').trim().toLowerCase() === badge.key)
);

/** Every badge this perfume wears, in the order above. */
export const productBadges = (product = {}) => BADGES.filter((badge) => wearsBadge(product, badge));

export const isLimitedCategory = (category) => String(category || '').trim().toLowerCase() === LIMITED;

/** True when this perfume should wear the LIMITED badge, however its category is currently filed. */
export const isLimitedProduct = (product = {}) => wearsBadge(product, BADGES[0]);

/** True when this perfume belongs to the Reserve line. Column only — no legacy category to inherit. */
export const isReserveProduct = (product = {}) => Boolean(product?.reserve);

/**
 * What the card prints as the family line. A category that is really a badge is not a family, so it is
 * not repeated there — the badge already says it, and printing it twice is how the two stayed fused.
 */
export const familyLabel = (product = {}) => {
  const category = String(product?.category || '').trim();
  // Empty, not a fallback word. A perfume still filed as 'Limited' has no family to print yet, and the
  // badge beside it already says the only true thing — so the card reads exactly as it does today, one
  // word. Printing 'Atelier' there would be inventing a family to fill a gap.
  if (!category || badgeNamed(category)) return '';
  return category;
};

/**
 * The main families, the ones that get a pill of their own. Dekito also files perfumes under a finer
 * name ("Woody Floral", "Dark Woody", "Woody Green" — his doc, 25 Dec 2026): the card prints his words,
 * and the perfume answers to each main family inside them. Without this every fine name became a pill
 * holding one bottle, and Aquilaria left FLORAL.
 */
const MAIN_FAMILIES = ['Floral', 'Woody', 'Gourmand', 'Fresh', 'Marine', 'Musk'];

/** The pills a category answers to: the main families named in it, or the category itself. */
export const familiesOf = (category) => {
  const name = String(category || '').trim();
  const words = name.toLowerCase().split(/\s+/);
  const found = MAIN_FAMILIES.filter((family) => words.includes(family.toLowerCase()));
  if (found.length) return found.sort((a, b) => words.indexOf(a.toLowerCase()) - words.indexOf(b.toLowerCase()));
  return name ? [name] : [];
};

/**
 * Does this perfume belong under that filter pill?
 *
 * The mirror of the bug at the top of this file, which nobody did. Splitting `limited` out of `category`
 * was what let FLORAL finally find Maskumambang — and it left LIMITED unable to. The pills are built
 * from categories, so tapping LIMITED matched the word in `category` and missed every perfume that has
 * since been re-filed into its real family: measured on the live shop, ten wear the badge and the pill
 * found seven. The three it dropped are Aquilaria tuberosa, Maskumambang and Sudra — the three most
 * expensive bottles in the shop, missing from exactly the filter someone hunting rare pieces would tap.
 *
 * A pill named after a badge has to find everything wearing that badge. Every other pill is a family and
 * still matches on the category, so a re-filed perfume answers to BOTH its family and LIMITED.
 */
export const matchesCatalogCategory = (product = {}, category = '') => {
  if (!category || category === 'All') return true;
  const badge = badgeNamed(category);
  if (badge) return wearsBadge(product, badge);
  return familiesOf(product?.publicCategory || product?.category).includes(category);
};

/**
 * The pills above the catalogue grid.
 *
 * Every pill but one is a family and comes straight from the products' own category, in the order the
 * catalogue hands them over — which is what this has always done, and what it still does.
 *
 * LIMITED cannot come from there, and that is the unfinished half of splitting `limited` out of
 * `category`. Re-filing a limited perfume into its real family is precisely what the split was for; the
 * pill list is built from categories, so each re-filing moves one perfume out of the only thing keeping
 * that pill on screen. Measured on the live shop: ten perfumes wear the badge and seven are still filed
 * under it. Re-file those seven — the stated plan — and the pill vanishes, taking with it the matcher
 * written so it would find all ten, which would then be unreachable.
 *
 * So the badge's pill is kept alive by the badge: present while anything wears it, absent when nothing
 * does. Appended rather than inserted, and only when the category list does not already carry it, so
 * today's screen is unchanged down to the order of the pills.
 */
export const catalogCategoryPills = (products = []) => {
  const list = Array.isArray(products) ? products : [];
  const pills = ['All'];
  for (const product of list) {
    for (const family of familiesOf(product?.publicCategory || product?.category)) {
      if (!pills.includes(family)) pills.push(family);
    }
  }
  // Each badge's pill is kept alive by the badge: present while anything wears it, absent when nothing
  // does — which is also why RESERVE costs nothing until Dekito flags the first bottle.
  for (const badge of BADGES) {
    const already = pills.some((pill) => String(pill).trim().toLowerCase() === badge.label.toLowerCase());
    if (!already && list.some((product) => wearsBadge(product, badge))) pills.push(badge.label);
  }
  // The families in one fixed order, then everything else (Limited, Discovery Set, badges) at the end. Built in
  // catalogue order, the row read SEMUA, WOODY, LIMITED, DISCOVERY SET, FLORAL… (30 Dec 2026).
  const rank = (pill) => {
    const index = MAIN_FAMILIES.findIndex((family) => family.toLowerCase() === String(pill).toLowerCase());
    return index < 0 ? MAIN_FAMILIES.length : index;
  };
  return ['All', ...pills.slice(1).sort((a, b) => rank(a) - rank(b))];
};

/** The whole label line: the family, the badge, or both once a limited perfume has been re-filed. */
export const cardLabels = (product = {}) => [
  familyLabel(product),
  ...productBadges(product).map((badge) => badge.label),
].filter(Boolean);

export default isLimitedProduct;
