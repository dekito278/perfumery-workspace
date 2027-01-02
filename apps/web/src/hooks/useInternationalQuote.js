import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useShippingDestination } from '@/hooks/useShippingDestination.js';
import { useTranslate } from '@/hooks/useTranslate.js';
import { useTierPrices, useStorefrontProducts } from '@/hooks/useStorefrontProducts.js';
import { usdPriceFor } from '@/utils/usdPrice.js';
import { countryNameFor, DESTINATION_OTHER, DESTINATION_PICKER_ID } from '@/utils/shippingDestination.js';
import { quoteInternationalShippingPrice } from '@/utils/internationalShippingPrice.js';
import { freeShippingGapUsd, normalizeExportShippingPolicy } from '@/utils/exportShippingPolicy.js';
import {
  getExportShippingPolicy, loadExportShippingPolicy, subscribeExportShippingPolicy,
} from '@/services/exportShippingPolicyService.js';
import { internationalPriceFor } from '@/utils/shippingRegion.js';
import { tierPricesForLine } from '@/utils/tierPrice.js';
import { splitFreeVialLines } from '@/utils/freeVial.js';
import { SHIPPING_RATE_BOTTLE_SIZE_ML } from '@/data/internationalShippingRates.js';
import { plainName } from '@/utils/scriptName.js';
import { isDiscoverySet, parcelBottlesFor, setSizeLabel } from '@/utils/discoverySet.js';

/**
 * One international total, computed once, for every surface that shows or sends it.
 *
 * Two hooks, one arithmetic. The product page quotes ONE bottle (useInternationalQuote); the English
 * cart quotes the whole basket (useCartInternationalQuote). They used to be one hook, and the cart was
 * first built by calling it with the basket's totals — which quietly multiplied the first bottle's price
 * by the count. So the arithmetic is a pure function both hooks call, and the test runs THAT.
 *
 * The draft comes back as a KEY and VARS, never as rendered text: this repo forbids the storefront from
 * carrying message text in a data object, because Indonesian arriving at runtime is invisible to every
 * scan for Indonesian literals.
 */

/**
 * The bottle size the rule was written against, in millilitres, or null when it cannot be read.
 *
 * Every bottle in the shop is 30 ml today, which is exactly the kind of rule that is alive only because
 * of today's data. A 50 ml added next month would be quoted 30 ml freight as a published promise, so the
 * size is checked rather than assumed, and anything that is not 30 ml is quoted on request.
 */
export const bottleMillilitres = (size) => {
  const match = /^\s*(\d+(?:[.,]\d+)?)\s*ml\b/i.exec(String(size || ''));
  return match ? Number(match[1].replace(',', '.')) : null;
};
const sizeIsOnTheCard = (size) => bottleMillilitres(size) === SHIPPING_RATE_BOTTLE_SIZE_ML;

/** Dekito's export policy (Studio → ongkir ekspor): the constants until the saved row arrives, then the row. */
export const useExportShippingPolicy = () => {
  useEffect(() => { loadExportShippingPolicy(); }, []);
  return useSyncExternalStore(subscribeExportShippingPolicy, getExportShippingPolicy, getExportShippingPolicy);
};

/**
 * The arithmetic, with nothing React in it.
 *
 * @param goodsUsd  the dollars for the bottles themselves, already summed by the caller — null when
 *                  there is nothing priced
 * @param bottles   how many 30 ml bottles ride in the parcel
 * @param onTheCard whether every bottle is a size the rule was written for
 * @param hasOrder  whether there is something to order at all. Defaults to "there is a price", which is
 *                  right for a product page — the quote block only renders when there IS an export price.
 *                  A CART has lines whether or not they can be priced, and a basket of unpriced lines
 *                  still has to reach Dekito.
 */
