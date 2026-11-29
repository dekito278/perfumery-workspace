// The dollar price an international buyer actually pays.
//
// This used to be an approximation, and was labelled as one everywhere it appeared: one constant rate,
// a rounded number, "approx. US$76" over the rupiah figure that would really be charged. That was honest
// while the rupiah was the amount being charged.
//
// It stopped being honest on 2026-09-24, when Dekito decided international buyers pay in USD into the
// Jenius USD account. The dollar figure is now THE amount transferred — the rupiah underneath is the
// reference, not the charge — and a headline marked "approx." on a page that then asks for an exact
// transfer is the worst of both.
//
// So: one rate, set by hand, rounded UP to a clean price point.
//
// ROUNDING UP IS THE SAFETY PROPERTY, not a styling choice. The rate below is deliberately under the
// market — Jenius quoted 17.888 the day this was written — so a dollar buys fewer rupiah on paper than
// it really does, and rounding up adds to that. Both cushions point the same way: what lands in the
// account is never less than the rupiah price, which leaves room for the $15-25 an intermediary bank
// can take out of an international transfer without asking anyone.
//
// Import-free so the guard runs the arithmetic instead of reading it.

/**
 * Rupiah per dollar used to SET PRICES — deliberately not the market rate.
 *
 * Kept separate from the display rate in overseasVisitor.js on purpose: that one exists to show a rough
 * figure next to a rupiah price and may be corrected toward the market at any time. This one decides
 * what a buyer is asked to send, so it moves only when Dekito moves it.
 */
export const USD_PRICE_RATE = 16500;
export const USD_PRICE_RATE_SET_ON = '2026-09-24';

/** Prices land on a multiple of this. $76 is a conversion; $80 is a price. */
export const USD_PRICE_STEP = 5;

/**
 * @returns whole dollars on a $5 step, or null when there is no price to convert. Null means "say
 *   nothing", never "free".
 */
export const usdPriceFor = (rupiah) => {
  const amount = Number(rupiah);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  // A price that IS a whole number of dollars at the price rate was set as that number, on purpose —
  // US$99 is stored as 99 × 16.500 (Dekito, 30 Nov 2026: "95 jadi 99", to stay under a hundred). Rounding it
  // up to the step would turn his 99 into 100. Everything else is a conversion and still lands on the step.
  if (amount % USD_PRICE_RATE === 0) return amount / USD_PRICE_RATE;
  const exact = amount / USD_PRICE_RATE;
  const rounded = Math.ceil(exact / USD_PRICE_STEP) * USD_PRICE_STEP;
  return rounded > 0 ? rounded : null;
};

/** The way it is written wherever it is shown. */
export const formatUsdPrice = (rupiah) => {
  const usd = usdPriceFor(rupiah);
  return usd ? `US$${usd}` : '';
};
