// What we CHARGE for an international parcel: a fee per REGION and parcel size (Dekito, 2 Jan 2027: "saya gak
// mau boncos"). The fee is the dearest DHL zone inside the region for that weight, rounded up to US$5, so
// Singapore pays Malaysia's figure and no parcel costs the shop more than the buyer pays. Derived from the
// carrier's sheet, never typed: next year's sheet moves every fee by itself. `costUsd` is still this
// parcel's own zone cost, and `supportUsd` what the shop adds (only ever non-zero on free shipping).
//
// Separate from exportShipping.js on purpose. That file answers "what will the carrier bill us" for an
// arbitrary weight and address, with the remote-area fee and the rest. This one answers "what does the
// buyer pay" for a count of bottles, which is a published rule — see internationalShippingRates.js for
// the rule and for why it replaced a hand-written card.
//
// The limits are answers, not gaps: more bottles than the policy's cap, and any destination the carrier's zone sheet
// does not name, are quoted on request. Returning a number there would be inventing a price.
import { EXPORT_PACKAGE_RATES } from '../data/exportRates.js';
import { normalizeExportShippingPolicy, shippingUsdFor } from './exportShippingPolicy.js';
import {
  SHIPPING_RATE_REGIONS,
  SHIPPING_RATE_TIERS,
  parcelTierFor,
  SHIPPING_TRANSIT_DAYS,
  shippingRateRegionFor,
  shippingZoneFor,
} from '../data/internationalShippingRates.js';

/** Whole dollars on a US$5 step, rounded UP — a cost rounded down is a cost understated. */
const up5 = (usd) => Math.ceil(usd / 5) * 5;

/** The bracket a bottle count ships in, or null past the last one. */
export const shippingTierFor = (bottles) => (
  SHIPPING_RATE_TIERS.find((tier) => bottles <= tier.maxBottles) || null
);

/** The carrier's rupiah for a zone at a weight bracket, straight off the PACKAGE table. */
export const shippingCostIdr = (zone, kg) => {
  const row = EXPORT_PACKAGE_RATES.find((entry) => entry[0] === kg);
  const idr = row ? Number(row[zone]) : 0;
  return Number.isFinite(idr) && idr > 0 ? idr : 0;
};

/** The buyer's fee for a region at a weight: its dearest zone, in dollars, up to US$5. 0 when unpriced. */
export const regionFeeUsd = (region, kg, costRateIdr) => {
  const costs = region.zones.map((zone) => shippingCostIdr(zone, kg));
  return costs.every(Boolean) ? up5(Math.max(...costs) / costRateIdr) : 0;
};

/** The smallest parcel's fee, cheapest region and dearest: what Help and the answers quote as a range. */
export const shippingRangeUsd = (policy = null) => {
  const { costRateIdr } = normalizeExportShippingPolicy(policy || {});
  const fees = SHIPPING_RATE_REGIONS.map((region) => regionFeeUsd(region, SHIPPING_RATE_TIERS[0].kg, costRateIdr));
  return { fromUsd: Math.min(...fees), toUsd: Math.max(...fees) };
};

/**
 * @param goodsUsd  the perfume in the parcel, in dollars — decides whether shipping is free. Leave it out
 *                  and the region's fee applies.
 * @returns null for a domestic or empty destination; otherwise
 *   { region, regionLabel, zone, tierLabel, bottles, costIdr, costUsd, supportUsd, usd, transitDays } — a price
 *   { region, regionLabel, zone, bottles, usd: null, onRequest: 'bottles' | 'destination' }
 */
export const quoteInternationalShippingPrice = ({ countryCode, bottles, goodsUsd = 0, policy = null } = {}) => {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!code || code === 'ID') return null;

  const zone = shippingZoneFor(code);
  const region = shippingRateRegionFor(code);
  // A count below one is an empty form, not an order — quote the smallest parcel rather than nothing, so
  // the page has a number to show before the first line is filled in.
  const count = Math.max(1, Math.round(Number(bottles) || 0));

  if (!zone || !region) {
    return { region: null, regionLabel: '', zone: null, bottles: count, usd: null, onRequest: 'destination' };
  }

  // The POLICY numbers — what the shop carries, the rate it converts the carrier's rupiah at, and how
  // many bottles it prices before asking — come from the caller when Dekito has set them, and from the
  // constants otherwise. The carrier's own sheet is not policy and is never overridden.
  const settings = normalizeExportShippingPolicy(policy || {});
  const tier = count <= settings.maxQuotedBottles ? parcelTierFor(count) : null;
  // A weight the sheet has no row for prices at Rp 0, which would print as free shipping. Asked instead.
  const costIdr = tier ? shippingCostIdr(zone, tier.kg) : 0;
  const feeUsd = tier ? regionFeeUsd(region, tier.kg, settings.costRateIdr) : 0;
  const chargedUsd = shippingUsdFor(goodsUsd, feeUsd, settings);
  if (!tier || !costIdr || !feeUsd) {
    // FREE IS FREE PAST THE CAP. The cap exists because the shop cannot cost a parcel that big from the
    // sheet — but a buyer whose perfume reached the threshold was promised free shipping, and "ask us"
    // would break that promise on exactly the largest order. Only the shop's own cost is left unknown.
    if (chargedUsd === 0) {
      return {
        region: region.key, regionLabel: region.label, zone, tierLabel: '', bottles: count,
        costIdr: 0, costUsd: null, supportUsd: null, usd: 0, transitDays: SHIPPING_TRANSIT_DAYS[zone] || null,
      };
    }
    return { region: region.key, regionLabel: region.label, zone, bottles: count, usd: null, onRequest: 'bottles' };
  }

  const costUsd = up5(costIdr / settings.costRateIdr);
  // What the shop pays on top of what the buyer pays. Zero whenever a fee is charged (the fee is the
  // region's dearest zone), never negative: a fee above the cost is margin, not a subsidy to print.
  const supportUsd = Math.max(0, costUsd - chargedUsd);
  return {
    region: region.key,
    regionLabel: region.label,
    zone,
    tierLabel: tier.label,
    bottles: count,
    costIdr,
    costUsd,
    supportUsd,
    usd: chargedUsd,
    transitDays: SHIPPING_TRANSIT_DAYS[zone] || null,
  };
};

/** Whole dollars, the way the shop prints them. */
export const formatShippingUsd = (usd) => (
  Number.isFinite(Number(usd)) && Number(usd) > 0 ? `US$${Math.round(Number(usd))}` : ''
);
