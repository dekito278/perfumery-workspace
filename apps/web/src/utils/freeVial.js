// One free 2 ml vial PER BOTTLE, at most three per order, each a different aroma (Dekito, 18 Nov 2026).
//
// That replaces the rule below of one per order. He asked for it plainly: a buyer who puts two bottles in
// the cart picks two vials — offered at add-to-cart, and in the cart for anyone who skipped. The cap of
// three and "every vial a different scent" are his answers to the two questions it raised: a buyer of ten
// bottles would otherwise empty the vial stock, and three vials of one scent teach the buyer nothing new.
//
// The September reasoning is kept because most of it still holds (one pool, stock per aroma, the vial as
// a product); only the count changed.
//
// Dekito's decisions, 2026-09-29: ONE vial per order rather than per bottle; stock counted per aroma so a
// scent the shop has run out of stops being offered; and ONE pool — every aroma, no tiers. The tiered version
// was considered and dropped against the shop's own catalogue: the cheapest bottle is Rp 359.000, so a "below
// Rp 300.000" tier can never fire and an "above Rp 500.000" tier fires on every single-bottle order. The
// two tiers collapsed into one. A vial is also the cheapest way to sell the SECOND bottle, and the buyer
// who most needs convincing is the first-time single-bottle one — the last person to ration it to.
//
// WHERE THE STOCK LIVES, and why it is a product rather than a table of its own:
//
// The buyer's browser has to know which aromas are still in stock, and the only thing an anonymous
// browser can read is storefront_products_public. So the vial has to be a product. It is one product
// carrying one VARIANT PER AROMA, which buys per-aroma stock, the existing deduct/restore RPCs (both key
// on variantId inside the variants jsonb) and the product form Dekito already knows — with no migration, no
// new RLS policy, and no new SQL to deploy. A dedicated table would be tidier and is still possible
// later; it would also join a migration queue that is already waiting and add RLS that has taken this
// project down before while every check stayed green.
//
// The cost of that choice is that a row which is NOT for sale sits in a table whose every other row is.
// It breaks two catalogue assumptions — a product has a price above zero, and a variant is a size you can
// buy — so it has to be kept out of exactly three places. They are named here, and freeVial.selfcheck.mjs
// checks all three rather than trusting this comment:
//
//   1. the storefront listings, through isProductVisibleInStorefront (one helper, 11 pages)
//   2. the automatic member/export pricing, which would otherwise price a gift
//   3. the build's product fetch, which would otherwise prerender /catalog/<vial> and sitemap it
//
// Free of framework imports on purpose: the browser, the guards and the build step all read these rules,
// and the build runs in plain node with no bundler.

import { itemWeightGram } from './itemWeight.js';
import { isDiscoverySet } from './discoverySet.js';

/** The tag that marks the vial product. Written on the product in Studio, like every other tag. */
export const FREE_VIAL_TAG = 'Vial hadiah';

/** The most vials one order can carry, whatever it buys (Dekito, 18 Nov 2026). */
export const FREE_VIALS_MAX_PER_ORDER = 3;

/** Each vial is its own line of one: two vials are two aromas, never one aroma twice. */
export const FREE_VIAL_LINE_QUANTITY = 1;

/** How many vials `bottles` bought bottles earn: one each, up to the cap. */
export const freeVialAllowance = (bottles = 0) => (
  Math.max(0, Math.min(FREE_VIALS_MAX_PER_ORDER, Math.floor(Number(bottles) || 0)))
);

/**
 * What a gift line says where every other line says a price.
 *
 * "Rp 0" reads as an error — a line the shop failed to price — and on a packing slip it reads as
 * something to charge for. One word, and it is Indonesian because the shop with a cart is the Indonesian
 * one: the English shop has no checkout, so no English order can carry a gift.
 */
export const FREE_VIAL_PRICE_LABEL = 'Gratis';

/** The size on the label. */
export const FREE_VIAL_SIZE = '2 ml';

/**
 * What one vial adds to a parcel, in grams. Dekito's figure, 2026-09-29.
 *
 * It matters more than it looks. The weight table knows 10/30/50/100 ml and falls back to 300 g for
 * anything else — which is HEAVIER than the 30 ml bottle most orders are. Left unmeasured, every order
 * carrying a gift would be quoted freight for 300 g that is not in the box, and on an export parcel,
 * where DHL bills in half-kilo brackets, a phantom 300 g can cross into the next bracket.
 */
export const FREE_VIAL_WEIGHT_GRAM = itemWeightGram(FREE_VIAL_SIZE);

