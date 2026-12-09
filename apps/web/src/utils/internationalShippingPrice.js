// What we CHARGE for an international parcel: one flat fee per order, free once the perfume reaches a
// threshold (Dekito, 10 Dec 2026 — exportShippingPolicy.js). The carrier's cost for the parcel's weight is
// still priced here, but only as what the shop pays (`costUsd`, `supportUsd`), never as the buyer's figure.
//
// Separate from exportShipping.js on purpose. That file answers "what will the carrier bill us" for an
// arbitrary weight and address, with the remote-area fee and the rest. This one answers "what does the
// buyer pay" for a count of bottles, which is a published rule — see internationalShippingRates.js for
// the rule and for why it replaced a hand-written card.
//
// The limits are answers, not gaps: more bottles than the policy's cap, and any destination the carrier's zone sheet
// does not name, are quoted on request. Returning a number there would be inventing a price.
import { EXPORT_PACKAGE_RATES } from '../data/exportRates.js';
import { normalizeExportShippingPolicy, flatShippingUsdFor } from './exportShippingPolicy.js';
import {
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

/**
 * @param goodsUsd  the perfume in the parcel, in dollars — decides whether shipping is free. Leave it out
 *                  and the flat fee applies.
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
  const chargedUsd = flatShippingUsdFor(goodsUsd, settings);
  if (!tier || !costIdr) {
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
  // What the shop pays on top of what the buyer pays. Zero when the flat fee covers the carrier (near
  // Asia), never negative: a fee above the cost is margin, not a subsidy to print.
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
