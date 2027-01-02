import React, { useId, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { useLocalPrice } from '@/hooks/useLocalPrice.js';
import { useOverseasPrice } from '@/hooks/useOverseasPrice.js';
import { useExportShippingPolicy, useInternationalQuote } from '@/hooks/useInternationalQuote.js';
import { destinationOptions, DESTINATION_OTHER, DESTINATION_PICKER_ID } from '@/utils/shippingDestination.js';
import { SHIPPING_RATE_BOTTLE_SIZE_ML } from '@/data/internationalShippingRates.js';

/**
 * The complete price an international buyer pays, before they ask instead of after.
 *
 * This screen is the answer to two things Dekito said on 2026-10-05, which turned out to be one thing.
 * Dekito asked how to stop a foreign buyer seeing the Indonesian price, and asked to stop typing shipping
 * into Studio by hand because the card already exists. The honest answer to the first is the second:
 * what actually misled a buyer in Germany was not the rupiah price on another page, it was US$80 shown
 * here with no shipping at all, and US$140 arriving in a WhatsApp reply after they had already decided.
 * A total that nearly triples after the buyer's expectation is set is the surprise this component
 * removes — and a correct total is a better defence of the export price than hiding the domestic one.
 *
 * It quotes from the published card and nothing else. A destination the card does not list, a size it was
 * not written for, or more bottles than it covers all come back "quoted on request", which is what the
 * card's own footnote says to do. None of those is a guess dressed up as a rate.
 */
/**
 * Two callers, one block. The product page hands in a product and a variant and the block prices one
 * bottle; the English cart hands in a READY quote for the whole basket (`quote`), and the bottle count
 * is the basket's, so the count picker is hidden. Both render the same lines from the same fields, so
 * the cart can never say a different number from the page that led to it.
 */
const InternationalShippingQuote = ({ product = null, variant = null, quote = null, className = '' }) => {
  const { t, region } = useTranslate();
  const { localFor } = useLocalPrice();
  // useOverseasPrice, not useExportPrice: GATED, so this block appears in exactly the places
  // InternationalPrice appears — the English shop, and a reader the detection places abroad. The ungated
  // hook hands the export price to everyone, and with it this whole panel would open on the Indonesian
  // product page: a dollar total with a country picker, under a rupiah price, for a buyer in Bandung
  // whose parcel is going to Bandung. An Indonesian sending a bottle abroad still has the WhatsApp
  // button, which is what they had before this screen existed.
  const ownPrice = useOverseasPrice(product, variant);
  const own = useInternationalQuote({ price: ownPrice, product, variant });
  // The same cap the quote applies, from the same loaded policy (Studio → export shipping policy).
  const maxBottles = useExportShippingPolicy().maxQuotedBottles;
  // Never more bottles than are left (fresh buyer audit, 15 Nov 2026: "2 BOTTLES LEFT", the picker offered
  // 4, the button read "ADD 4 TO CART — US$640", and the cart quietly took 2). Unknown stock keeps the card.
  const stockLeft = Math.floor(Number(variant?.stock));
  const stockCap = Number.isFinite(stockLeft) && stockLeft > 0 ? stockLeft : Infinity;
  const choices = Math.min(maxBottles, stockCap);
  const fromCart = Boolean(quote);
  const price = fromCart ? quote.goodsUsd : ownPrice;
  const {
    country, bottles, setCountry, setBottles,
    goodsUsd, shippingUsd, totalUsd, onRequest, bottleSizeLabel, eta, freeShippingGap, freeFromUsd, sets = 0,
    oneMoreSameShipping = false,
  } = fromCart ? { ...quote, setBottles: null, bottleSizeLabel: `${SHIPPING_RATE_BOTTLE_SIZE_ML} ml` } : own;
  // A STABLE id for the country picker, not a useId one: the order buttons on this page send a buyer who
  // has not chosen yet to this control, and they find it by id.
  const countryId = DESTINATION_PICKER_ID;
  // A count chosen on another bottle (the choice is shared) is brought down to what this one has left.
  useEffect(() => {
    if (setBottles && Number(bottles) > stockCap) setBottles(stockCap);
  }, [setBottles, bottles, stockCap]);
  const bottlesId = useId();

  // No export price means this reader is not being quoted internationally, or the bottle has no export
  // price set. Either way a quote block over a blank price is a form that cannot answer its own question.
  if (!price) return null;

  const groups = destinationOptions(region);

  return (
    <div className={`rounded-none border border-ng-bone/15 bg-ng-deep p-4 ${className}`}>
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-ng-bone">
        <Globe className="h-3.5 w-3.5" aria-hidden="true" /> {t('intlQuote.heading')}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <div className="min-w-[12rem] flex-1">
          {/* Labelled, not placeholder-only: a select whose only name is its first option is unnamed to a
              screen reader the moment a country is chosen. */}
          <label htmlFor={countryId} className="sr-only">{t('intlQuote.countryLabel')}</label>
          <select
            id={countryId}
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className="min-h-[44px] w-full rounded-none border border-ng-bone/20 bg-transparent px-3 py-2 text-sm font-semibold text-ng-bone"
          >
            <option value="">{t('intlQuote.selectCountry')}</option>
            {groups.map((group) => (
              <optgroup key={group.key} label={t(`intlQuote.region.${group.key}`)}>
                {group.countries.map((item) => (
                  <option key={item.code} value={item.code}>{item.name}</option>
                ))}
              </optgroup>
            ))}
            <option value={DESTINATION_OTHER}>{t('intlQuote.otherCountry')}</option>
          </select>
        </div>
        {/* The cart already knows how many bottles it holds; a second count beside it would be two
            answers to one question. */}
        {setBottles ? (
        <div className="w-28">
          <label htmlFor={bottlesId} className="sr-only">{t('intlQuote.bottlesLabel')}</label>
          <select
            id={bottlesId}
            value={bottles}
            onChange={(event) => setBottles(event.target.value)}
            className="min-h-[44px] w-full rounded-none border border-ng-bone/20 bg-transparent px-3 py-2 text-sm font-semibold text-ng-bone"
          >
            {/* Past the card's last tier there is one more option, and choosing it says so rather than
                quoting the 5–6 price for eight bottles. */}
            {Array.from({ length: choices }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count === 1 ? t('intlQuote.bottleOne') : t('intlQuote.bottleMany', { count })}
              </option>
            ))}
            {stockCap > maxBottles ? <option value={maxBottles + 1}>{t('intlQuote.bottleMore', { count: maxBottles + 1 })}</option> : null}
          </select>
        </div>
        ) : null}
      </div>

      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ng-dust">
            {sets
              ? t('intlQuote.goodsLineSets', { count: bottles, size: bottleSizeLabel, sets })
              : t('intlQuote.goodsLine', { count: bottles, size: bottleSizeLabel })}
          </dt>
          <dd className="font-semibold text-ng-bone">US${goodsUsd}</dd>
        </div>
        {/* The gift the buyer chose, in the box that sums the order (ninth visitor audit, 13 Nov 2026: the
            English summary never mentioned it, so a chosen vial looked forgotten until the parcel came).
            The aroma, not the product name — the gift is one product with a variant per scent. */}
        {/* One row per vial since 18 Nov 2026 (one per bottle, up to three). */}
        {(quote?.gifts || (quote?.gift ? [quote.gift] : [])).map((one) => (
          <div key={one.variantId || one.size} className="flex items-baseline justify-between gap-3">
            <dt className="text-ng-dust">{t('intlQuote.giftLine', { name: one.size || one.name })}</dt>
            <dd className="font-semibold text-ng-bone">{t('cart.giftFree')}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ng-dust">{t('intlQuote.shippingLine')}</dt>
          <dd className="font-semibold text-ng-bone">
            {/* Three different "no number" cases, each saying WHICH one it is. "Quote on request" with no
                reason reads as a refusal; with a reason it reads as a next step. */}
            {shippingUsd > 0
              ? `US$${shippingUsd}`
              : shippingUsd === 0
                ? t('intlQuote.shippingFree')
                : t(`intlQuote.onRequest.${onRequest || 'country'}`, { count: maxBottles + 1 })}
          </dd>
        </div>
      </dl>

      {/* THE RULE, in one sentence, under a settled figure (2 Jan 2027): priced by region and number of
          bottles, free from the threshold when there is one. "Free" on its own reads as a mistake on a
          parcel crossing a border, so a free parcel says why. */}
      {shippingUsd > 0 ? (
        <p className="mt-1 text-xs font-semibold leading-relaxed text-ng-bone">
          {/* The threshold once: when "Add US$X more…" shows under the total, the rule leaves it out
              (audit loop, 31 Dec 2026: "Free from US$500" sat three lines above "Add US$401 more"). */}
          {freeFromUsd && !(totalUsd && freeShippingGap) ? t('intlQuote.rule', { freeFrom: freeFromUsd }) : t('intlQuote.ruleOnly')}
        </p>
      ) : null}
      {shippingUsd === 0 && freeFromUsd ? (
        <p className="mt-1 text-xs font-semibold leading-relaxed text-ng-bone">
          {t('intlQuote.freeOver', { freeFrom: freeFromUsd })}
        </p>
      ) : null}

      {totalUsd ? (
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-ng-bone/15 pt-2">
          <span className="text-sm font-bold uppercase tracking-[0.08em] text-ng-bone">
            {t('intlQuote.total')}
          </span>
          <span className="text-right">
            <strong className="text-lg font-bold text-ng-bone">US${totalUsd}</strong>
            {/* The buyer's own money, under the dollar here: this is the number they send. */}
            {localFor(totalUsd) ? <span className="block text-xs font-semibold text-ng-dust">≈ {localFor(totalUsd)}</span> : null}
          </span>
        </div>
      ) : null}
      {/* When it arrives, from the same table the draft reads — so the message says what the page said. */}
      {totalUsd && eta ? (
        <p className="mt-1 text-xs font-semibold leading-relaxed text-ng-bone">
          {t('intlQuote.eta', { eta })}
        </p>
      ) : null}
      {/* One more bottle, same shipping (2 Jan 2027): boxes hold two, so on an odd count the next bottle
          rides free. Only in the cart, where the count is the basket's; the product page says it under the
          price (intl.twoBottlesSame). */}
      {fromCart && totalUsd && oneMoreSameShipping && !freeShippingGap ? (
        <p className="mt-2 border-l-2 border-ng-ember pl-3 text-xs font-semibold leading-relaxed text-ng-bone">
          {t('intlQuote.oneMoreSame', { shipping: shippingUsd })}
        </p>
      ) : null}
      {/* How far from free shipping — said where the total is decided, when a threshold is set (off since
          2 Jan 2027). */}
      {totalUsd && freeShippingGap ? (
        <p className="mt-2 border-l-2 border-ng-ember pl-3 text-xs font-semibold leading-relaxed text-ng-bone">
          {t('intlQuote.freeGap', { gap: freeShippingGap })}
        </p>
      ) : null}
      {/* Paying a stranger abroad by transfer feels like a risk; say when money moves (same audit). */}
      {totalUsd ? (
        <p className="mt-2 text-xs font-semibold leading-relaxed text-ng-dust">{t('intlQuote.payAfter')}</p>
      ) : null}

      {/* The card's own footnotes, kept with the numbers they qualify — a total that hides the duties is
          the same surprise one step further along. */}
      <p className="mt-3 text-xs font-semibold leading-relaxed text-ng-dust">
        {t('intlQuote.duties')}
      </p>
      {/* Five footnotes stacked under the total read as a wall (buy-flow audit, 29 Dec 2026). The duties and
          when money moves stay in sight; the recipient note and the why sit one tap away, still on this card. */}
      <details className="mt-3 text-xs leading-relaxed text-ng-dust">
        <summary className="ng-mono min-h-[44px] cursor-pointer py-3 text-ng-bone">{t('intlQuote.more')}</summary>
        {/* The condition that reached no screen at all until 2026-10-06, and the one that strands a parcel
            when it is missed: the courier telephones the RECIPIENT to clear customs, so their name, address
            and number have to be right. It was one of five sentences in a data file nobody imported. */}
        <p className="mt-2 text-xs font-semibold leading-relaxed text-ng-dust">
          {t('intlQuote.recipient')}
        </p>
        {/* WHY THERE IS A GAP, said plainly instead of hoped past. Dekito's decision, 2026-10-05: an export
            price large enough to raise the question is better off answering it. */}
        <p className="mt-2 text-xs leading-relaxed text-ng-dust">
          {t('intlQuote.why')}
        </p>
      </details>
    </div>
  );
};

export default InternationalShippingQuote;