// Tags arrive as an array from the database and as a comma-separated string from older rows and from the
// product form, so both are read rather than one being assumed.
const tagList = (tags) => {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag ?? '').trim()).filter(Boolean);
  return String(tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean);
};

/** Whether this product row is the vial stock rather than something for sale. */
export const isFreeVialProduct = (product = {}) => (
  tagList(product?.tags).some((tag) => tag.toLowerCase() === FREE_VIAL_TAG.toLowerCase())
);


/**
 * Whether an ORDER/CART line is the gift rather than something bought.
 *
 * Identified by the product's tag, never by its price being zero — a bought line can be zero (a fully
 * discounted order) and a vial line could one day carry a stated worth. The order endpoint therefore has
 * to read `tags` when it resolves a line, which is one word added to a select and keeps the tag as the
 * single source of truth for what a vial is.
 */
export const isFreeVialLine = (line = {}) => isFreeVialProduct({
  tags: line?.tags ?? line?.product?.tags ?? line?.productTags,
});

/**
 * The lines to weigh, with the gift weighed as a vial.
 *
 * The weight of every other line comes from its SIZE label, and for the vial that would mean trusting
 * whatever Dekito typed into the variant — a label naming the aroma ("HUG N°1") parses to no millilitres
 * at all and falls to the 300 g default. Nothing in this repository can see those labels, so the weight is
 * not left to them: a line the tag says is a vial weighs a vial, whatever it is called.
 *
 * Used by BOTH sides — the browser that quotes the freight and the endpoint that charges it. They must
 * agree, or a buyer is shown one courier fee and charged another.
 */
export const weighFreeVialLines = (lines = []) => (
  (Array.isArray(lines) ? lines : []).map((line) => (
    isFreeVialLine(line) ? { ...line, size: FREE_VIAL_SIZE } : line
  ))
);

/**
 * The aromas a buyer may pick from: every variant of the vial product with stock left.
 *
 * One pool, all of them — Dekito's decision, 2026-09-29. Out of stock simply stops being offered, which
 * is the whole reason the stock is counted per aroma rather than in one lump.
 */
// A name as letters and digits only, accents folded: "HUG N°1" and "Hug No 1", "J’adore la Vanille" and
// "J'adore la Vanille" are one perfume. The aksara half of a script name is dropped with the rest.
const nameKey = (value) => String(value ?? '')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/°/g, 'o').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * @param bought  names of the bottles already in the cart. A sample of a perfume the buyer is buying anyway
 *                is no gift (visitor audit, 13 Nov 2026: the list offered the bottle just added), so those
 *                aromas are left out. When that leaves nothing, nothing is offered.
 */
const ownedKeys = (bought = []) => new Set((Array.isArray(bought) ? bought : []).map(nameKey).filter(Boolean));
const labelIsOwned = (label, owned) => owned.has(nameKey(label)) || owned.has(nameKey(String(label).split(/\s+[^\x00-\x7F]/)[0]));

/**
 * The vial product without the scents of `names` (30 Dec 2026): a perfume Dekito sells in the other shop only
 * (Studio → "Dijual di") is not offered as a free vial here either.
 */
export const vialProductWithout = (vialProduct = {}, names = []) => {
  const gone = ownedKeys(names);
  if (!gone.size || !Array.isArray(vialProduct?.variants)) return vialProduct;
  return { ...vialProduct, variants: vialProduct.variants.filter((variant) => !labelIsOwned(String(variant?.size || variant?.name || ''), gone)) };
};

// `taken`: aromas already chosen for the other vials of this order — each vial is a different scent.
export const freeVialChoices = (vialProduct = {}, bought = [], taken = []) => {
  const owned = ownedKeys(bought);
  const takenIds = new Set((Array.isArray(taken) ? taken : []).map((id) => String(id || '')).filter(Boolean));
  return (Array.isArray(vialProduct?.variants) ? vialProduct.variants : [])
    .map((variant) => ({
      variantId: String(variant?.id || ''),
      label: String(variant?.size || variant?.name || variant?.id || '').trim(),
      stock: Math.max(0, Math.round(Number(variant?.stock) || 0)),
    }))
    .filter((choice) => choice.variantId && choice.label && choice.stock > 0)
    .filter((choice) => !labelIsOwned(choice.label, owned))
    .filter((choice) => !takenIds.has(choice.variantId));
};

/**
 * The vials the buyer left unpicked, picked at random (Dekito, 30 Dec 2026: "random kasih gratis boleh").
 * Until then an unpicked vial shipped as no vial. Returns the cart lines for the open slots only; each a
 * different scent, never one being bought, never one already chosen. Fewer when the stock runs short.
 */
