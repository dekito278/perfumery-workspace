import CardPrice from '@/components/storefront/CardPrice.jsx';
import StaleCatalogNotice from '@/components/storefront/StaleCatalogNotice.jsx';
import { useTranslate } from '@/hooks/useTranslate.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import ProductVisual from '@/components/storefront/ProductVisual.jsx';
import DotList from '@/components/storefront/DotList.jsx';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import WhyBuyDirect from '@/components/storefront/WhyBuyDirect.jsx';
import PerfumeWorlds from '@/components/storefront/PerfumeWorlds.jsx';
import HomeReviews from '@/components/storefront/HomeReviews.jsx';
import { buildWhatsAppCheckoutUrl } from '@/services/cartService.js';
import ScrollProgress from '@/components/storefront/ScrollProgress.jsx';
import { getPublicFragranceCatalog } from '@/data/publicStorefront.js';
import { useStorefrontProducts } from '@/hooks/useStorefrontProducts.js';
import { shortNoteList } from '@/utils/shortNoteList.js';
import { taglineFor } from '@/data/perfumeTaglines.js';
import { CURATED_LIMIT_DESKTOP, orderForAbroad, perfumeCountOf, pickCuratedProducts, pickHomeShelf } from '@/utils/curatedProducts.js';
import { useTierPrices } from '@/hooks/useStorefrontProducts.js';
import { tierPricesForLine } from '@/utils/tierPrice.js';
import { internationalPriceFor } from '@/utils/shippingRegion.js';
import { getPrimaryVariant } from '@/services/productCatalogService.js';
import { useScrollReveal } from '@/hooks/useScrollReveal.js';
import { useSiteImages } from '@/hooks/useSiteImages.js';
import { PHONE_HERO_WIDTHS } from '@/utils/siteImageMap.js';
import { isProductVisibleInStorefront } from '@/services/productCatalogService.js';
import { getPublishedJournalPosts, getJournalPublicPath } from '@/services/journalPostsSupabaseService.js';
import { DEFAULT_SHARE_IMAGE, buildOrganizationJsonLd, buildWebSiteJsonLd, getSiteOrigin, shopCanonicalUrl, toAbsoluteUrl } from '@/utils/seo.js';
import { getOptimizedStorageImageUrl as img, getStorageImageSrcSet as srcSet } from '@/utils/storageImage.js';
import { articleExcerpt } from '@/utils/articleExcerpt.js';
import { splitScriptName } from '@/utils/scriptName.js';
import { productCopyFor } from '@/utils/productCopy.js';

// The bundled photo behind the hero and the collaboration block when Studio has none set: a 900 px copy for
// phones beside the 1800 px original (seventh visitor audit, 13 Nov 2026: 303 KB on a 390 px screen).
const FALLBACK_LIBRARY_SRCSET = '/brand/home/raw-material-library-900.jpg 900w, /brand/home/raw-material-library.jpg 1800w';

// A phone is ~390 CSS px, so sizes="100vw" on a 3x screen asks for ~1170 and the full list answers 1600.
// The phone home this page replaced (2026-10-31) capped its hero at 900 and its second full-bleed image
// at 750; those stay the ceilings, so one responsive home is never heavier on a phone than the old one.
const PHONE_COLLAB_WIDTHS = [480, 600, 750];
// A mood tile is half a phone wide or 320px on a desktop: 600 covers both on a sharp screen.
const MOOD_TILE_WIDTHS = [320, 480, 600];

