import React from 'react';
import { Globe } from 'lucide-react';
import { formatRupiah } from '@/services/productCatalogService.js';
import { useTranslate } from '@/hooks/useTranslate.js';
import { usdPriceFor } from '@/utils/usdPrice.js';
import { useLocalPrice } from '@/hooks/useLocalPrice.js';
import { useShippingDestination } from '@/hooks/useShippingDestination.js';
import { bottleMillilitres, useExportShippingPolicy } from '@/hooks/useInternationalQuote.js';
import { quoteInternationalShippingPrice } from '@/utils/internationalShippingPrice.js';
import { countryNameFor, DESTINATION_OTHER } from '@/utils/shippingDestination.js';
import { SHIPPING_RATE_BOTTLE_SIZE_ML } from '@/data/internationalShippingRates.js';

/**
 * The price an international buyer actually pays, as the headline.
 *
 * Dekito's decision, 2026-09-16: in the English shop this is the ONLY price shown, and the cart is not
 * offered. A page that carried the Indonesian price, a struck-through retail price and an international
 * price at once left the reader to guess which of the three was theirs — Dekito saw all three on one screen
 * and said so.
 *
 * Dollars lead because that is the number a foreign buyer can judge, and since 2026-09-24 it is also the
 * number they actually send: payment goes to a USD account, so the dollar figure is the price and not an
 * estimate of it. It carried the word "approx." until that day and must not any more — a headline marked
 * approximate above a payment page asking for an exact transfer is the worst of both.
 *
 * Rupiah stays underneath as the reference the shop keeps its books in.
 */
// WHY THE RUPIAH IS NOT HERE.
//
// It used to sit beside the dollar, unlabelled, and the two are not the same amount on purpose: the
// rupiah is Dekito's own export price and the dollar is that price converted at a rate held BELOW the
// market (16.500 against ~17.900) and rounded UP to the next $5. Both cushions point the same way, so
// what lands in the account is never less than the rupiah price.
//
// Printed side by side with no label, that cushion reads as the opposite. Dekito did the division
// personally on 1 Oct 2026 — "kok ini 1.260.000 sih padahal saya cek 1.4 an" — and a buyer abroad would
// reach the same place and a worse conclusion: US$80 is ~Rp 1.43 juta at the real rate, so the shop
// looks like it is quoting 1,26 and charging 1,43.
//
// Labelling it "approx." would not fix it: Rp 1.260.000 genuinely is NOT the equivalent of US$80. It is
// a different number for a different purpose. The dollar is what this buyer is asked to send, so the
// dollar is what this buyer is shown — the rupiah stays in the books, where it belongs.
// `canOrder` false (sold out): the sentence points at a shipping picker that is not on the page then, so
// it is left out (live audit, 17 Nov 2026: "choose it below" above nothing).
//
// `size` / `stock`: with them, and a destination the rule can price, the sentence under the price is the
// DELIVERED total for one bottle (30 Nov 2026) — "Delivered to Singapore: US$120" — instead of "shipping is
// added in the cart". A buyer abroad judges the landed price, and the one they met late was the one that
// sent them away. Any case the rule cannot price (no country yet, a size it was not written for, a set)
// keeps the old sentence, which is then still true.
// shippingNote: off for a discovery set, which rides with a bottle at no extra shipping and has no country picker
// to "choose below" (buyer audit, 26 Dec 2026).
const InternationalPrice = ({ price, className = '', canOrder = true, size = '', stock = null, shippingNote = true }) => {
  const { t, region } = useTranslate();
  const { country } = useShippingDestination();
  const policy = useExportShippingPolicy();
  const { currency, localFor } = useLocalPrice();
  // ONE international price since 2026-10-06, so one sentence under it. There were two — "Southeast Asia
  // price" and "priced for outside Indonesia" — while the neighbours paid 2.2x; that split is retired (see
  // shippingRegion.js) and a line that still chose between them would be choosing between two true
  // sentences and one that is no longer.
  //
  // THE FREIGHT IS NOT IN THE PRICE. The sentence here says so, and the quote block beneath the headline
  // puts the actual shipping figure next to it, which is the only honest way to say "not included".
  const usd = usdPriceFor(price);
  const priced = usd && canOrder && country && country !== DESTINATION_OTHER
    && bottleMillilitres(size) === SHIPPING_RATE_BOTTLE_SIZE_ML;
  const one = priced ? quoteInternationalShippingPrice({ countryCode: country, bottles: 1, goodsUsd: usd, policy }) : null;
  const delivered = one && one.usd !== null && one.usd !== undefined ? one : null;
  // The second bottle, only when it is there to buy. Under the per-region fee (2 Jan 2027) a box holds two,
  // so the second bottle ships for the SAME figure — said as such; cheaper only if it reaches a free threshold.
  const two = delivered && (stock === null || Number(stock) >= 2)
    ? quoteInternationalShippingPrice({ countryCode: country, bottles: 2, goodsUsd: usd * 2, policy })
    : null;
  const twoUsd = two && two.usd !== null && two.usd !== undefined && two.usd < delivered.usd ? two.usd : null;
  const twoSame = Boolean(two && delivered.usd > 0 && two.usd === delivered.usd);

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {/* Rupiah only when there is no dollar to show — see the note at the top of this file. */}
        {/* The buyer's own money leads when we have it (11 Dec 2026, utils/localCurrency.js); US$ stays right
            under it as the price actually paid. */}
        <span className="text-2xl font-bold text-ng-bone">
          {usd && localFor(usd) ? `≈ ${localFor(usd)}` : usd ? `US$${usd}` : formatRupiah(price)}
        </span>
      </p>
      {usd && localFor(usd) ? (
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-xs font-semibold text-ng-dust">
          <span className="text-base font-bold text-ng-bone">US${usd}</span>
          <span>{t('intl.localNote', { currency })}</span>
        </p>
      ) : null}
      {canOrder ? (
        <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold leading-relaxed text-ng-dust">
          <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {delivered ? (
            <span>
              {delivered.usd > 0
                ? t('intl.delivered', { country: countryNameFor(country, region), total: usd + delivered.usd, goods: usd, shipping: delivered.usd })
                : t('intl.deliveredFree', { country: countryNameFor(country, region), total: usd })}
              {twoUsd !== null ? ` ${twoUsd > 0 ? t('intl.twoBottles', { to: twoUsd }) : t('intl.twoBottlesFree')}` : ''}
              {twoSame ? ` ${t('intl.twoBottlesSame', { shipping: delivered.usd })}` : ''}
            </span>
          ) : shippingNote ? <span>{t('intl.priceNote')}</span> : null}
        </p>
      ) : null}
    </div>
  );
};

export default InternationalPrice;