export const randomVialPicks = (vialProduct = {}, bought = [], chosen = [], open = 0, random = Math.random) => {
  const picks = [];
  for (let slot = 0; slot < open; slot += 1) {
    const choices = freeVialChoices(vialProduct, bought, giftVariantIds([...chosen, ...picks]));
    if (!choices.length) break;
    const choice = choices[Math.floor(random() * choices.length) % choices.length];
    picks.push(buildFreeVialCartItem({ vialProduct, choice }));
  }
  return picks;
};

/**
 * The aroma already chosen, whose BOTTLE went into the cart afterwards (eleventh visitor audit, 15 Nov 2026).
 *
 * freeVialChoices leaves a bought scent out, so the dropdown had no option for the gift it was holding and
 * read "— Belum dipilih —" while the order still carried that vial. Same rule as the list: a sample of the
 * bottle being bought is no gift. So the picker releases it and says why, and the buyer picks another.
 */
export const giftScentIsBought = (gift = null, bought = []) => (
  Boolean(gift?.size) && labelIsOwned(String(gift.size), ownedKeys(bought))
);

/** The names of the bottles bought in this cart — what freeVialChoices leaves out. */
export const boughtNames = (items = []) => splitFreeVialLines(items).lines.map((line) => line?.name || line?.productName || '');


/**
 * The gift, separated from what was bought.
 *
 * The cart list renders bought lines: a price, a quantity stepper, a remove button. None of that is true
 * of a gift, and a "Rp 0" row with a stepper beside it invites both a question and a second vial. So the
 * gift comes out of the list entirely and is shown by the picker instead. Every vial line is taken out,
 * not just the first — a cart that somehow held two must not display one of them as a purchase.
 */
export const splitFreeVialLines = (items = []) => {
  const list = Array.isArray(items) ? items : [];
  const gifts = list.filter(isFreeVialLine);
  const lines = list.filter((item) => !isFreeVialLine(item));
  // `gift` is the first one, for the screens that only need to know whether there is any.
  return { lines, gifts, gift: gifts[0] || null, bottles: bottleCount(lines) };
};

/** Bottles bought in these lines: what the vial allowance is counted from. */
// A discovery set is not a bottle and earns no vial (Dekito's set sheet, 18 Nov 2026).
export const bottleCount = (lines = []) => (Array.isArray(lines) ? lines : [])
  .filter((line) => !isFreeVialLine(line) && !isDiscoverySet(line))
  .reduce((sum, line) => sum + Math.max(0, Math.round(Number(line?.quantity) || 0)), 0);

/** The variant ids of the chosen vials. */
export const giftVariantIds = (gifts = []) => (Array.isArray(gifts) ? gifts : []).map((gift) => String(gift?.variantId || ''));

/**
 * Is this set of vials one an order may carry? '' when it is, else the reason — the same words on the
 * server, which is where it counts: a cart is only a suggestion.
 */
export const freeVialProblem = ({ bottles = 0, variantIds = [] } = {}) => {
  const ids = (Array.isArray(variantIds) ? variantIds : []).map((id) => String(id || ''));
  const allowance = freeVialAllowance(bottles);
  if (ids.length > allowance) return `Pesanan dengan ${bottles} botol dapat paling banyak ${allowance} vial hadiah`;
  if (new Set(ids).size !== ids.length) return 'Setiap vial hadiah harus aroma yang berbeda';
  return '';
};

/**
 * The cart line for a chosen aroma.
 *
 * The name is the owner's own: the vial product's name as Dekito wrote it, and the variant label as Dekito wrote
 * it. It travels to the invoice and to the packing slip, where it is the only thing saying this bottle
 * was not paid for — so it has to read as a gift without any translation layer.
 *
 * `price` is the Indonesian word 'Gratis' and stays that way. Both shops have a cart since 2026-10-06,
 * but this field is read by the invoice and the packing slip, which are Dekito's own documents; the
 * English buyer meets the gift through FreeVialPicker, which draws every word from the message file.
 */
export const buildFreeVialCartItem = ({ vialProduct = {}, choice = {} } = {}) => ({
  productId: vialProduct.id,
  // The cart keys lines by `slug`; two aromas of the same product must not collide.
  slug: `${vialProduct.slug}-${choice.variantId}`,
  productSlug: vialProduct.slug,
  variantId: choice.variantId,
  name: [String(vialProduct.name || '').trim(), choice.label].filter(Boolean).join(' — '),
  size: choice.label,
  category: vialProduct.category || '',
  tags: [FREE_VIAL_TAG],
  priceNumber: 0,
  price: FREE_VIAL_PRICE_LABEL,
  quantity: FREE_VIAL_LINE_QUANTITY,
  maxStock: choice.stock,
});