//
// `sets`: discovery sets riding in the same parcel (utils/discoverySet.js). One per bottle adds nothing;
// beyond that each ships as a bottle. A basket of sets and no bottle cannot be sent (`setsNeedBottle`).
export const internationalQuoteFor = ({
  country = '', bottles = 1, goodsUsd = null, onTheCard = true, hasOrder = null, t, region = 'en',
  policy = getExportShippingPolicy(), sets = 0,
} = {}) => {
  const parcel = parcelBottlesFor(bottles, sets);
  // Nothing picked is its own case and must not be confused with a destination we cannot serve: the
  // first is a question the buyer has not answered, the second is an answer we do not have.
  const quote = country && onTheCard
    // The same policy numbers the Studio quote reads, out of the one cache, so a figure sent by hand on
    // WhatsApp cannot disagree with the cart. The perfume total decides whether shipping is free.
    ? quoteInternationalShippingPrice({ countryCode: country, bottles: Math.max(1, parcel), goodsUsd: goodsUsd || 0, policy })
    : null;
  const shippingUsd = quote?.usd ?? null;
  const shippingCostUsd = quote?.costUsd ?? null;
  const shippingSupportUsd = quote?.supportUsd ?? null;
  const transitDays = quote?.transitDays ?? null;
  // US$0 IS A FIGURE (30 Nov 2026): when the part SOLIVAGANT pays covers the whole DHL cost the shipping is
  // free, and that is the best news this block can give. Every test here used to be "is it truthy", so a
  // free parcel read as "no rate — quoted on request" and the order button shut. Only null means unknown.
  const hasShipping = shippingUsd !== null;
  const totalUsd = goodsUsd && hasShipping ? goodsUsd + shippingUsd : null;
  // How far the perfume is from free shipping, when there is a threshold at all (off since 2 Jan 2027).
  // Null when it would say nothing.
  const freeShippingGap = hasShipping && shippingUsd > 0 && goodsUsd ? freeShippingGapUsd(goodsUsd, policy) : null;
  const { freeFromUsd } = normalizeExportShippingPolicy(policy);
  // ONE MORE BOTTLE, SAME SHIPPING (Dekito, 2 Jan 2027). DHL boxes hold two bottles at 1 kg, so under the
  // per-region fee 1 and 2 bottles, 3 and 4, 5 and 6 cost the buyer the same. When the basket sits on the odd
  // count and the next bottle really ships for the same figure, the cart says so. Priced, not assumed: the
  // next count goes through the same rule, so past the cap or on a dearer tier this stays false.
  const next = hasShipping && shippingUsd > 0 && bottles > 0 && country && onTheCard
    ? quoteInternationalShippingPrice({ countryCode: country, bottles: Math.max(1, parcelBottlesFor(bottles + 1, sets)), goodsUsd: goodsUsd || 0, policy })
    : null;
  const oneMoreSameShipping = Boolean(next && next.usd === shippingUsd && parcel % 2 === 1);

  // Which "no number" this is, most specific first. A size the rule was not written for is not the
  // buyer's fault and not their country's either, so it outranks both.
  let onRequest = null;
  if (!hasShipping) {
    if (!onTheCard) onRequest = 'size';
    else if (!country) onRequest = 'country';
    else if (country === DESTINATION_OTHER) onRequest = 'destination';
    else onRequest = quote?.onRequest || 'destination';
  }

  // "Another country" NAMES ITSELF. It used to resolve to an empty string, and an empty destination meant
  // no draft at all — so a buyer whose country the carrier sheet does not list picked the one option that
  // describes them and then found a button that did nothing. That is the buyer who most needs to reach
  // Dekito: their parcel is the one that has to be quoted by hand.
  const destination = country
    ? (country === DESTINATION_OTHER ? t('intlQuote.otherCountry') : countryNameFor(country, region))
    : '';
  // "1 bottle(s)" is what a template with the noun baked in produces; the count arrives already worded
  // from the catalogue, in the shop's own language, so the template only places it.
  const countLabel = [
    bottles ? t(bottles === 1 ? 'intlQuote.bottleOne' : 'intlQuote.bottleMany', { count: bottles }) : '',
    sets ? t(sets === 1 ? 'intlQuote.setOne' : 'intlQuote.setMany', { count: sets }) : '',
  ].filter(Boolean).join(' + ');
  // The arrival estimate, worded once here for both the screen and the draft.
  const eta = transitDays ? t('intlQuote.etaRange', { min: transitDays[0], max: transitDays[1] }) : '';

  // THE DRAFT SAYS WHAT IS KNOWN, and there is always something. A settled total travels as a total; a
  // destination with no rate travels as a destination and a request for the rate — with the goods when
  // they are priced and without them when they are not.
  let draftVars = null;
  if (totalUsd) {
    draftVars = {
      destination, count: countLabel, goods: `US$${goodsUsd}`,
      shipping: shippingUsd > 0 ? `US$${shippingUsd}` : t('intlQuote.shippingFree'), total: `US$${totalUsd}`, eta,
    };
  } else if (destination) {
    draftVars = { destination, count: countLabel, goods: goodsUsd ? `US$${goodsUsd}` : '' };
  }

  // THE GATE. A buyer who opens WhatsApp should arrive with the shipping and the arrival estimate already
  // in the message, not ask for them. Until a destination is chosen the order button is not a link to
  // WhatsApp; it is a pointer to the picker.
  const needsDestination = (hasOrder === null ? Boolean(goodsUsd) : Boolean(hasOrder)) && !country;

  return {
    country, bottles, destination, transitDays, eta,
    goodsUsd, shippingUsd, shippingCostUsd, shippingSupportUsd, totalUsd, onRequest,
    freeShippingGap, freeFromUsd, oneMoreSameShipping,
    shippingFree: hasShipping && shippingUsd === 0,
    settled: Boolean(totalUsd), draftVars, needsDestination, sets, setsNeedBottle: sets > 0 && !bottles,
  };
};

