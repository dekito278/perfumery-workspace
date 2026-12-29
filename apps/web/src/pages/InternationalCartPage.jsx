import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, ShoppingBag } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { atStockCap, nextQuantityUp } from '@/utils/cartQuantity.js';
import { useCart } from '@/hooks/useCart.js';
import { useStorefrontProducts } from '@/hooks/useStorefrontProducts.js';
import { useCartInternationalQuote } from '@/hooks/useInternationalQuote.js';
import { buildInternationalCartDraft } from '@/utils/overseasEnquiry.js';
import { shortNoteList } from '@/utils/shortNoteList.js';
import { splitScriptName } from '@/utils/scriptName.js';
import { buildWhatsAppCheckoutUrl, getStorefrontWhatsAppNumber } from '@/services/cartService.js';
import InternationalShippingQuote from '@/components/storefront/InternationalShippingQuote.jsx';
import InternationalOrderForm from '@/components/storefront/InternationalOrderForm.jsx';
import FreeVialPicker from '@/components/storefront/FreeVialPicker.jsx';
import { freeVialAllowance, splitFreeVialLines } from '@/utils/freeVial.js';
import StaleCatalogNotice from '@/components/storefront/StaleCatalogNotice.jsx';
import ProductVisual from '@/components/storefront/ProductVisual.jsx';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import ScrollProgress from '@/components/storefront/ScrollProgress.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import CardPrice from '@/components/storefront/CardPrice.jsx';
import { getProductStockTotal, isProductVisibleInStorefront } from '@/services/productCatalogService.js';
import { productCopyFor } from '@/utils/productCopy.js';
import CartQuantityStepper from '@/components/storefront/CartQuantityStepper.jsx';
import { useCartLineRemoval } from '@/hooks/useCartLineRemoval.js';
import { pickCartSuggestions } from '@/utils/curatedProducts.js';

/**
 * The English shop's cart: the same basket as the Indonesian one, priced in dollars, with the parcel's
 * destination, shipping and arrival next to it. Two ways to order, side by side (Dekito, 11 Dec 2026):
 * a settled quote is ordered RIGHT HERE (InternationalOrderForm → the server prices it → /pay/<token>, so the
 * shop has an order number and an online payment page buyers can trust), and "Order on WhatsApp" stays
 * beside it with the whole order written out. History: the form ran 10–14 Nov 2026 ALONE and buyers stopped
 * writing to Dekito, so he took it out ("pembeli luar saja, formulir alamat hapus"); it came back with the
 * chat kept as an equal choice rather than a footnote.
 *
 * Dekito's decision, 2026-10-06, reversing an earlier one of 18 Sep: "saya maunya orang luar itu masukin ke
 * keranjang sama kayak di Indonesia — dari situ baru pilih negara dan kelihatan ongkir, baru order ke
 * WA." Between those dates the English shop had no cart at all and sold one bottle at a time by enquiry,
 * because the only cart was the domestic one — rupiah, a voucher box and an Indonesian courier list.
 *
 * So this is a SEPARATE page rather than a branch inside CartPage. A page that renders half of itself
 * is how the first attempt leaked a domestic price under an international one, and a page that cannot
 * reach rupiah, the voucher or /checkout cannot leak them. What it shares with the domestic cart is the
 * storage, the line controls and the classes; what it must never share is the till.
 */