/**
 * A gift with nothing to accompany is not a gift.
 *
 * The cart can end up holding only the vial: pick an aroma, then take the bottles out again. Nothing in
 * the shop shows that line afterwards — the picker hides itself when nothing is bought, both cart pages
 * render their empty state, and the badge counts bought items only — so it cannot be seen and cannot be
 * removed, and it survives every later visit. Observed on a real browser while testing the prompt.
 *
 * The cost is not the stray row. It is that shouldOfferFreeVial then reads "an aroma is already chosen",
 * so the prompt never opens again: the next time that buyer adds a bottle they silently receive an aroma
 * they picked weeks ago, and are never offered the choice. The order endpoint would refuse the cart
 * outright (nothing priced, 422), so the line can never become an order — it just quietly takes the
 * feature away from that browser, permanently.
 *
 * Applied where the cart is READ, which is the one place both halves of the problem meet: no writer can
 * create the state, and a browser already holding one is healed the moment anything reads the cart.
 */
//
// Since 18 Nov 2026 the same read also fits the vials to the bottles: one per bottle, at most three, each a
// different scent. Take a bottle out and the last vial goes with it; nothing else in the shop has to know.
export const dropOrphanedGift = (lines = []) => {
  const list = Array.isArray(lines) ? lines : [];
  let left = freeVialAllowance(bottleCount(list));
  const seen = new Set();
  return list.filter((line) => {
    if (!isFreeVialLine(line)) return true;
    const id = String(line?.variantId || line?.slug || '');
    if (left <= 0 || seen.has(id)) return false;
    seen.add(id);
    left -= 1;
    return true;
  });
};

/**
 * May the gift PROMPT open right now?
 *
 * Dekito's decision, 30 Sep 2026, reversing the 29 Sep one: the aromas are offered at add-to-cart rather
 * than only on the cart page. The version dropped in September is this one, and why it was dropped is
 * worth keeping: add-to-cart is the highest-friction moment in the shop. So the answer here is "no"
 * wherever asking would cost more than the gift is worth.
 *
 *   - once every vial the bottles earned is chosen, never again. (Until 18 Nov 2026 that was "once one
 *     aroma is chosen": one vial per order. The rule is now one per bottle, up to three.)
 *   - the shop is no longer part of it: both have a cart since 2026-10-06, and the parameter that
 *     carried the old rule was removed rather than left to be ignored.
 *   - never when there is nothing to offer: no vial product, or every aroma out of stock.
 *
 * A pure rule rather than a condition inside the component, so it can be RUN — the component is the one
 * part of this a guard cannot mount.
 */
//
// Since 18 Nov 2026 (one per bottle): it opens while the bottles have earned a vial not yet chosen, and
// offers only the scents not already chosen. `gift` alone (the old one-vial form) still reads as one vial.
export const shouldOfferFreeVial = ({ opened = false, vialProduct = null, gift = null, gifts = null, bought = [], bottles = 1 } = {}) => {
  const chosen = Array.isArray(gifts) ? gifts : (gift ? [gift] : []);
  return Boolean(opened)
    && chosen.length < freeVialAllowance(bottles)
    && freeVialChoices(vialProduct, bought, giftVariantIds(chosen)).length > 0;
};

/**
 * A gift the shop can no longer hand over stops being in the cart at all.
 *
 * reconcileCartLines marks a line `outOfStock` when its variant hit zero, or `unavailable` when its
 * product left the catalogue. For a bought line that is exactly right: the buyer has to be told before
 * they pay. For the GIFT it is three separate problems, all of them worse than simply not giving it:
 *
 *   - checkout refuses to submit at all (`blockedItems` blocks canSubmitCheckout), so a free vial
 *     running out stops a paid order;
 *   - both cart pages raise a red "unavailable" alert naming a line that is not in the list, because
 *     the gift lives in the picker rather than among the bought lines;
 *   - and if it got through, api/orders/create.js would deduct inventory for it and roll the whole
 *     order back when that failed.
 *
 * So it is dropped where every consumer reads from — the cart page, the checkout, the badge and the
 * order payload all take the same reconciled list. The aroma is already gone from the picker's choices
 * (they are filtered on stock), so what the buyer sees is an unchosen picker, not a broken promise.
 */
export const dropUnfulfillableGift = (lines = []) => (
  (Array.isArray(lines) ? lines : [])
    .filter((line) => !(isFreeVialLine(line) && (line?.unavailable || line?.outOfStock)))
);

export default isFreeVialProduct;