export const focusDestinationPicker = (event) => {
  if (event?.preventDefault) event.preventDefault();
  if (typeof document === 'undefined') return;
  const picker = document.getElementById(DESTINATION_PICKER_ID);
  if (!picker) return;
  picker.scrollIntoView({ block: 'center', behavior: 'smooth' });
  picker.focus();
};

/** The product page: one bottle, this product, this variant. */
export const useInternationalQuote = ({ price, product = null, variant = null } = {}) => {
  const { t, region } = useTranslate();
  const { country, bottles, setCountry, setBottles } = useShippingDestination();
  const policy = useExportShippingPolicy();
  const bottleSizeLabel = variant?.size || product?.size || '';
  const perBottleUsd = usdPriceFor(price);
  const core = internationalQuoteFor({
    country, bottles, goodsUsd: perBottleUsd ? perBottleUsd * bottles : null,
    onTheCard: sizeIsOnTheCard(bottleSizeLabel), t, region, policy,
  });
  const draft = core.draftVars
    ? { key: core.settled ? 'export.waDraftQuote' : 'export.waDraftDestination', vars: core.draftVars }
    : null;
  return { ...core, setCountry, setBottles, bottleSizeLabel, draft, focusDestinationPicker };
};

/**
 * The RETAIL price of a cart line, never the one this visitor happens to be entitled to.
 *
 * The same rule useExportPrice holds for a product page, and for the same reason: applyTierPrices
 * rewrites priceNumber to the member price for a signed-in member and keeps the original as
 * retailPriceNumber. Reading priceNumber here would multiply a domestic loyalty discount into an export
 * price. Dekito's decision, 2026-09-24 — the member discount does not travel.
 */
const retailPriceOfLine = (item, product, variant) => Number(
  variant?.retailPriceNumber
  ?? variant?.priceNumber
  ?? product?.retailPriceNumber
  ?? product?.priceNumber
  ?? item?.priceNumber
  ?? 0,
);

/**
 * The English cart: every bought line at its export price, in dollars, and one parcel for all of them.
 *
 * The free vial is not a bought line here — the English cart does not offer it (a domestic promotion
 * with its own stock) — so gift lines are split off before counting, exactly as the cart pages do.
 *
 * A line with NO export price set cannot be quoted, and inventing one from the domestic price is the
 * thing CardPrice and OverseasPriceNote exist to refuse. Such lines come back in `unpriced`, the goods
 * total is null, and the order button stays shut until they are removed.
 */