// `family` is the perfumery family and stays as it is in both languages — Fresh, Gourmand, Woody, Floral
// are the same words on an Indonesian shelf. `filter` is the real catalog category used in the link (the
// catalog has no "Fresh" category — those scents live under "Aquatic"). Only the mood name and the
// description are copy.
// Each mood shows a Studio photo once Dekito sets one (Studio → Foto situs); until then a still from one of
// our own perfume films, so the four tiles are never empty colour blocks (29 Dec 2026).
const moodCategories = [
  { nameKey: 'mood.fresh.name', family: 'Fresh', filter: 'fresh', shortKey: 'mood.fresh.short', siteImageKey: 'mood-fresh', still: 'jata-bhumi/j/060' },
  { nameKey: 'mood.gourmand.name', family: 'Gourmand', filter: 'gourmand', shortKey: 'mood.gourmand.short', siteImageKey: 'mood-gourmand', still: 'vanille-planifolia/j/100' },
  { nameKey: 'mood.woody.name', family: 'Woody', filter: 'woody', shortKey: 'mood.woody.short', siteImageKey: 'mood-woody', still: 'aquilaria-tuberosa/j/080' },
  { nameKey: 'mood.floral.name', family: 'Floral', filter: 'floral', shortKey: 'mood.floral.short', siteImageKey: 'mood-floral', still: 'la-rose/j/100' },
];

const getArticleExcerpt = (article) => articleExcerpt(article, 160);

// Three, like the catalogue row. A fourth turns a scent into a spec sheet.
const HOME_CARD_NOTE_LIMIT = 3;

// The first paragraph of the description, for the featured bottle. The whole story belongs on the
// product page; the home page only has to make someone want to open it.
const firstParagraph = (text) => String(text || '').split(/\n\s*\n/)[0].trim();

// What a card says it smells of: the tagline, else three notes — the catalogue card's own rule, so one bottle
// reads the same on Home and in the catalogue (audit loop, 31 Dec 2026: notes here, tagline there).
const cardLine = (product, region) => taglineFor(product, region) || shortNoteList(productCopyFor(product, region).notes, HOME_CARD_NOTE_LIMIT);
const familyLine = (product) => [product.category, product.limited && product.category !== 'Limited' ? 'Limited' : null]
  .filter(Boolean)
  .join(' · ');

