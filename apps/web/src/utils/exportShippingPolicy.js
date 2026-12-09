// The numbers in the international shipping rule that are POLICY rather than arithmetic.
//
// THE RULE SINCE 10 DEC 2026 (Dekito: "ikut saran homhaute aja"): one flat shipping fee per order, to
// every country, however many bottles, and free once the perfume reaches a threshold — US$65, free from
// US$500. It replaced "the carrier's rate less what SOLIVAGANT carries" (US$45 / US$65 off a per-zone DHL
// figure), which gave every country and every count a different number. The carrier's cost is still
// worked out, but only so Studio can show what a parcel really costs the shop.
//
// The carrier's own sheet stays where it is — exportRates.js is transcribed data, not a decision, and
// it is not editable from a screen for the same reason the price of a stamp is not.
//
// Import-free so the guard runs the arithmetic instead of reading it.

/** Dekito's flat rule (10 Dec 2026), and the rate the carrier's rupiah converts at. */
export const DEFAULT_EXPORT_SHIPPING_POLICY = {
  flatUsd: 65,
  // Perfume total (US$) from which shipping is free. 0 = never free.
  freeFromUsd: 500,
  costRateIdr: 18000,
  // How many bottles the English shop prices before it asks. Six until 2026-11-03, when it moved here
  // from SHIPPING_RATE_MAX_BOTTLES so Dekito can change it; the default is that constant's value.
  maxQuotedBottles: 6,
};

/** The cap's range: the migration's check (1–24), and 24 bottles is 12 kg, well inside the DHL sheet. */
export const MAX_QUOTED_BOTTLES_LIMIT = 24;

const number = (value, fallback) => {
  if (value === null || value === undefined || String(value).trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Every field, in range, whatever arrives.
 *
 * A negative fee or threshold is a typo, not a policy: both floor at zero. A fee of 0 is free shipping
 * everywhere, which is a decision Dekito may make. A rate at or below zero divides the cost into infinity.
 * The old support_* columns are not read: a row saved before the flat rule has no flat_usd and gets the
 * defaults, never a subsidy reinterpreted as a fee.
 */
export const normalizeExportShippingPolicy = (input = {}) => {
  const flat = Math.max(0, number(input.flatUsd ?? input.flat_usd, DEFAULT_EXPORT_SHIPPING_POLICY.flatUsd));
  const freeFrom = Math.max(0, number(input.freeFromUsd ?? input.free_from_usd, DEFAULT_EXPORT_SHIPPING_POLICY.freeFromUsd));
  const rate = number(input.costRateIdr ?? input.cost_rate_idr, DEFAULT_EXPORT_SHIPPING_POLICY.costRateIdr);
  const cap = Math.round(number(input.maxQuotedBottles ?? input.max_quoted_bottles, DEFAULT_EXPORT_SHIPPING_POLICY.maxQuotedBottles));
  return {
    flatUsd: Math.round(flat),
    freeFromUsd: Math.round(freeFrom),
    // A rate of zero or less is not a cheaper shop, it is a division by nothing.
    costRateIdr: rate > 0 ? Math.round(rate) : DEFAULT_EXPORT_SHIPPING_POLICY.costRateIdr,
    maxQuotedBottles: Math.min(MAX_QUOTED_BOTTLES_LIMIT, Math.max(1, cap)),
  };
};

/** What the buyer pays for shipping: the flat fee, or nothing once the perfume reaches the threshold. */
export const flatShippingUsdFor = (goodsUsd, policy = DEFAULT_EXPORT_SHIPPING_POLICY) => {
  const safe = normalizeExportShippingPolicy(policy);
  const goods = Number(goodsUsd) || 0;
  return safe.freeFromUsd > 0 && goods >= safe.freeFromUsd ? 0 : safe.flatUsd;
};

/** Dollars of perfume still to add before shipping is free; null when it is free already or never is. */
export const freeShippingGapUsd = (goodsUsd, policy = DEFAULT_EXPORT_SHIPPING_POLICY) => {
  const safe = normalizeExportShippingPolicy(policy);
  const goods = Number(goodsUsd) || 0;
  if (!safe.freeFromUsd || !safe.flatUsd || goods >= safe.freeFromUsd) return null;
  return safe.freeFromUsd - goods;
};
