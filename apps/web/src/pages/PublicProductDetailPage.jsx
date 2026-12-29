import { useOverseasPrice } from '@/hooks/useOverseasPrice.js';
import { quotedInternationalPrice } from '@/utils/overseasEnquiry.js';
import { cardLabels, isReserveProduct } from '@/utils/productBadge.js';
import CardPrice from '@/components/storefront/CardPrice.jsx';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { isDiscoverySet, setContents, setSizeLabel } from '@/utils/discoverySet.js';
import AbroadAskLink from '@/components/storefront/AbroadAskLink.jsx';
import { Helmet } from 'react-helmet';
import { Link, Navigate, useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import ProductVisual from '@/components/storefront/ProductVisual.jsx';
import ProductGallery from '@/components/storefront/ProductGallery.jsx';
import { splitScriptName, plainName } from '@/utils/scriptName.js';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import ScentPyramid from '@/components/storefront/ScentPyramid.jsx';
import OverseasInquiryButton from '@/components/storefront/OverseasInquiryButton.jsx';
import ProcessGallery from '@/components/storefront/ProcessGallery.jsx';
import { batchParts } from '@/utils/processImages.js';
import ShareProductButton from '@/components/storefront/ShareProductButton.jsx';
import PriceNote from '@/components/storefront/PriceNote.jsx';
import ScrollProgress from '@/components/storefront/ScrollProgress.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import ProductStory from '@/components/storefront/ProductStory.jsx';
import { findPublicFragrance, getPublicFragranceCatalog } from '@/data/publicStorefront.js';
import { getProductStory } from '@/data/stories/index.js';
import useProductStory from '@/hooks/useProductStory.js';
import { useCart } from '@/hooks/useCart.js';
import { useScrollReveal } from '@/hooks/useScrollReveal.js';
import BriefText from '@/components/BriefText.jsx';
import { useStorefrontProducts } from '@/hooks/useStorefrontProducts.js';
import StaleCatalogNotice from '@/components/storefront/StaleCatalogNotice.jsx';
import { useTranslate } from '@/hooks/useTranslate.js';
import ProductStoryLink from '@/components/storefront/ProductStoryLink.jsx';
import { relatedFor } from '@/utils/relatedProducts.js';
import { productCopyFor } from '@/utils/productCopy.js';
import { characterFor, taglineFor } from '@/data/perfumeTaglines.js';
import { useLocalPrice } from '@/hooks/useLocalPrice.js';
import InternationalPrice from '@/components/storefront/InternationalPrice.jsx';
import FreeVialNote from '@/components/storefront/FreeVialNote.jsx';
import BuyerAnswers from '@/components/storefront/BuyerAnswers.jsx';
import ProductTestimonials from '@/components/storefront/ProductTestimonials.jsx';
import ProductReviews from '@/components/storefront/ProductReviews.jsx';
import InternationalShippingQuote from '@/components/storefront/InternationalShippingQuote.jsx';
import { formatRupiah, getPrimaryVariant, isProductVisibleInStorefront } from '@/services/productCatalogService.js';
import { shopPrefixForRegion } from '@/utils/storefrontRegion.js';
import { DEFAULT_SHARE_IMAGE, buildBreadcrumbJsonLd, buildProductJsonLd, getSiteOrigin, productMetaDescription, productPageTitle, shopCanonicalUrl, toAbsoluteUrl } from '@/utils/seo.js';
import { usdPriceFor } from '@/utils/usdPrice.js';
import { getScarcityLabel } from '@/utils/stockScarcity.js';
import { isPlaceholderMood } from '@/utils/productMood.js';
import { describeWear } from '@/utils/productWear.js';
import { nearestSlug } from '@/utils/nearestSlug.js';
import { useShippingDestination } from '@/hooks/useShippingDestination.js';
import AskAtelierButton from '@/components/storefront/AskAtelierButton.jsx';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { sceneLinesFor } from '@/scenes/sceneLines.js';

// The perfumes with a page of their own design, each loaded only on its own page.
const DESIGNED_OPENINGS = {
  maskumambang: lazy(() => import('@/scenes/maskumambang/MaskumambangScene.jsx')),
  'ayang-ayang': lazy(() => import('@/scenes/ayang-ayang/AyangScene.jsx')),
  'lintang-asmoro': lazy(() => import('@/scenes/lintang-asmoro/LintangScene.jsx')),
  sudra: lazy(() => import('@/scenes/sudra/SudraScene.jsx')),
  'jata-bhumi': lazy(() => import('@/scenes/jata-bhumi/JataScene.jsx')),
  pantura: lazy(() => import('@/scenes/pantura/PanturaScene.jsx')),
  wongka: lazy(() => import('@/scenes/wongka/WongkaScene.jsx')),
  'chypre-oud': lazy(() => import('@/scenes/chypre-oud/ChypreScene.jsx')),
  'la-rose': lazy(() => import('@/scenes/la-rose/RoseScene.jsx')),
  'patchouli-so-sexy': lazy(() => import('@/scenes/patchouli-so-sexy/PatchouliScene.jsx')),
  'j-adore-la-vetiver': lazy(() => import('@/scenes/j-adore-la-vetiver/VetiverScene.jsx')),
  'j-adore-la-vanille': lazy(() => import('@/scenes/j-adore-la-vanille/VanilleScene.jsx')),
  'vanille-planifolia': lazy(() => import('@/scenes/vanille-planifolia/PlanifoliaScene.jsx')),
  'ambar-segara': lazy(() => import('@/scenes/ambar-segara/AmbarScene.jsx')),
  'aquilaria-tuberosa': lazy(() => import('@/scenes/aquilaria-tuberosa/AquilariaScene.jsx')),
  'la-tulipe': lazy(() => import('@/scenes/la-tulipe/TulipeScene.jsx')),
  'l-iris': lazy(() => import('@/scenes/l-iris/IrisScene.jsx')),
  'animal-farm': lazy(() => import('@/scenes/animal-farm/FarmScene.jsx')),
  'jason-voorhees': lazy(() => import('@/scenes/jason-voorhees/JasonScene.jsx')),
  'bloody-luwak': lazy(() => import('@/scenes/bloody-luwak/LuwakScene.jsx')),
  'everyone-like-dark-fragrance': lazy(() => import('@/scenes/everyone-like-dark-fragrance/EldfScene.jsx')),
  'samhain': lazy(() => import('@/scenes/samhain/SamhainScene.jsx')),
  'wayback': lazy(() => import('@/scenes/wayback/WaybackScene.jsx')),
  'hug-n-1': lazy(() => import('@/scenes/hug-n-1/HugScene.jsx')),
};





const PublicProductDetailPage = ({ slug: slugProp = '' } = {}) => {
  const { slug: slugParam = '' } = useParams();
  const slug = slugProp || slugParam;
  const studioProducts = useStorefrontProducts();
  const { t, region, isInternational } = useTranslate();
  const { localFor } = useLocalPrice();
  const visibleProducts = studioProducts.filter(isProductVisibleInStorefront);
  const catalog = getPublicFragranceCatalog(visibleProducts);
  const product = findPublicFragrance(slug, visibleProducts);
  // The product's own words, in the language of the shop being read. Per field: a bottle with an
  // English description but no English notes shows both rather than hiding the half that is done.
  // Declared AFTER `product` — putting it above threw "Cannot access before initialization" and killed
  // the whole page while the build stayed green.
  const copy = productCopyFor(product, region);
  const sceneLines = sceneLinesFor(product?.slug, copy.description);
  const Opening = sceneLines ? DESIGNED_OPENINGS[product.slug] : null;
  const hasOpening = Boolean(Opening);
  const productsLoading = Boolean(studioProducts.loading);
  const { story: supabaseStory, loading: storyLoading } = useProductStory(slug);
  const { addItem, items: cartItems } = useCart();
  const navigate = useNavigate();
  const [lastAddedSlug, setLastAddedSlug] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [showStickyBar, setShowStickyBar] = useState(false);
  // The main add button, held in STATE (a callback ref) rather than a plain ref: the button can mount after
  // the product resolves (prices and stock still arriving), and an effect keyed on the slug then ran once with
  // no button and never watched it — the sticky bar never appeared (buyer walk, 26 Nov 2026).
  const [addBtn, setAddBtn] = useState(null);
  const revealRef = useScrollReveal();

  // Below every useState it reads and above every early return: useOverseasPrice is a HOOK, so it cannot
  // sit after a conditional return, and selectedVariantId is a const, so it cannot be read before its own
  // declaration. Putting this block above the state threw "Cannot access 'selectedVariantId' before
  // initialization" and killed the page — with the build still green, for the second time.
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  // Default to the bottle the headline price belongs to, not whichever variant happens to be first —
  // otherwise the page can open quoting Rp 129.000 above a button that charges Rp 310.000.
  const selectedVariant = variants.find((v) => (v.id || v.size) === selectedVariantId) || getPrimaryVariant(variants) || null;
  // useOverseasPrice, not useExportPrice: the second hands the export price to the Indonesian shop too.
  const exportPrice = useOverseasPrice(product, selectedVariant);
  // The English shop's quote block has a bottle count ("3 bottles · US$285 … total US$395"), and the button
  // added ONE (visitor audit, 13 Nov 2026): the buyer believed they had ordered three. The count chosen there
  // is what goes in the cart, and the button says so. The Indonesian shop has no such count.
  const { bottles: chosenBottles } = useShippingDestination();
  const stockOfVariant = Math.floor(Number(selectedVariant?.stock));
  const addCount = isInternational
    ? Math.min(Math.max(1, Math.round(Number(chosenBottles) || 1)), Number.isFinite(stockOfVariant) && stockOfVariant > 0 ? stockOfVariant : Infinity)
    : 1;

  // Reveal a compact sticky buy-bar once the main add-to-cart button scrolls out of view.
  useEffect(() => {
    const target = addBtn;
    if (!target) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      // On a designed page the button starts far below its opening, which has a buy button of its own: the bar
      // waits until the main one has gone by ABOVE, instead of lying over the films.
      { rootMargin: hasOpening ? '0px 0px 200000px 0px' : '0px 0px -80px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [addBtn, hasOpening]);

  if (!product) {
    // Don't 404 while the catalog is still loading (cold cache / shared deep link):
    // wait for the async fetch before deciding the product doesn't exist.
    if (productsLoading) {
      return (
        <>
          <div className="solivagant-editorial-home">
            <PublicHeader />
            <main
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="grid min-h-[60vh] place-items-center px-6 py-12"
            >
              <p className="ng-mono m-0 text-ng-ash">{t('pdp.loading')}</p>
            </main>
            <StorefrontFooter />
          </div>
        </>
      );
    }
    // A failed fetch is not a missing perfume. The public catalogue is never cached on a buyer's device, so
    // a timed-out request falls back to an EMPTY list — and this used to answer it with "page not found",
    // noindex included, for a perfume that is on sale.
    if (studioProducts.stale) {
      return (
        <div className="solivagant-editorial-home">
          <PublicHeader />
          <main className="grid min-h-[60vh] place-items-center px-6 py-12">
            <div className="flex w-[min(560px,92vw)] flex-col gap-6">
              <h1 className="ng-display text-[36px] md:text-[44px]">{t('pdp.loadFailedTitle')}</h1>
              <StaleCatalogNotice stale body={t('pdp.loadFailed')} />
            </div>
          </main>
          <StorefrontFooter />
        </div>
      );
    }
    // /catalog/j-adore-la-vanille — the perfume's own name — is soli-extended-j-adore-la-vanille; a slip of a
    // letter is the same perfume. Only an address that can mean one perfume is followed (utils/nearestSlug.js).
    const near = nearestSlug(slug, visibleProducts.map((item) => item.slug));
    if (near && near !== slug) return <Navigate to={`/catalog/${near}`} replace />;
    // Shown in place, not by moving to /not-found: the buyer keeps the address they typed and can see the typo
    // (third visitor audit, 13 Nov 2026).
    return <NotFoundPage />;
  }

  // Pick the selected size variant (default the first), so desktop buyers can choose size and are
  // charged that variant's price — matching mobile, instead of always the product default.
  const selectedPrice = Number(selectedVariant?.priceNumber || product.priceNumber || 0);
  const selectedSize = selectedVariant?.size || product.size;
  const selectedVariantKey = selectedVariant?.id || selectedVariant?.size || '';
  const selectedPriceLabel = selectedPrice > 0 ? formatRupiah(selectedPrice) : product.price;
  // Public variants carry `availability` ('Available'|'Inquire'), not a raw stock count — use it so we
  // don't expose exact inventory. Fall back to the product-level publicStatus when there are no variants.
  const selectedAvailable = selectedVariant ? selectedVariant.availability === 'Available' : product.publicStatus === 'Available';
  const soldOut = !selectedAvailable;
  const scarcity = soldOut ? '' : getScarcityLabel(selectedVariant?.stock, t, { unit: isDiscoverySet(product) ? 'set' : 'bottle' });
  // "Batch 03 · 40 botol" beside the stock line, only when Studio holds it (brief P2-6).
  const batch = batchParts(product);
  const batchLine = [batch.name, batch.size ? t('pdp.batchSize', { count: batch.size }) : ''].filter(Boolean).join(' · ');
  // Every bottle of this size is already in the basket (seventh visitor audit, 13 Nov 2026: the button
  // went back to "Tambah ke keranjang" beside "Tersisa 2 botol" with both in the cart, and a press said
  // nothing changed). Said on the button, which stays focusable and points to the cart.
  const thisCartSlug = `${product.slug}-${selectedVariant?.id || selectedSize}`;
  const inCartQty = (cartItems || []).filter((item) => item.slug === thisCartSlug).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const variantStockCap = Number(selectedVariant?.stock);
  const allInCart = !soldOut && Number.isFinite(variantStockCap) && variantStockCap > 0 && inCartQty >= variantStockCap;

  const handleAddToCart = () => {
    if (allInCart) {
      navigate('/cart');
      return;
    }
    if (soldOut) {
      toast.error(t('catalog.outOfStockToast', { name: plainName(product.name) }));
      return;
    }
    const variantStock = Number(selectedVariant?.stock);
    const added = addItem({
      ...product,
      cartSlug: `${product.slug}-${selectedVariant?.id || selectedSize}`,
      variantId: selectedVariant?.id || '',
      size: selectedSize,
      price: selectedPriceLabel,
      priceNumber: selectedPrice,
      // The size's own stock, not the product's total across sizes, is the cap for this line.
      ...(Number.isFinite(variantStock) && variantStock > 0 ? { maxStock: variantStock } : {}),
    }, addCount);
    if (added === 0) {
      toast.info(t('cart.stockAllIn', { name: plainName(product.name) }), { position: 'top-center' });
      return;
    }
    setLastAddedSlug(product.slug);
    toast.success(t('pdp.addedToast', { name: `${plainName(product.name)} (${selectedSize})${added > 1 ? ` ×${added}` : ''}` }), {
      description: t('pdp.cartUpdated'),
      action: { label: t('pdp.viewCart'), onClick: () => navigate('/cart') },
      // Top, not the default bottom: on a phone the gift prompt this add opens is a bottom sheet, and a
      // toast at the bottom lands on its buttons. See oneAnnouncement.selfcheck.
      position: 'top-center',
    });
    window.setTimeout(() => {
      setLastAddedSlug((current) => (current === product.slug ? '' : current));
    }, 1800);
  };

  // Audit, 19 Nov 2026. A set page lists the perfumes in the box (from Dekito's own description); a perfume
  // page's "you may also like" offers perfumes, not sets.
  const isSet = isDiscoverySet(product);
  const inTheSet = setContents(product, catalog);
  const related = relatedFor(product, isSet ? catalog : catalog.filter((item) => !isDiscoverySet(item)));
  const named = splitScriptName(product.name);
  // The immersive story is a long editorial narrative — a letter, not UI copy. The English shop gets it
  // only when an ENGLISH one exists; it never falls back to the Indonesian, because a full-screen
  // Javanese letter is a whole page in a language the reader did not pick, and worse than the ordinary
  // product page, whose description and notes do have English text.
  //
  // The story written in Studio is Indonesian by construction — the editor has one set of fields — so it
  // is only ever offered to the Indonesian shop. The English side reads the file pair, where a story that
  // has no English twin simply answers null.
  const productStory = isInternational
    ? getProductStory(slug, region)
    : (supabaseStory || getProductStory(slug, region));

  if (storyLoading) {
    return (
      <>
        <div className="solivagant-editorial-home">
          <PublicHeader />
          <main role="status" aria-live="polite" aria-busy="true" className="grid min-h-[60vh] place-items-center">
            <p className="ng-mono m-0 text-ng-ash">{t('pdp.loading')}</p>
          </main>
          <StorefrontFooter />
        </div>
      </>
    );
  }

  const siteOrigin = getSiteOrigin();
  const canonicalUrl = shopCanonicalUrl(`/catalog/${product.slug}`, region, siteOrigin);
  const shareImage = toAbsoluteUrl(product.imageUrl || product.images?.[0] || DEFAULT_SHARE_IMAGE, siteOrigin);
  // The product's own description, as the prerendered page has it — this tag replaces that one
  // (prerenderedHead.js), and the notes list it used to carry made a poorer search snippet.
  // Search results and link previews get the Latin name: "Ayang-ayang (ꦲꦪꦤ꧀ꦒ꧀\u200bꦲꦪꦤ꧀ꦒ꧀) - SOLIVAGANT" carried a
  // zero-width space into Google and WhatsApp (26 Dec 2026). The page's own heading keeps the script.
  const pageName = plainName(product.name);
  const metaDescription = productMetaDescription(pageName, copy.description || product.subtitle || product.story);
  // The price the reader is shown, in its own currency: the English shop said IDR here beside a US$ page.
  const priceMeta = exportPrice ? { amount: usdPriceFor(exportPrice), currency: 'USD' }
    : product.priceNumber > 0 ? { amount: product.priceNumber, currency: 'IDR' } : null;
  const productJsonLd = buildProductJsonLd(product, {
    origin: siteOrigin,
    canonicalUrl,
    // The English shop states its OWN price to Google. exportPrice is the overseas tier in rupiah and
    // usdPriceFor is the shop's own rounding, so the structured data carries the same US$ figure the
    // buyer is reading — not the Rp this used to emit to every visitor on earth.
    offer: exportPrice ? { currency: 'USD', price: usdPriceFor(exportPrice) } : null,
    description: copy.description,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: t('pdp.home'), path: '/home' },
    { name: t('pdp.collection'), path: '/catalog' },
    { name: product.name, path: `/catalog/${product.slug}` },
  ], siteOrigin, shopPrefixForRegion(region));

  // Said the same way on the main button and on a designed page's opening.
  const buyLabel = soldOut ? (
    <>{t('pdp.soldOut')}</>
  ) : allInCart ? (
    <><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t('pdp.allInCart')}</>
  ) : lastAddedSlug === product.slug ? (
    <><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t('pdp.inCart')}</>
  ) : (
    <><ShoppingBag className="h-4 w-4" aria-hidden="true" /> {addCount > 1 && exportPrice
      ? t('pdp.addManyToCartWithPrice', { count: addCount, price: `US$${usdPriceFor(exportPrice) * addCount}` })
      : (isInternational && !exportPrice ? t('pdp.addToCart') : t('pdp.addToCartWithPrice', { price: quotedInternationalPrice(exportPrice, selectedPriceLabel).replace(/ /g, '\u00a0') }))}</>
  );
  const NameTag = hasOpening ? 'h2' : 'h1';

  return (
    <>
      <Helmet>
        <title>{productPageTitle(pageName, product.category, region === 'en')}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="product" />
        <meta property="og:site_name" content="SOLIVAGANT" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={`${pageName} - SOLIVAGANT`} />
        <meta property="og:description" content={metaDescription} />
        {shareImage ? <meta property="og:image" content={shareImage} /> : null}
        {shareImage ? <meta property="og:image:alt" content={pageName} /> : null}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${pageName} - SOLIVAGANT`} />
        <meta name="twitter:description" content={metaDescription} />
        {shareImage ? <meta name="twitter:image" content={shareImage} /> : null}
        {priceMeta ? <meta property="product:price:amount" content={String(priceMeta.amount)} /> : null}
        {priceMeta ? <meta property="product:price:currency" content={priceMeta.currency} /> : null}
        {productJsonLd ? <script type="application/ld+json">{JSON.stringify(productJsonLd)}</script> : null}
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
      </Helmet>

      <div className="solivagant-editorial-home" ref={revealRef}>
        <StaleCatalogNotice stale={studioProducts.stale} className="mx-auto mt-4 w-[min(1180px,92vw)]" />
        <ScrollProgress />
        <PublicHeader />
        {/* Only the page content is the main landmark; header and footer sit beside it (fresh buyer audit, 15 Nov 2026). */}
        <main id="main-content">
          {Opening ? (
            <Suspense fallback={<div className="min-h-[100svh]" aria-hidden="true" />}>
              <Opening
                name={named.name}
                tagline={taglineFor(product, region)}
                facts={[isInternational ? (exportPrice ? quotedInternationalPrice(exportPrice, selectedPriceLabel) : t('price.onRequest')) : selectedPriceLabel, selectedSize, scarcity].filter(Boolean).join(' · ')}
                lines={sceneLines}
              >
                <button type="button" className="ng-btn ng-btn--lg ng-btn--block" onClick={() => handleAddToCart()} disabled={soldOut}>{buyLabel}</button>
              </Opening>
            </Suspense>
          ) : null}
          <div className={hasOpening ? 'mk-day' : undefined}>

          <section className="ng-section !pt-10">
            <div className="ng-container flex flex-col gap-10">
              <nav className="ng-mono flex flex-wrap items-center gap-3 text-ng-ash" aria-label={t('a11y.breadcrumb')}>
                <Link to="/catalog" className="ng-link">{t('pdp.collection')}</Link>
                <span aria-hidden="true">/</span>
                <span className="text-ng-bone">{named.name}</span>
              </nav>

              {/* grid-cols-1 (= minmax(0,1fr)) and min-w-0: with no column template on a phone the column grew to
                  its widest child — Wongka's seven-thumbnail strip, a 56px title — and the page ran 444-516px
                  wide on a 390px screen, cutting off the description and "Tambah ke keranjang" (third visitor
                  audit, 13 Nov 2026). */}
              <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-2 md:gap-[72px]">
                <div className="relative min-w-0">
                  {/* Every photo the product has, with zoom — the gallery the phone page always had and the
                      desktop page never showed. One page for both now, so both get it. */}
                  <ProductGallery product={product} visualClassName="aspect-[4/5]" imageFit="cover" priority />
                  {named.script ? (
                    <span className="ng-script-mark pointer-events-none absolute left-6 top-5 text-[96px] md:text-[120px]" aria-hidden="true">{named.script}</span>
                  ) : null}
                </div>

                <div className="ng-pdp__info flex min-w-0 flex-col gap-7">
                  <p className="ng-mono m-0 text-ng-ember">{cardLabels(product).join(' · ')}</p>
                  <div>
                    <NameTag className="ng-display text-[clamp(38px,12vw,56px)] font-normal [overflow-wrap:anywhere] md:text-[clamp(56px,6.5vw,88px)]">{named.name}</NameTag>
                    {named.script ? <p className="m-0 mt-2.5 font-ng-java text-[28px] text-ng-ash">{named.script}</p> : null}
                    {taglineFor(product, region) ? <p className="m-0 mt-3 text-[17px] leading-snug text-ng-sand">{taglineFor(product, region)}</p> : null}
                    {isReserveProduct(product) ? <p className="m-0 mt-2 text-[14px] leading-snug text-ng-ash">{t('pdp.priveNote')}</p> : null}
                  </div>

                  <div className="flex flex-col gap-3 border-y border-ng-bone/15 py-5">
                    {/* One price, for the shop being read. In the English shop the Indonesian price and the
                        member/tier line are not shown at all: three prices on one screen left the reader to guess
                        which was theirs, which is what Dekito saw on a phone. */}
                    {exportPrice ? (
                      <InternationalPrice price={exportPrice} canOrder={!soldOut} size={selectedSize} stock={Number.isFinite(stockOfVariant) ? stockOfVariant : null} shippingNote={!isDiscoverySet(product)} />
                    ) : isInternational ? (
                      // No export price for this bottle: the English shop never shows the rupiah price instead.
                      <p className="m-0 font-ng-display text-[40px] leading-none">{t('price.onRequest')}</p>
                    ) : (
                      <>
                        <p className="m-0 font-ng-display text-[40px] leading-none">{product.price}</p>
                        <PriceNote product={product} variant={selectedVariant} />
                      </>
                    )}
                    {scarcity ? <p className="ng-mono m-0 text-ng-ember">{scarcity}</p> : null}
                    {batchLine ? <p className="ng-mono m-0 text-ng-dust">{batchLine}</p> : null}
                  </div>

                  {/* The written description carries blank lines the author typed; a bare {story} collapsed
                      them into one run-on block, the same way bespoke briefs used to render. */}
                  {/* A designed opening has just told these same words, one line at a time. */}
                  {hasOpening ? null : (
                    <div className="ng-prose text-base leading-[1.7] text-ng-sand">
                      <BriefText text={copy.description} />
                    </div>
                  )}

                  {variants.length > 1 ? (
                    <div className="flex flex-col gap-2">
                      <label className="ng-mono text-ng-dust" htmlFor="pdp-variant-select">{t('pdp.size')}</label>
                      <select
                        id="pdp-variant-select"
                        value={selectedVariantKey}
                        onChange={(event) => setSelectedVariantId(event.target.value)}
                        className="ng-field"
                      >
                        {variants.map((v) => {
                          const key = v.id || v.size;
                          return (
                            <option key={key} value={key}>
                              {v.size} — {formatRupiah(v.priceNumber)}{v.availability !== 'Available' ? t('pdp.soldOutOption') : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-3.5">
                    {/* Both shops add to the cart since 2026-10-06. The English cart prices the basket in dollars,
                        asks for the destination and hands the order to WhatsApp; it never reaches the domestic
                        checkout. The gate that hid this button in the English shop from 18 Sep to 6 Oct is gone
                        with the reason for it. */}
                    {/* Sold out: no gift offer, no shipping quote, no overseas enquiry for a bottle that cannot be
                        bought — and a way to hear when it is back instead (visitor audit, 13 Nov 2026: Sudra offered
                        a free vial and a "US$95 to my country?" draft beside a disabled button). */}
                    {/* A discovery set is not a bottle and earns no vial (18 Nov 2026). */}
                    {soldOut || isDiscoverySet(product) ? null : <FreeVialNote products={studioProducts} />}
                    <button ref={setAddBtn} type="button" className="ng-btn ng-btn--lg ng-btn--block" onClick={() => handleAddToCart()} disabled={soldOut}>
                      {buyLabel}
                    </button>
                    {soldOut ? (
                      <AskAtelierButton labelKey={isSet ? 'pdp.restockAskSet' : 'pdp.restockAsk'} draftKey="pdp.restockDraft" draftVars={{ name: `${plainName(product.name)} (${selectedSize})` }} className="w-full" />
                    ) : isInternational ? (
                      <OverseasInquiryButton product={product} variant={selectedVariant} size={selectedSize} price={selectedPriceLabel} />
                    ) : (
                      // One currency per shop (Dekito's brief, 14 Nov 2026): the Indonesian page names no dollar
                      // figure, it points to the international version of this same perfume. A plain link —
                      // /en lives under the other router's basename.
                      <p className="m-0 text-sm text-ng-dust">
                        {t('pdp.shipAbroad')}{' '}
                        {/* WhatsApp since 18 Nov 2026: a link from Indonesia to /en comes straight back (middleware.js). */}
                        <AbroadAskLink labelKey="pdp.askAbroad" draftKey="pdp.abroadDraft" vars={{ name: plainName(product.name) }} className="ng-link inline-flex min-h-[44px] items-center" />
                      </p>
                    )}
                    <ShareProductButton product={product} asSet={isSet} />
                  </div>

                  {/* Under the buy button for the reason written out on the phone page: the form stood between
                      the price and the first word about the perfume. */}
                  {/* A set abroad rides in a bottle's parcel (utils/discoverySet.js): said instead of a quote. */}
                  {exportPrice && !soldOut && isDiscoverySet(product) ? (
                    <p className="m-0 border-l-2 border-ng-ember pl-3 text-sm font-semibold leading-relaxed text-ng-bone">{t('pdp.setAbroad')}</p>
                  ) : null}
                  {exportPrice && !soldOut && !isDiscoverySet(product) ? (
                    <InternationalShippingQuote product={product} variant={selectedVariant} />
                  ) : null}
                  {/* Customs and reviewers read this, not shoppers: a US shipment was held over the word
                      oud. Shown only where the page is quoting internationally. */}
                  {exportPrice ? <p className="pdp-synthetic-accords m-0 max-w-[70ch] text-xs leading-relaxed text-ng-dust">{t('pdp.syntheticAccords')}</p> : null}
                </div>
              </div>
            </div>
          </section>

          {/* The story, when there is one, between the buy block and the pyramid: the same frame as every
              other bottle, with the story whole in the middle (Dekito's choice, 2026-11-08). It used to
              REPLACE this page, which left the one perfume with a story shaped like no other. */}
          {productStory ? <ProductStory product={product} story={productStory} /> : null}
          <ProcessGallery images={product.processImages} subject={named.name} />

          <section className="ng-section ng-section--deep" aria-labelledby="pdp-pyramid-heading" data-reveal>
            <div className="ng-container flex flex-col gap-14">
              {/* A set has no pyramid of its own: it has the perfumes in the box, each a link to its page. */}
              {isSet ? (
                <>
                  <h2 id="pdp-pyramid-heading" className="ng-display ng-h2">{t('pdp.setContentsHeading')} <em>{t('pdp.setContentsHeadingEm')}</em></h2>
                  {/* Nineteen cards is five screens on a phone: past six, the box is a plain list of names. */}
                  {inTheSet.length > 6 ? (
                    <ul className="m-0 grid list-none grid-cols-2 gap-x-6 p-0 md:grid-cols-4">
                      {inTheSet.map((item) => (
                        <li key={item.slug} className="border-b border-ng-bone/15">
                          <Link to={`/catalog/${item.slug}`} className="flex min-h-[52px] flex-col justify-center py-2">
                            <span className="font-ng-display text-[22px] leading-tight">{splitScriptName(item.name).name}</span>
                            <span className="ng-mono text-ng-ash">{item.category}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : inTheSet.length ? (
                    <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-10 p-0 md:grid-cols-5 md:gap-6">
                      {inTheSet.map((item) => (
                        <li key={item.slug}>
                          <Link to={`/catalog/${item.slug}`} className="ng-card">
                            <ProductVisual product={item} className="aspect-[4/5] w-full" imageFit="cover" label={false} sizes="(max-width: 767px) 50vw, 240px" />
                            <span className="ng-mono text-ng-ash">{item.category}</span>
                            <span className="font-ng-display text-[24px] leading-none md:text-[26px]">{splitScriptName(item.name).name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : (
                <>
                  <h2 id="pdp-pyramid-heading" className="ng-display ng-h2">{t('pdp.ngPyramidHeading')} <em>{t('pdp.ngPyramidHeadingEm')}</em></h2>
                  <ScentPyramid product={{ ...product, ...copy }} />
                </>
              )}

              <div className="flex flex-col gap-4">
                <p className="ng-mono m-0 text-ng-ash">{t('pdp.ngDetails')}</p>
                <ul className="ng-tags">
                  {/* The scent's character in Dekito's words ("Rose honey"), where he gave one. */}
                  {characterFor(product, region) ? <li>{characterFor(product, region)}</li> : null}
                  {/* Typed in Indonesian in Studio, with no English field: the English shop shows none rather than "TENANG". */}
                  {isPlaceholderMood(product.mood) || isInternational ? null : <li>{product.mood}</li>}
                  {/* Not on a discovery set: these are the catalogue's defaults there, not facts about the set. */}
                  {product.concentration && !isDiscoverySet(product) ? <li>{product.concentration}</li> : null}
                  {product.intensity && !isDiscoverySet(product) ? <li>{t('pdp.intensity', { level: product.intensity.toLowerCase() })}</li> : null}
                  {(product.sizeVariants || []).length ? <li>{(product.sizeVariants || []).map((v) => (isSet ? setSizeLabel(v.size, isInternational) : v.size)).join(' / ')}</li> : null}
                  {/* Shown only once the atelier has stated it. A fragrance database records a launch year
                      for everything it lists, and an absent year is answered honestly rather than guessed —
                      created_at is right there and means something else entirely. */}
                  {product.launchYear ? <li>{t('pdp.released', { year: product.launchYear })}</li> : null}
                </ul>
              </div>

              {/* The catalogue filter promises this bottle suits a moment; the product page has to
                  say the same thing, or a customer arriving from search never sees the claim. */}
              {describeWear(product.wear, t).length ? (
                <div className="flex flex-col gap-4">
                  <p className="ng-mono m-0 text-ng-ash">{t('pdp.wearFor')}</p>
                  <ul className="ng-tags">
                    {describeWear(product.wear, t).map((label) => <li key={label}>{label}</li>)}
                  </ul>
                </div>
              ) : null}

              {product.materialHighlights?.length ? (
                <div className="flex flex-col gap-4">
                  <p className="ng-mono m-0 text-ng-ash">{t('pdp.rawMaterials')}</p>
                  <ul className="ng-tags">
                    {product.materialHighlights.map((m) => <li key={m}>{m}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>

          {/* The story, before the other bottles. Someone still deciding about THIS perfume is better
              served by what was written about it than by four alternatives. */}
          <div className="ng-section empty:hidden">
            <ProductStoryLink product={product} className="ng-container" />
          </div>
          <ProductReviews product={product} />
          <ProductTestimonials product={product} />
          <BuyerAnswers />

          {related.length ? (
            <section className="ng-section" aria-labelledby="pdp-related-heading" data-reveal>
              <div className="ng-container flex flex-col gap-10">
                <div className="flex flex-col gap-3.5">
                  <p className="ng-mono m-0 text-ng-ash">{t('pdp.youMayLike')}</p>
                  <h2 id="pdp-related-heading" className="ng-display text-[44px] md:text-[56px]">{t('pdp.youMayLikeSub')}</h2>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
                  {related.map((item) => (
                    <Link key={item.slug} to={`/catalog/${item.slug}`} className="ng-card">
                      <ProductVisual product={item} className="aspect-[4/5] w-full" imageFit="cover" label={false} sizes="(max-width: 767px) 50vw, 320px" />
                      <span className="ng-mono text-ng-ash">{item.category}</span>
                      <span className="font-ng-display text-[26px] leading-none md:text-[28px]">{splitScriptName(item.name).name}</span>
                      <span className="flex flex-col gap-1 text-[15px]">
                        <CardPrice product={item} />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          </div>
        </main>
        <StorefrontFooter />
      </div>

      {/* Sticky buy-bar — appears after the main CTA scrolls away. On a phone it is the buy button. */}
      <div className={`ng-buybar${showStickyBar ? ' is-visible' : ''}`} aria-hidden={!showStickyBar}>
        <div className="ng-buybar__inner">
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden h-14 w-11 shrink-0 sm:block">
              <ProductVisual product={product} className="h-full w-full" imageFit="cover" label={false} soldOut={false} sizes="44px" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              {/* Two lines before an ellipsis: "Maskuma..." did not say which perfume the bar was for (fresh audit). */}
              {/* Whole words only (buyer walk, 26 Nov 2026: "Maskumam / bang" — break-words split a long name in
                  the middle). The button below takes less room on a phone so the name keeps its words. */}
              <span className="line-clamp-2 font-ng-display text-lg leading-tight [overflow-wrap:normal] sm:text-xl">{named.name}</span>
              {/* The dollar, for the same reason the headline shows it — see the note at the top of
                  InternationalPrice.jsx. The rupiah of an export price is Dekito's book figure, not the
                  amount the buyer is asked to send. */}
              {/* The buyer's own money first, like the price above it (11 Dec 2026): "≈ AED 312 · US$85". */}
              <span className="text-sm text-ng-dust">{isInternational && !exportPrice ? t('price.onRequest') : [exportPrice && localFor(usdPriceFor(exportPrice)) ? `≈ ${localFor(usdPriceFor(exportPrice))}` : '', quotedInternationalPrice(exportPrice, selectedPriceLabel)].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
          {/* The sticky bar is a second add-to-cart, in both shops. From 18 Sep to 6 Oct 2026 it carried
              a WhatsApp order in the English shop instead; the order lives in the English cart now. */}
          <button
            type="button"
            className="ng-btn shrink-0"
            onClick={() => handleAddToCart()}
            tabIndex={showStickyBar ? 0 : -1}
            disabled={soldOut}
          >
            {soldOut ? (
              <>{t('pdp.soldOut')}</>
            ) : lastAddedSlug === product.slug ? (
              <><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t('pdp.inCart')}</>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {/* "+ Keranjang" on a phone, the full words from 640px: the long label left the name a third of the bar. */}
                <span className="sm:hidden">{t('catalog.quickAdd')}</span>
                <span className="hidden sm:inline">{t('pdp.addToCart')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default PublicProductDetailPage;
