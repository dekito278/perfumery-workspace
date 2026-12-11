import React from 'react';
import { formatRupiah, getPrimaryVariant } from '@/services/productCatalogService.js';
import { useOverseasPrice } from '@/hooks/useOverseasPrice.js';
import { useTranslate } from '@/hooks/useTranslate.js';
import { usdPriceFor } from '@/utils/usdPrice.js';
import { useLocalPrice } from '@/hooks/useLocalPrice.js';

/**
 * The price on a catalogue or home card, for the shop being read.
 *
 * One component in four places — two catalogues and two homes — because a card showing the Indonesian
 * price in the English shop is the same confusion as the product page had, four times over and harder to
 * notice.
 *
 * The lookup goes through the PRIMARY VARIANT, not the product: every export price is keyed by variant,
 * so a product-level lookup finds nothing and the card would quietly fall back to the Indonesian price.
 */
// `lead`: 'local' (catalogue, home) puts the buyer's own money first, "≈ AED 365 · US$99"; 'usd' (cart
// lines) puts the dollar first, because the cart is where the exact amount matters. See utils/localCurrency.js.
const CardPrice = ({ product, className = '', lead = 'local' }) => {
  const { t, isInternational } = useTranslate();
  const { localFor } = useLocalPrice();
  const variant = getPrimaryVariant(Array.isArray(product?.variants) ? product.variants : []);
  // useOverseasPrice, NOT useExportPrice: the second returns the export price to EVERYONE, and using
  // it here put the international price on the Indonesian shop's cards. Caught on the phone, not by a
  // guard — which is why there is now a guard.
  const exportPrice = useOverseasPrice(product, variant);

  if (exportPrice) {
    const usd = usdPriceFor(exportPrice);
    // The dollar alone — see the note at the top of InternationalPrice.jsx. Rupiah only stands in when
    // there is no dollar to show at all.
    const local = usd ? localFor(usd) : '';
    if (local) {
      return lead === 'usd'
        ? <span className={className}>US${usd} <span className="whitespace-nowrap text-[0.8em] opacity-70">≈ {local}</span></span>
        : <span className={className}>≈ {local} <span className="whitespace-nowrap text-[0.8em] opacity-70">· US${usd}</span></span>;
    }
    return <span className={className}>{usd ? `US$${usd}` : formatRupiah(exportPrice)}</span>;
  }

  // One currency per shop (Dekito's brief, 14 Nov 2026): an English card with no export price says so
  // rather than showing the Indonesian price.
  if (isInternational) return <span className={className}>{t('price.onRequest')}</span>;

  // No member price on a card (Dekito, 12 Nov 2026): it differs per community code, so any one number
  // is wrong for most members and a free discount sheet for everyone else.
  return <span className={className}>{product?.price || formatRupiah(product?.priceNumber || 0)}</span>;
};

export default CardPrice;