export const useCartInternationalQuote = (items = []) => {
  const { t, region } = useTranslate();
  const { country, setCountry } = useShippingDestination();
  const policy = useExportShippingPolicy();
  const { index } = useTierPrices();
  const catalog = useStorefrontProducts();

  const { gift, gifts } = splitFreeVialLines(items);
  const lines = useMemo(() => {
    const { lines: bought } = splitFreeVialLines(items);
    return bought.map((item) => {
      const slug = item.productSlug || item.slug;
      const product = catalog.find((entry) => entry.slug === slug || entry.id === item.productId) || null;
      const variants = Array.isArray(product?.variants) ? product.variants : [];
      const variantId = item.variantId || item.variant_id || '';
      const variant = variants.find((entry) => (entry.id || entry.size) === variantId) || variants[0] || null;
      const exportIdr = internationalPriceFor({
        tierPrices: tierPricesForLine(index, slug, variantId),
        linePrice: retailPriceOfLine(item, product, variant),
      });
      const unitUsd = usdPriceFor(exportIdr);
      const quantity = Math.max(1, Math.round(Number(item.quantity) || 0));
      return {
        ...item,
        slug: item.slug,
        productSlug: slug,
        quantity,
        unitUsd,
        lineUsd: unitUsd ? unitUsd * quantity : null,
        isSet: isDiscoverySet(item),
        // "5 vial" reads "5 vials" in the English cart and its WhatsApp order.
        size: isDiscoverySet(item) ? setSizeLabel(item.size, region === 'en') : item.size,
        // A set is priced by its own export row and rides in a bottle's box, so its "size" is not a bottle size.
        onTheCard: isDiscoverySet(item) || sizeIsOnTheCard(item.size),
      };
    });
  }, [items, catalog, index, region]);

  const unpriced = lines.filter((line) => !line.unitUsd);
  const bottles = lines.filter((line) => !line.isSet).reduce((sum, line) => sum + line.quantity, 0);
  const sets = lines.filter((line) => line.isSet).reduce((sum, line) => sum + line.quantity, 0);
  const goodsUsd = lines.length && !unpriced.length
    ? lines.reduce((sum, line) => sum + line.lineUsd, 0)
    : null;
  const core = internationalQuoteFor({
    country, bottles, sets, goodsUsd, hasOrder: lines.length > 0,
    onTheCard: lines.every((line) => line.onTheCard), t, region, policy,
  });
  // Every line travels, priced or not: a line the shop cannot price yet is the one Dekito most needs to
  // see, and leaving it out of the message would hand over a basket missing a bottle.
  const lineText = [
    ...lines.map((line) => t('export.waCartLine', {
      name: plainName(line.name),
      size: line.size || '',
      quantity: line.quantity,
      price: line.lineUsd ? `US$${line.lineUsd}` : t('intlQuote.onRequest.destination'),
    })),
    // The gift rides in the same parcel and is the one line Dekito cannot infer from the total: it costs
    // nothing, weighs 10 g against a one-kilo minimum, and changes neither the bottle count nor the
    // shipping. Left out of the message Dekito would pack the order without it, and the buyer would have
    // chosen an aroma that never arrived.
    //
    // THE AROMA, NOT THE PRODUCT NAME. The gift is one product with a variant per scent, so its line
    // name is "Vial hadiah — La Tulipe" — and an English buyer was sending out
    // "- Vial hadiah — La Tulipe — free vial, no charge", two Indonesian words inside their own order.
    // Every i18n guard missed it because the phrase is DATA, not a message: it comes from the product
    // row, which the English shop never translates and should not, since the perfume names are
    // deliberately Indonesian. The variant holds the aroma on its own, and "free vial" already says
    // what the thing is, so the product name adds nothing in either shop.
    // One line per vial since 18 Nov 2026 (one per bottle, up to three).
    ...gifts.map((one) => t('export.waCartGiftLine', { name: one.size || one.name })),
  ].join('\n');
  // Settled: the total. Chosen but unquotable — "another country", seven bottles, a size the rule was not
  // written for: the basket and the destination, asking for the rate. Nothing chosen: no draft, and the
  // button points at the picker instead.
  const draft = core.draftVars
    ? { key: core.settled ? 'export.waCartDraft' : 'export.waCartAsk', vars: { ...core.draftVars, lines: lineText } }
    : null;
  return { ...core, lines, gift, gifts, unpriced, bottles, setCountry, draft, focusDestinationPicker };
};

export default useInternationalQuote;