const InternationalCartPage = () => {
  const { t } = useTranslate();
  const { items, updateQuantity, removeItem, setGifts } = useCart();
  // An unpicked vial ships as no vial; said beside the order button, never a block (29 Dec 2026).
  const vialSplit = splitFreeVialLines(items);
  const vialsUnpicked = Math.max(0, freeVialAllowance(vialSplit.bottles) - vialSplit.gifts.length);
  const catalog = useStorefrontProducts();
  const quote = useCartInternationalQuote(items);
  const phone = getStorefrontWhatsAppNumber();
  const { lines, unpriced, needsDestination, focusDestinationPicker, draft } = quote;
  const { removeLine, removedName } = useCartLineRemoval(removeItem, lines);
  const message = buildInternationalCartDraft({ t, quote: draft });
  // THE BUTTON IS NEVER DEAD. Until a destination is picked it points at the picker; once one is picked it
  // opens WhatsApp, whether or not the rule could price the parcel. It used to require a SETTLED total, so
  // a buyer who chose "another country" — the one option that describes a destination the carrier sheet
  // does not list, and therefore the buyer who most needs to reach Dekito — pressed a button that did
  // nothing at all. Same for seven bottles, and for a line with no export price.
  // A set with no bottle is WARNED about below (utils/discoverySet.js), not blocked: the button never goes
  // dead, and Dekito can still answer a buyer who asks about a set on its own.
  const canOrder = Boolean(message) && Boolean(phone);
  // Lines the catalogue can no longer fulfil. The domestic cart has said this since audit round 9; this
  // one said nothing, and three bottles are out of stock in the shop as this is written.
  const unfulfillable = lines.filter((line) => line.unavailable || line.outOfStock);
  // The order is written HERE when the rule has priced every line and the parcel. Anything it cannot price
  // (another country, a line with no export price, a bottle out of stock, a set with no bottle) goes to
  // WhatsApp only, where Dekito can answer it.
  const canPlaceHere = quote.settled && !unpriced.length && !unfulfillable.length && !quote.setsNeedBottle;
  // Four bottles that can be bought and are not in the cart yet — empty or full, as the Indonesian cart
  // does (the English one only offered them while empty, 2026-11-07). The Studio catalogue has no
  // publicStatus, so stock is counted.
  const inCart = new Set(items.map((item) => item.productSlug || item.slug));
  const recommended = pickCartSuggestions(catalog
    .filter((entry) => isProductVisibleInStorefront(entry) && !inCart.has(entry.slug) && getProductStockTotal(entry.variants || []) > 0));

  return (
    <>
      <Helmet><title>{t('cart.tab')}</title></Helmet>
      <div className="solivagant-editorial-home">
        <StaleCatalogNotice stale={catalog.stale} empty={!catalog.length} className="mx-auto mt-4 w-[min(1180px,92vw)]" />
        <ScrollProgress />
        <PublicHeader />
        {/* Only the page content is the main landmark; header and footer sit beside it (fresh buyer audit, 15 Nov 2026). */}
        <main id="main-content">

          <section className="ng-section !border-b-0 !pt-14 md:!pt-20">
            <div className="ng-container flex flex-col gap-12">
              <div className="flex flex-col gap-5">
                <p className="ng-eyebrow ng-mono m-0">{t('cart.eyebrow')}</p>
                <h1 className="ng-display ng-h1">{t('cart.title')}</h1>
                <p className="ng-lead">{t('cart.intl.lead')}</p>
              </div>

              <div className={`grid items-start gap-12 lg:gap-[72px] ${items.length ? 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}`}>
                <div className="flex flex-col gap-14">
                  <div className="flex flex-col border-t border-ng-bone/30">
                    {unfulfillable.length ? (
                      <p className="ng-error m-0 border-b border-ng-bone/15 py-4 text-sm" role="alert">
                        {t('cart.intl.unavailable', { names: unfulfillable.map((line) => line.name).join(', ') })}
                      </p>
                    ) : null}
                    {quote.setsNeedBottle ? (
                      <p className="ng-error m-0 border-b border-ng-bone/15 py-4 text-sm" role="alert">{t('cart.intl.setNeedsBottle')}</p>
                    ) : null}
                    {unpriced.length ? (
                      <p className="ng-error m-0 border-b border-ng-bone/15 py-4 text-sm" role="alert">
                        {t('cart.intl.unpriced', { names: unpriced.map((line) => line.name).join(', ') })}
                      </p>
                    ) : null}
                    <p className="sr-only" role="status">{removedName ? t('cart.removedNotice', { name: removedName }) : ''}</p>
                    {!lines.length ? (
                      <div className="flex flex-col items-start gap-5 border-b border-ng-bone/15 py-14">
                        <ShoppingBag className="h-8 w-8 text-ng-ash" aria-hidden="true" />
                        <h2 className="ng-display text-[36px] font-normal" tabIndex={-1} data-cart-empty-heading>{t('cart.empty')}</h2>
                        <p className="m-0 text-ng-dust">{t('cart.emptyBody')}</p>
                        <Link to="/catalog" className="ng-btn">
                          {t('home.seeCollection')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    ) : (
                      lines.map((line) => (
                        <div key={line.slug} className="ng-cart-line">
                          <Link to={`/catalog/${line.productSlug}`} className="ng-cart-line__image" tabIndex={-1} aria-hidden="true">
                            <ProductVisual product={line} className="h-full w-full" imageFit="cover" label={false} sizes="96px" />
                          </Link>
                          <div className="flex min-w-0 flex-col gap-2">
                            <Link to={`/catalog/${line.productSlug}`} data-cart-line-name className="inline-flex min-h-[44px] items-center self-start font-ng-display text-[28px] leading-none text-ng-bone no-underline [overflow-wrap:anywhere] md:text-[34px]">{splitScriptName(line.name).name}</Link>
                            <span className="ng-mono text-ng-ash">{[shortNoteList(productCopyFor(catalog.find((entry) => entry.slug === line.productSlug), 'en').notes || line.notes), line.size].filter(Boolean).join(' · ')}</span>
                            <button type="button" className="ng-link ng-mono mt-1 inline-flex min-h-[44px] items-center self-start border-0 bg-transparent p-0 underline underline-offset-4" onClick={() => removeLine(line.slug, splitScriptName(line.name).name)} aria-label={t('cart.removeOf', { name: splitScriptName(line.name).name })}>
                              {t('cart.removeItem')}
                            </button>
                          </div>
                          <div className="ng-cart-line__qty">
                            <CartQuantityStepper
                              name={splitScriptName(line.name).name}
                              quantity={line.quantity}
                              canDecrease={line.quantity > 1}
                              canIncrease={!atStockCap(line)}
                              onDecrease={() => updateQuantity(line.slug, Math.max(1, line.quantity - 1))}
                              onIncrease={() => updateQuantity(line.slug, nextQuantityUp(line))}
                            />
                              {/* The cap said, not only greyed (audit, 13 Nov 2026): "+" just stopped working at 2. */}
                              {atStockCap(line) ? <span className="text-xs text-ng-ash">{t('cart.stockLeft', { count: line.quantity })}</span> : null}
                          </div>
                          {/* The dollar alone, per bottle and for the line — see the note at the top of
                              InternationalPrice.jsx for why the rupiah is not beside it. */}
                          <div className="ng-cart-line__sum flex flex-col items-end gap-1 text-right">
                            <span className="text-base">{line.unitUsd ? `US$${line.unitUsd}` : t('intlQuote.onRequest.destination')}</span>
                            {line.unitUsd && line.quantity > 1 ? <span className="text-xs text-ng-dust">{`US$${line.lineUsd}`}</span> : null}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {/* The gift, in both shops since 2026-10-06. Every word of it comes from the message file, so
                      it reads in English here; the line it writes into the cart carries Dekito's own Indonesian
                      'Gratis' for the packing slip, which the buyer never sees. */}
                  <div id="cart-free-vial"><FreeVialPicker items={items} products={catalog} onPick={setGifts} /></div>
                </div>

                {/* An empty cart has nothing to sum: the box said Subtotal Rp 0, listed a free vial, and offered the
                    same two ways out as the empty state beside it (2026-11-02). */}
                {items.length ? (
                  <aside className="ng-panel ng-sticky flex flex-col gap-6" aria-labelledby="intl-cart-summary">
                    <p className="ng-mono m-0 text-ng-ash">{t('cart.summaryEyebrow')}</p>
                    <h2 id="intl-cart-summary" className="sr-only">{t('cart.summary')}</h2>
                    {lines.length ? <InternationalShippingQuote quote={quote} /> : null}
                    {lines.length && vialsUnpicked ? (
                      <p className="ng-notice m-0" role="status">
                        {t('checkout.vialUnpicked', { count: vialsUnpicked })}{' '}
                        <button type="button" className="ng-link underline underline-offset-4" onClick={() => document.getElementById('cart-free-vial')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{t('checkout.vialUnpickedGo')}</button>
                      </p>
                    ) : null}
                    {canPlaceHere ? <InternationalOrderForm quote={quote} /> : null}
                    {/* WhatsApp is an equal way to order (Dekito, 11 Dec 2026), not a question box: the draft carries
                        the basket, the country and the total, and the address and payment are settled in the chat.
                        Under the form it is the secondary button; without a settled quote it is the only one. */}
                    {lines.length && !needsDestination && !canPlaceHere ? <p className="m-0 text-sm leading-relaxed text-ng-dust">{t(quote?.settled ? 'cart.intl.howItWorks' : 'cart.intl.howItWorksAsk')}</p> : null}
                    {lines.length && canPlaceHere ? <p className="m-0 text-center text-sm text-ng-dust">{t('cart.intl.orChat')}</p> : null}
                    {lines.length ? (
                      <a
                        href={canOrder ? buildWhatsAppCheckoutUrl(message, phone) : '#'}
                        onClick={needsDestination ? focusDestinationPicker : undefined}
                        target={canOrder ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        className={`ng-btn ng-btn--lg ng-btn--block${canPlaceHere ? ' ng-btn--ghost' : ''}`}
                        aria-disabled={!canOrder && !needsDestination}
                      >
                        <Globe className="h-4 w-4" aria-hidden="true" /> {t(needsDestination ? 'intlQuote.pickFirst' : 'cart.intl.order')}
                      </a>
                    ) : (
                      <Link to="/catalog" className="ng-btn ng-btn--lg ng-btn--block">{t('cart.addProductsFirst')}</Link>
                    )}
                    <Link to="/catalog" className="ng-link ng-mono inline-flex min-h-[44px] items-center justify-center">{t('cart.keepShopping')}</Link>
                    <Link to="/help" className="ng-link ng-mono inline-flex min-h-[44px] items-center justify-center">{t('help.shippingAndPayment')}</Link>
                  </aside>
                ) : null}
              </div>
            </div>
          </section>

          {recommended.length ? (
            <section className="ng-section" aria-labelledby="intl-cart-recommend">
              <div className="ng-container flex flex-col gap-10">
                <div className="flex flex-col gap-3.5">
                  <p className="ng-mono m-0 text-ng-ash">{t('cart.completeEyebrow')}</p>
                  <h2 id="intl-cart-recommend" className="ng-display text-[44px] md:text-[56px]">{t('cart.complete')}</h2>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
                  {recommended.map((product) => (
                    <Link key={product.slug} to={`/catalog/${product.slug}`} className="ng-card">
                      <ProductVisual product={product} className="aspect-[4/5] w-full" imageFit="cover" label={false} sizes="(max-width: 767px) 50vw, 320px" />
                      <span className="ng-mono text-ng-ash">{product.category}</span>
                      <span className="font-ng-display text-[26px] leading-none">{splitScriptName(product.name).name}</span>
                      {/* CardPrice, not a conversion of its own: the export price is keyed by variant. */}
                      <span className="text-[15px]"><CardPrice product={product} lead="usd" /></span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

        </main>
        <StorefrontFooter />
      </div>
    </>
  );
};

export default InternationalCartPage;
