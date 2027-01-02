// The numbers in the international shipping rule that are POLICY rather than arithmetic.
//
// THE RULE SINCE 2 JAN 2027 (Dekito, on DHL's 2027 sheet: "saya gak mau boncos"): shipping is a fee per
// REGION and parcel size, the dearest DHL zone in that region rounded up to US$5 — so no parcel costs the
// shop more than the buyer pays (internationalShippingPrice.js). Free shipping is off (threshold 0); the
// threshold stays a setting so it can come back. History: 10 Dec 2026 – 2 Jan 2027 it was one flat US$65 to
// every country, free from US$500 ("ikut saran homhaute aja"); the 2027 sheet made that a loss everywhere.
//
// The carrier's own sheet stays where it is — exportRates.js is transcribed data, not a decision, and
// it is not editable from a screen for the same reason the price of a stamp is not.
//
// Import-free so the guard runs the arithmetic instead of reading it.

/** The policy numbers, and the rate the carrier's rupiah converts at. */
export const DEFAULT_EXPORT_SHIPPING_POLICY = {
  // Perfume total (US$) from which shipping is free. 0 = never free (Dekito, 2 Jan 2027).
  freeFromUsd: 0,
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
 * A negative threshold is a typo, not a policy: it floors at zero. A rate at or below zero divides the cost
 * into infinity. The old support_* and flat_usd columns are not read: neither is a fee any more.
 */
export const normalizeExportShippingPolicy = (input = {}) => {
  const freeFrom = Math.max(0, number(input.freeFromUsd ?? input.free_from_usd, DEFAULT_EXPORT_SHIPPING_POLICY.freeFromUsd));
  const rate = number(input.costRateIdr ?? input.cost_rate_idr, DEFAULT_EXPORT_SHIPPING_POLICY.costRateIdr);
  const cap = Math.round(number(input.maxQuotedBottles ?? input.max_quoted_bottles, DEFAULT_EXPORT_SHIPPING_POLICY.maxQuotedBottles));
  return {
    freeFromUsd: Math.round(freeFrom),
    // A rate of zero or less is not a cheaper shop, it is a division by nothing.
    costRateIdr: rate > 0 ? Math.round(rate) : DEFAULT_EXPORT_SHIPPING_POLICY.costRateIdr,
    maxQuotedBottles: Math.min(MAX_QUOTED_BOTTLES_LIMIT, Math.max(1, cap)),
  };
};

/**
 * What the buyer pays for shipping: the region's fee, or 0 once the perfume reaches the threshold. Null when
 * there is no fee to charge (a parcel the sheet cannot price) — never 0, which would read as free.
 */
export const shippingUsdFor = (goodsUsd, feeUsd, policy = DEFAULT_EXPORT_SHIPPING_POLICY) => {
  const safe = normalizeExportShippingPolicy(policy);
  const goods = Number(goodsUsd) || 0;
  if (safe.freeFromUsd > 0 && goods >= safe.freeFromUsd) return 0;
  return Number(feeUsd) > 0 ? Number(feeUsd) : null;
};

/** Dollars of perfume still to add before shipping is free; null when it is free already or never is. */
export const freeShippingGapUsd = (goodsUsd, policy = DEFAULT_EXPORT_SHIPPING_POLICY) => {
  const safe = normalizeExportShippingPolicy(policy);
  const goods = Number(goodsUsd) || 0;
  if (!safe.freeFromUsd || goods >= safe.freeFromUsd) return null;
  return safe.freeFromUsd - goods;
};
