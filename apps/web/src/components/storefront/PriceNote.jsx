import React from 'react';
import MemberAskLink from '@/components/storefront/MemberAskLink.jsx';
import { Link } from 'react-router-dom';
import { formatRupiah } from '@/services/productCatalogService.js';
import { useOverseasPrice } from '@/hooks/useOverseasPrice.js';
import { useTranslate } from '@/hooks/useTranslate.js';

const TIER_LABELS = { member: 'price.memberTier', reseller: 'price.resellerTier' };

/**
 * The one line under a price that explains why it is what it is. Two reasons exist and only one may
 * show at a time, or a discounted product bought by a member renders two struck-through numbers and the
 * buyer cannot tell which is the real comparison.
 *
 * Tier wins. "Harga member" is the reason that changes what THIS buyer pays; a compare-at price is
 * marketing that applies to everyone.
 *
 * Renders nothing when neither applies — which, until the tier migration runs and a compare-at price is
 * set above the selling price, is every product. The storefront stays exactly as it is.
 */
const PriceNote = ({ product, variant = null, className = '' }) => {
  const { t } = useTranslate();
  const overseasPrice = useOverseasPrice(product, variant);
  const price = Number(variant?.priceNumber ?? product?.priceNumber ?? 0);

  const tierLabelKey = TIER_LABELS[product?.priceTier];
  const retail = Number(variant?.retailPriceNumber ?? product?.retailPriceNumber ?? 0);
  if (tierLabelKey && retail && price && retail !== price) {
    return (
      <p className={`mt-1 flex flex-wrap items-baseline gap-2 text-xs font-bold uppercase tracking-[0.12em] text-ng-ember ${className}`}>
        {t(tierLabelKey)}
        {/* The struck number needs to say what it IS. "Harga member" beside a lone crossed-out Rp 310.000
            reads as if the member price were the 310.000 — the thing being struck out — when it is the
            number above it. Naming the retail price costs two words and removes the whole ambiguity. */}
        {retail > price ? (
          <span className="font-semibold normal-case tracking-normal text-ng-dust">
            {t('price.retailLabel')} <span className="line-through">{formatRupiah(retail)}</span>
          </span>
        ) : null}
      </p>
    );
  }

  // Not a member yet, and a member price exists for this line: say so, with the number and the way in.
  // The way in is the account page, not a sign-in button: since 10 Nov 2026 signing in alone does not
  // make anyone a member — a member code or a paid order here does — and that page says so and takes the
  // code.
  // attachMemberPrices only sets memberPriceNumber when it is strictly below the price on the line, so
  // this branch cannot fire for a signed-in member (their price already IS the member price) nor for a
  // product with no member price — which, until Dekito fills them in, is every product.
  //
  // Not shown to a visitor being quoted internationally. Their price is the export price — Rp 1.400.000
  // where this line would offer Rp 550.000 — so inviting them to sign in for the member price promises
  // a number they will never be charged. That is the same bait-and-switch the export panel exists to
  // prevent, pointing the other way, and a broken promise is worse than a missed nudge.
  const memberPrice = Number(variant?.memberPriceNumber ?? product?.memberPriceNumber ?? 0);
  // Not under a sold-out bottle either: it invited a sign-up for something that cannot be bought (fresh audit).
  const soldOut = variant && variant.stock != null && Number(variant.stock) <= 0;
  if (!overseasPrice && !soldOut && price && memberPrice && memberPrice < price) {
    return (
      <p className={`mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs font-bold text-ng-ember ${className}`}>
        {/* Said, not priced (Dekito, 12 Nov 2026): the member price depends on the community code. */}
        <span>{t('price.memberHint')}</span>
        <MemberAskLink className="inline-flex min-h-[44px] items-center font-bold normal-case tracking-normal underline underline-offset-2" />
        <span className="basis-full font-normal text-ng-sand">{t('price.welcomeHint')}</span>
      </p>
    );
  }

  // A compare-at price is only a comparison when it is ABOVE what is being charged. Two live products
  // carry stray values (Rp10 and Rp5 against prices in the hundreds of thousands) precisely because
  // nothing ever displayed this field, so a lower number has to read as "not set" rather than as a
  // price rise.
  const compareAt = Number(variant?.compareAtPriceNumber ?? product?.compareAtPriceNumber ?? 0);
  if (!price || !(compareAt > price)) return null;

  return (
    <p className={`mt-1 flex flex-wrap items-baseline gap-2 text-xs font-bold uppercase tracking-[0.12em] text-ng-ember ${className}`}>
      <span className="font-semibold normal-case tracking-normal text-ng-dust line-through">{formatRupiah(compareAt)}</span>
      {t('price.save', { amount: formatRupiah(compareAt - price) })}
    </p>
  );
};

export default PriceNote;