const HomePage = () => {
  const fetchedProducts = useStorefrontProducts();
  const { t, region, isInternational } = useTranslate();
  // Same reason as CatalogPage: the bundled seed is six perfumes this shop does not sell, and showing
  // them during an outage put phantom stock on the front page.
  const catalogProducts = fetchedProducts;
  const { images: siteImages, loading: siteImagesLoading } = useSiteImages();
  const [publishedArticles, setPublishedArticles] = useState([]);
  const revealRef = useScrollReveal();

  const visibleProducts = useMemo(
    () => catalogProducts.filter(isProductVisibleInStorefront),
    [catalogProducts]
  );
  const publicCatalog = useMemo(() => getPublicFragranceCatalog(visibleProducts), [visibleProducts]);
  const { index: tierIndex } = useTierPrices();
  // Abroad: in stock first, then the gentlest export price first (foreign-buyer audit, 18 Nov 2026). The
  // same curated perfumes; only the order changes, and only in the English shop.
  const exportPriceOf = useCallback((product) => {
    const variant = getPrimaryVariant(Array.isArray(product?.variants) ? product.variants : []);
    return internationalPriceFor({
      tierPrices: tierPricesForLine(tierIndex, product.slug, variant?.id || ''),
      linePrice: Number(variant?.retailPriceNumber ?? variant?.priceNumber ?? product?.retailPriceNumber ?? product?.priceNumber ?? 0),
    });
  }, [tierIndex]);
  const collectionProducts = useMemo(() => {
    const curated = pickCuratedProducts(publicCatalog, CURATED_LIMIT_DESKTOP);
    if (!isInternational) return curated;
    return orderForAbroad(curated, exportPriceOf);
  }, [publicCatalog, isInternational, exportPriceOf]);
  // What the home shows (Dekito, 26 Nov 2026): bottles with a real photograph — one featured, eight in a
  // grid, his flagged perfumes first. A label card stays in the catalogue. See pickHomeShelf.
  const { featured, grid: shelf } = useMemo(() => pickHomeShelf({
    curated: collectionProducts,
    catalog: publicCatalog,
    order: isInternational ? (list) => orderForAbroad(list, exportPriceOf) : (list) => list,
  }), [collectionProducts, publicCatalog, isInternational, exportPriceOf]);
  const perfumeCount = perfumeCountOf(publicCatalog);
  const featuredName = featured ? splitScriptName(featured.name) : null;

  // Journal articles
  useEffect(() => {
    let active = true;
    getPublishedJournalPosts()
      // Material notes only: the section is headed "catatan bahan" and numbers each card "Bahan 01" — an
      // experience story there was misnamed (audit loop, 31 Dec 2026).
      .then((posts) => { if (active) setPublishedArticles(posts.filter((post) => post.category === 'material_note').slice(0, 3)); })
      .catch(() => { if (active) setPublishedArticles([]); });
    return () => { active = false; };
  }, []);

  const siteOrigin = getSiteOrigin();
  const homeCanonical = shopCanonicalUrl('/home', region, siteOrigin);
  const homeShareImage = toAbsoluteUrl(DEFAULT_SHARE_IMAGE, siteOrigin);

  return (
    <>
      <Helmet>
        <title>{t('home.tab')}</title>
        <meta name="description" content={t('home.meta')} />
        <link rel="canonical" href={homeCanonical} />
        <meta property="og:title" content={t('home.tab')} />
        <meta property="og:description" content={t('home.meta')} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="SOLIVAGANT" />
        <meta property="og:url" content={homeCanonical} />
        <meta property="og:image" content={homeShareImage} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t('home.tab')} />
        <meta name="twitter:description" content={t('home.meta')} />
        <meta name="twitter:image" content={homeShareImage} />
        <script type="application/ld+json">{JSON.stringify(buildOrganizationJsonLd(siteOrigin, undefined, region))}</script>
        <script type="application/ld+json">{JSON.stringify(buildWebSiteJsonLd(siteOrigin, region))}</script>
      </Helmet>

      <div className="solivagant-editorial-home" ref={revealRef}>
        <StaleCatalogNotice stale={fetchedProducts.stale} empty={!fetchedProducts.length} className="mx-auto mt-4 w-[min(1180px,92vw)]" />
        <ScrollProgress />
        <PublicHeader />
        {/* Only the page content is the main landmark; header and footer sit beside it (fresh buyer audit, 15 Nov 2026). */}
        <main id="main-content">

          {/* ── Hero ── */}
          <header className="ng-hero">
            {/* No photograph until the upload list settles: the bundled fallback is a different
                picture, so seeding with it flashed the old hero on every first paint. */}
            {siteImagesLoading ? null : (
              <picture>
                <source media="(max-width: 767px)" srcSet={srcSet(siteImages['home-hero'], PHONE_HERO_WIDTHS)} sizes="100vw" />
                <img src={img(siteImages['home-hero'], 1600) || '/brand/home/raw-material-library.jpg'} srcSet={srcSet(siteImages['home-hero']) || FALLBACK_LIBRARY_SRCSET} sizes="100vw" alt="" className="ng-hero__image" />
              </picture>
            )}
            <div className="ng-hero__shade" aria-hidden="true" />
            <div className="ng-ring" aria-hidden="true">
              <svg viewBox="0 0 320 320" className="ng-ring__svg">
                <defs><path id="ng-ring-path" d="M160,160 m-132,0 a132,132 0 1,1 264,0 a132,132 0 1,1 -264,0" /></defs>
                <circle cx="160" cy="160" r="108" fill="none" stroke="rgba(237,230,214,0.18)" strokeWidth="1" />
                <circle cx="160" cy="160" r="4" fill="#D4573A" />
                {/* Once round the circle, fitted to it: written twice it overran the 829 px path in Indonesian
                    and the ring read "DIRDIRAKIT TANGAN" where the start of the second copy met the first
                    (eighth visitor audit, 13 Nov 2026). textLength = 2 x pi x 132. */}
                <text className="ng-ring__text"><textPath href="#ng-ring-path" textLength="829" lengthAdjust="spacing">{t('home.ngRing')}</textPath></text>
              </svg>
            </div>

            <div className="ng-hero__body">
              <p className="ng-eyebrow ng-mono">{t('home.eyebrow')}</p>
              <h1 className="ng-display ng-hero__title">
                {t('home.ngTitle').split('\n').map((line, index) => (
                  index ? <em key={line}><br />{line}</em> : <React.Fragment key={line}>{line}</React.Fragment>
                ))}
              </h1>
              {/* Dekito's own words, signed (11 Dec 2026). The member line and the sign-in button left the hero
                  the same day: a sales line under a signature read as a form. Members are in "Pesan langsung"
                  further down, and the account is in the header. */}
              <p className="ng-lead">{t('home.ngLead')}</p>
              <p className="ng-hero__thanks">
                {t('home.ngThanks')}
                <span className="ng-hero__signature">{t('home.ngSignature')}</span>
              </p>
              <div className="flex flex-wrap items-center gap-3.5">
                <Link to="/catalog" className="ng-btn">
                  {t('home.seeCollection')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {/* Abroad the next question is how it reaches them (30 Nov 2026). */}
                {region === 'en' ? (
                  <Link to="/help" className="ng-btn ng-btn--ghost">{t('home.shippingCta')}</Link>
                ) : null}
              </div>
            </div>
            <p className="ng-hero__scroll ng-mono" aria-hidden="true">
              <span>{t('home.ngScroll')}</span>
              <svg width="14" height="24" viewBox="0 0 14 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M7 1v21M1 16l6 6 6-6" /></svg>
            </p>
          </header>

          {/* ── The first bottle of the curated set, set large ── */}
          {featured ? (
            <section className="ng-section" aria-labelledby="home-featured-title" data-reveal>
              {/* grid-cols-1 on a phone: without a template the one column grew to its widest child and the
                  block ran 11px past a 360px screen, cutting off "Maskumambang" and its price (fourth visitor
                  audit, 13 Nov 2026) — the same fault the product page had (phoneLayout.selfcheck.mjs). */}
              <div className="ng-container grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-[72px]">
                <Link to={`/catalog/${featured.slug}`} className="relative block min-w-0" tabIndex={-1} aria-hidden="true">
                  <ProductVisual product={featured} label={false} imageFit="cover" priority className="aspect-[4/5] w-full" sizes="(max-width: 767px) 100vw, 640px" />
                  {featuredName.script ? (
                    <span className="ng-script-mark absolute left-6 top-5 text-[96px] md:text-[120px]">{featuredName.script}</span>
                  ) : null}
                </Link>
                <div className="flex min-w-0 flex-col gap-7">
                  <p className="ng-mono m-0 text-ng-ember">{t('home.ngFeatNo', { family: familyLine(featured) })}</p>
                  <div>
                    <h2 id="home-featured-title" className="ng-display text-[clamp(38px,12vw,56px)] font-normal [overflow-wrap:anywhere] md:text-[clamp(44px,6.5vw,84px)]">{featuredName.name}</h2>
                    {featuredName.script ? <p className="m-0 mt-2.5 font-ng-java text-[28px] text-ng-ash">{featuredName.script}</p> : null}
                  </div>
                  {/* The product's words in the shop's language: /en/home read "Dari seri Macapat." over an English
                      description that said "From the Macapat series." (2026-11-02). */}
                  {firstParagraph(productCopyFor(featured, region).description) ? (
                    <p className="m-0 max-w-[520px] font-ng-display text-[22px] italic leading-snug text-ng-sand md:text-[26px]">{firstParagraph(productCopyFor(featured, region).description)}</p>
                  ) : null}
                  {/* What it smells of, then one line of facts (11 Dec 2026): the labelled rows "Bahan / Ukuran /
                      Harga" read like a spec sheet, and "Bahan: Green" was not even true. */}
                  <div className="flex flex-col gap-2 border-t border-ng-bone/15 pt-5 text-[15px]">
                    {cardLine(featured, region) ? (
                      <p className="m-0 text-ng-sand">{cardLine(featured, region)}</p>
                    ) : null}
                    <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-ng-dust">
                      {featured.size ? <span>{featured.size} ·</span> : null}
                      <CardPrice product={featured} className="text-ng-bone" />
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3.5">
                    <Link to={`/catalog/${featured.slug}`} className="ng-btn">{t('home.ngFeatCta', { name: featuredName.name })}</Link>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* ── The shelf: bottles, photographed (Dekito, 26 Nov 2026) ──
              It was five names in a table with no picture, and a buyer had to go looking for the catalogue
              to see a single bottle. Now: the bottles themselves, then the way to all of them. */}
          {/* ── Doors into the perfumes with a page of their own design (Dekito, 29 Dec 2026) ── */}
          <PerfumeWorlds products={publicCatalog} />

          <section className="ng-section" aria-labelledby="home-table-title" data-reveal>
            <div className="ng-container flex flex-col gap-12">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="flex flex-col gap-3.5">
                  <p className="ng-mono m-0 text-ng-ash">{perfumeCount ? t('home.ngTableEyebrow', { count: perfumeCount }) : t('home.ngTableEyebrowBare')}</p>
                  <h2 id="home-table-title" className="ng-display ng-h2">{t('home.ngTableTitle')} <em>{t('home.ngTableTitleEm')}</em></h2>
                </div>
                {/* On a phone the same link waits under the eight bottles ("Lihat semua 24 parfum"). */}
                <Link to="/catalog" className="ng-link ng-mono hidden min-h-[44px] items-center gap-3 md:inline-flex">
                  {t('home.seeAll')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              {shelf.length ? (
                <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-10 p-0 md:grid-cols-4 md:gap-x-6">
                  {shelf.map((product) => {
                    const named = splitScriptName(product.name);
                    return (
                      <li key={product.slug || product.id} className="min-w-0">
                        <Link to={`/catalog/${product.slug}`} className="ng-card">
                          <ProductVisual product={product} className="aspect-[4/5] w-full" imageFit="cover" label={false} sizes="(max-width: 767px) 50vw, 300px" />
                          <span className="ng-mono text-ng-ash"><DotList items={familyLine(product)} /></span>
                          <span className="font-ng-display text-[24px] leading-none [overflow-wrap:anywhere] md:text-[28px]">{named.name}</span>
                          {/* What it smells of — the same helper and the same three notes as the catalogue. */}
                          <span className="text-[14px] leading-normal text-ng-dust">{cardLine(product, region)}</span>
                          <span className="mt-auto flex flex-col gap-1 text-[15px]">
                            {(product.price || product.priceNumber) ? <CardPrice product={product} /> : null}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : fetchedProducts.loading ? (
                <span aria-hidden="true" className="editorial-skel block h-40 w-full" />
              ) : !featured ? (
                // "A new collection is being prepared" is a promise; after a failed fetch it was a false one.
                <p className="m-0 text-ng-dust">{t(fetchedProducts.stale ? 'catalog.notLoaded' : 'home.emptyCollection')}</p>
              ) : null}
              {perfumeCount ? (
                <Link to="/catalog" className="ng-btn self-center">
                  {t('home.seeAllCount', { count: perfumeCount })} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </section>

          {/* ── Why buy here — right under the bottles, so the member price and the welcome code are met
              before the long scroll (Dekito, 29 Dec 2026; it sat seventh, around the 8th phone screen) ── */}
          <WhyBuyDirect />

          {/* ── Published buyer reviews, only once there are any ── */}
          <HomeReviews />

          {/* ── Explore by mood — right under the bottles, for a buyer who does not know which yet (26 Nov 2026) ── */}
          <section className="ng-section" aria-labelledby="home-mood-title" data-reveal>
            <div className="ng-container flex flex-col gap-12">
              <div className="flex flex-col gap-3.5">
                <p className="ng-mono m-0 text-ng-ash">{t('home.byMood')}</p>
                <h2 id="home-mood-title" className="ng-display ng-h2">{t('home.ngMoodTitle')} <em>{t('home.ngMoodTitleEm')}</em></h2>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {moodCategories.map((mood) => (
                  <Link key={mood.nameKey} to={`/catalog?family=${mood.filter}`} className="ng-mood">
                    <span className="ng-mood__swatch" data-family={mood.family.toLowerCase()}>
                      {siteImages[mood.siteImageKey] ? (
                        <img src={img(siteImages[mood.siteImageKey], 720)} srcSet={srcSet(siteImages[mood.siteImageKey], MOOD_TILE_WIDTHS)} sizes="(max-width: 767px) 50vw, 320px" alt="" loading="lazy" decoding="async" />
                      ) : siteImagesLoading ? null : (
                        <img src={`/brand/scenes/${mood.still}.webp`} alt="" loading="lazy" decoding="async" />
                      )}
                    </span>
                    <span className="font-ng-display text-[24px] leading-none md:text-[28px]">{t(mood.nameKey)}</span>
                    <span className="ng-mono text-ng-ash"><DotList items={t(mood.shortKey)} /></span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* ── Material notes from the journal ── */}
          {/* Not in the English shop (foreign-buyer audit, 18 Nov 2026): three Indonesian notes on the English
              home told a visitor abroad the site was not written for them. The journal stays in the menu. */}
          {publishedArticles.length && !isInternational ? (
            <section className="ng-section ng-section--deep" aria-labelledby="home-spec-title" data-reveal>
              <div className="ng-container flex flex-col gap-14">
                <div className="grid items-end gap-6 md:grid-cols-2 md:gap-12">
                  <div className="flex flex-col gap-3.5">
                    <p className="ng-mono m-0 text-ng-ash">{t('home.ngSpecEyebrow')}</p>
                    <h2 id="home-spec-title" className="ng-display ng-h2">{t('home.ngSpecTitle')} <em>{t('home.ngSpecTitleEm')}</em></h2>
                  </div>
                  <div className="flex flex-col gap-3 md:justify-self-end">
                    {/* The notes below are Indonesian; the journal says so, and so must the home page that links to them. */}
                    {isInternational ? <p className="m-0 text-sm text-ng-dust">{t('journal.indonesianOnly')}</p> : null}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {publishedArticles.map((article, index) => (
                    <Link key={article.id} to={getJournalPublicPath(article)} className="ng-specimen">
                      {/* No category beside the number: every card is a material note, as the heading says. */}
                      <span className="ng-mono text-ng-ember">{t('home.ngSpecLabel', { number: String(index + 1).padStart(2, '0') })}</span>
                      <span lang="id" className="font-ng-display text-[32px] leading-[1.05]">{article.title}</span>
                      <span lang="id" className="text-[15px] leading-relaxed text-ng-dust">{getArticleExcerpt(article)}</span>
                      <span className="ng-mono mt-auto">{t('home.ngSpecRead')}</span>
                    </Link>
                  ))}
                </div>
                <Link to="/journal" className="ng-link ng-mono inline-flex min-h-[44px] items-center gap-3 self-start">
                  {t('home.readJournal')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          ) : null}

          {/* ── Bespoke and collaboration ── */}
          <section className="ng-section ng-collab" aria-labelledby="home-collab-title" data-reveal>
            {siteImagesLoading ? null : (
              <picture>
                <source media="(max-width: 767px)" srcSet={srcSet(siteImages['home-newsletter'], PHONE_COLLAB_WIDTHS) || '/brand/home/raw-material-library-900.jpg'} sizes="100vw" />
                <img src={img(siteImages['home-newsletter'], 1600) || '/brand/home/raw-material-library.jpg'} srcSet={srcSet(siteImages['home-newsletter']) || FALLBACK_LIBRARY_SRCSET} sizes="100vw" loading="lazy" decoding="async" alt="" className="ng-collab__image" />
              </picture>
            )}
            <div className="ng-container relative flex flex-col items-start gap-7">
              <p className="ng-mono m-0 text-ng-ash">{t('home.collabEyebrow')}</p>
              <h2 id="home-collab-title" className="ng-display ng-h2 max-w-[980px]">{t('home.collabHeading')}</h2>
              <p className="ng-lead">{t('home.collabBody')}</p>
              <div className="flex flex-wrap gap-3.5">
                <Link to="/bespoke" className="ng-btn">{t('home.statementCta')}</Link>
                <a
                  href={buildWhatsAppCheckoutUrl(t('home.collabMessage'))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ng-btn ng-btn--ghost"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> {t('home.collabCta')}
                </a>
              </div>
            </div>
          </section>

        </main>
        <StorefrontFooter />
      </div>
    </>
  );
};

export default HomePage;
