
import { useSiteFacts } from '@/hooks/useSiteFacts.js';
import React, { Suspense, cloneElement, lazy, useEffect, useRef, useState } from 'react';
import { Route, Routes, Navigate, RouterProvider, createBrowserRouter, useLocation, useNavigationType, useParams, useRouteError } from 'react-router-dom';
import { routerBasename } from '@/utils/storefrontRegion.js';
import { useStorefrontRegion } from '@/hooks/useStorefrontRegion.js';
import { useTranslate } from '@/hooks/useTranslate.js';
import { AuthProvider } from '@/contexts/AuthContext.jsx';
import { Toaster } from '@/components/ui/sonner';
import FreeVialPrompt from '@/components/storefront/FreeVialPrompt.jsx';
import { CART_ITEM_ADDED_EVENT } from '@/services/cartService.js';
import ConfirmHost from '@/components/ConfirmHost.jsx';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import ScrollRevealEffects from '@/components/ScrollRevealEffects.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import AppErrorBoundary from '@/components/AppErrorBoundary.jsx';
import StudioLoadingState from '@/components/StudioLoadingState.jsx';
import StorefrontLoadingState from '@/components/storefront/StorefrontLoadingState.jsx';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout.jsx';
import HomePage from '@/pages/HomePage.jsx';
import BackgroundMusic from '@/components/storefront/BackgroundMusic.jsx';
import CatalogPage from '@/pages/CatalogPage.jsx';
import PublicProductDetailPage from '@/pages/PublicProductDetailPage.jsx';
import CartPage from '@/pages/CartPage.jsx';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { fromRetiredMobileStorefront, isMobileBrowser, toMobilePath } from '@/utils/deviceRouting.js';
import PwaInstallPrompt from '@/components/mobile/PwaInstallPrompt.jsx';
import PwaUpdatePrompt from '@/components/mobile/PwaUpdatePrompt.jsx';
import PwaOfflineBanner from '@/components/mobile/PwaOfflineBanner.jsx';
import MobileLoadingState from '@/components/mobile-ui/MobileLoadingState.jsx';
import StorefrontSplash from '@/components/mobile-ui/StorefrontSplash.jsx';
import { isMobileCommercePath } from '@/utils/mobileFirstScreen.js';

const LAZY_ROUTE_RECOVERY_KEY = 'solivagant.lazy-route-recovered';
const LAZY_IMPORT_RETRY_DELAY_MS = 350;
const LAZY_IMPORT_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /Loading chunk [\w-]+ failed/i,
  /Unable to preload CSS/i,
];

const isLazyImportError = (error) => {
  const message = String(error?.message || error || '');
  return LAZY_IMPORT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
};

const recoverLazyRoute = (error) => {
  if (typeof window === 'undefined' || !isLazyImportError(error) || !window.navigator.onLine) {
    return false;
  }

  try {
    if (window.sessionStorage.getItem(LAZY_ROUTE_RECOVERY_KEY) === window.location.href) {
      return false;
    }
    window.sessionStorage.setItem(LAZY_ROUTE_RECOVERY_KEY, window.location.href);
  } catch {
    return false;
  }

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('route-recover', Date.now().toString(36));
  window.location.replace(nextUrl.toString());
  return true;
};

const lazyRoute = (loader) => lazy(async () => {
  try {
    return await loader();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, LAZY_IMPORT_RETRY_DELAY_MS));
    try {
      return await loader();
    } catch (secondError) {
      if (recoverLazyRoute(secondError)) {
        return new Promise(() => {});
      }
      throw secondError;
    }
  }
});

const PaymentPage = lazyRoute(() => import('@/pages/PaymentPage.jsx'));
const PaymentInstructionsPage = lazyRoute(() => import('@/pages/PaymentInstructionsPage.jsx'));
const CustomerPortalPage = lazyRoute(() => import('@/pages/CustomerPortalPage.jsx'));
const WelcomePage = lazyRoute(() => import('@/pages/WelcomePage.jsx'));
const CustomerInvoicePage = lazyRoute(() => import('@/pages/CustomerInvoicePage.jsx'));
const LoginPage = lazyRoute(() => import('@/pages/LoginPage.jsx'));
const ResetPasswordPage = lazyRoute(() => import('@/pages/ResetPasswordPage.jsx'));
const AuthenticatorSetupPage = lazyRoute(() => import('@/pages/AuthenticatorSetupPage.jsx'));
const DashboardPage = lazyRoute(() => import('@/pages/DashboardPage.jsx'));
const ProductListPage = lazyRoute(() => import('@/pages/ProductListPage.jsx'));
const ProductCreatePage = lazyRoute(() => import('@/pages/ProductCreatePage.jsx'));
const ProductWearTaggingPage = lazyRoute(() => import('@/pages/ProductWearTaggingPage.jsx'));
const CatalogCurationPage = lazyRoute(() => import('@/pages/CatalogCurationPage.jsx'));
const ProductEditPage = lazyRoute(() => import('@/pages/ProductEditPage.jsx'));
const ProductInventoryPage = lazyRoute(() => import('@/pages/ProductInventoryPage.jsx'));
const ProductCategoriesPage = lazyRoute(() => import('@/pages/ProductCategoriesPage.jsx'));
const VoucherManagementPage = lazyRoute(() => import('@/pages/VoucherManagementPage.jsx'));
const MemberCodesPage = lazyRoute(() => import('@/pages/MemberCodesPage.jsx'));
const ReviewsModerationPage = lazyRoute(() => import('@/pages/ReviewsModerationPage.jsx'));
const ShippingPromotionPage = lazyRoute(() => import('@/pages/ShippingPromotionPage.jsx'));
const OrdersPage = lazyRoute(() => import('@/pages/OrdersPage.jsx'));
const OrderDetailPage = lazyRoute(() => import('@/pages/OrderDetailPage.jsx'));
const CustomersPage = lazyRoute(() => import('@/pages/CustomersPage.jsx'));
const BespokeSettingsPage = lazyRoute(() => import('@/pages/BespokeSettingsPage.jsx'));
const ShipmentsPage = lazyRoute(() => import('@/pages/ShipmentsPage.jsx'));

const JournalPage = lazyRoute(() => import('@/pages/JournalPage.jsx'));
const JournalEditorPage = lazyRoute(() => import('@/pages/JournalEditorPage.jsx'));
const JournalDetailPage = lazyRoute(() => import('@/pages/JournalDetailPage.jsx'));
const PublicJournalArticlePage = lazyRoute(() => import('@/pages/PublicJournalArticlePage.jsx'));
// Loaded when visited, not with every page (seventh visitor audit, 13 Nov 2026: every page shipped the same
// 449 KB of JavaScript). Rarely the first page anyone opens; the buying path — home, catalogue, product,
// cart, checkout — stays in the first bundle so it never waits on a second request.
const BespokePage = lazyRoute(() => import('@/pages/BespokePage.jsx'));
const PublicTrackingPage = lazyRoute(() => import('@/pages/PublicTrackingPage.jsx'));
const PublicJournalPage = lazyRoute(() => import('@/pages/PublicJournalPage.jsx'));

const RawMaterialsPage = lazyRoute(() => import('@/pages/RawMaterialsPage.jsx'));
const RawMaterialAuditPage = lazyRoute(() => import('@/pages/RawMaterialAuditPage.jsx'));
const RawMaterialDetailPage = lazyRoute(() => import('@/pages/RawMaterialDetailPage.jsx'));
const CategoriesPage = lazyRoute(() => import('@/pages/CategoriesPage.jsx'));
const FormulasPage = lazyRoute(() => import('@/pages/FormulasPage.jsx'));
const CreateFormulaPage = lazyRoute(() => import('@/pages/CreateFormulaPage.jsx'));
const EditFormulaPage = lazyRoute(() => import('@/pages/EditFormulaPage.jsx'));
const FormulaDetailPage = lazyRoute(() => import('@/pages/FormulaDetailPage.jsx'));
const BatchProductionPage = lazyRoute(() => import('@/pages/BatchProductionPage.jsx'));
const ProductionCostPage = lazyRoute(() => import('@/pages/ProductionCostPage.jsx'));
const ValidationLogPage = lazyRoute(() => import('@/pages/ValidationLogPage.jsx'));
const SiteImageManagerPage = lazyRoute(() => import('@/pages/SiteImageManagerPage.jsx'));
const SiteFactsPage = lazyRoute(() => import('@/pages/SiteFactsPage.jsx'));
const ExportShippingCalculatorPage = lazyRoute(() => import('@/pages/ExportShippingCalculatorPage.jsx'));
const StoryEditorPage = lazyRoute(() => import('@/pages/StoryEditorPage.jsx'));
const MobileLoginPage = lazyRoute(() => import('@/pages/mobile/MobileLoginPage.jsx'));
const AboutPage = lazyRoute(() => import('@/pages/AboutPage.jsx'));
const HelpPage = lazyRoute(() => import('@/pages/HelpPage.jsx'));
const LegalPage = lazyRoute(() => import('@/pages/LegalPage.jsx'));
const ReviewsPage = lazyRoute(() => import('@/pages/ReviewsPage.jsx'));
// The international cart is lazy like the phone's: it is one shop's page, not every visitor's.
const InternationalCartPage = lazyRoute(() => import('@/pages/InternationalCartPage.jsx'));
// Lazy since 15 Nov 2026 (−18 kB brotli on every first visit): nobody lands on checkout cold. It is fetched
// ahead the moment anything goes into the cart (below) and again when the cart opens, so the buying path
// still never waits on a request when the buyer taps "Lanjut ke checkout".
const CheckoutPage = lazyRoute(() => import('@/pages/CheckoutPage.jsx'));
const PrefetchCheckoutOnAdd = () => {
  useEffect(() => {
    const prefetch = () => { import('@/pages/CheckoutPage.jsx').catch(() => {}); };
    window.addEventListener(CART_ITEM_ADDED_EVENT, prefetch, { once: true });
    return () => window.removeEventListener(CART_ITEM_ADDED_EVENT, prefetch);
  }, []);
  return null;
};
const MobileProductListPage = lazyRoute(() => import('@/pages/mobile/MobileProductListPage.jsx'));
const MobileProductWearTaggingPage = lazyRoute(() => import('@/pages/mobile/MobileProductWearTaggingPage.jsx'));
const MobileProductCreatePage = lazyRoute(() => import('@/pages/mobile/MobileProductCreatePage.jsx'));
const MobileProductEditPage = lazyRoute(() => import('@/pages/mobile/MobileProductEditPage.jsx'));
const MobileProductCategoriesPage = lazyRoute(() => import('@/pages/mobile/MobileProductCategoriesPage.jsx'));
const MobileBespokeSettingsPage = lazyRoute(() => import('@/pages/mobile/MobileBespokeSettingsPage.jsx'));
const MobileVoucherManagementPage = lazyRoute(() => import('@/pages/mobile/MobileVoucherManagementPage.jsx'));
const MobileMemberCodesPage = lazyRoute(() => import('@/pages/mobile/MobileMemberCodesPage.jsx'));
const MobileReviewsPage = lazyRoute(() => import('@/pages/mobile/MobileReviewsPage.jsx'));
const MobileShippingPromotionPage = lazyRoute(() => import('@/pages/mobile/MobileShippingPromotionPage.jsx'));
const MobileOrdersPage = lazyRoute(() => import('@/pages/mobile/MobileOrdersPage.jsx'));
const MobileOrderDetailPage = lazyRoute(() => import('@/pages/mobile/MobileOrderDetailPage.jsx'));
const MobileFulfillmentPage = lazyRoute(() => import('@/pages/mobile/MobileFulfillmentPage.jsx'));
const MobileCustomersPage = lazyRoute(() => import('@/pages/mobile/MobileCustomersPage.jsx'));
const MobileDashboardPage = lazyRoute(() => import('@/pages/mobile/MobileDashboardPage.jsx'));

const MobileJournalPage = lazyRoute(() => import('@/pages/mobile/MobileJournalPage.jsx'));
const MobileJournalEditorPage = lazyRoute(() => import('@/pages/mobile/MobileJournalEditorPage.jsx'));
const MobileJournalDetailPage = lazyRoute(() => import('@/pages/mobile/MobileJournalDetailPage.jsx'));
const MobileRawMaterialsPage = lazyRoute(() => import('@/pages/mobile/MobileRawMaterialsPage.jsx'));
const MobileRawMaterialEditorPage = lazyRoute(() => import('@/pages/mobile/MobileRawMaterialEditorPage.jsx'));
const MobileRawMaterialDetailPage = lazyRoute(() => import('@/pages/mobile/MobileRawMaterialDetailPage.jsx'));
const MobileRawMaterialAuditPage = lazyRoute(() => import('@/pages/mobile/MobileRawMaterialAuditPage.jsx'));
const MobileCategoriesPage = lazyRoute(() => import('@/pages/mobile/MobileCategoriesPage.jsx'));
const MobileSiteImagesPage = lazyRoute(() => import('@/pages/mobile/MobileSiteImagesPage.jsx'));
const MobileSiteFactsPage = lazyRoute(() => import('@/pages/mobile/MobileSiteFactsPage.jsx'));
const MobileFormulasPage = lazyRoute(() => import('@/pages/mobile/MobileFormulasPage.jsx'));
const MobileCreateFormulaPage = lazyRoute(() => import('@/pages/mobile/MobileCreateFormulaPage.jsx'));
const MobileEditFormulaPage = lazyRoute(() => import('@/pages/mobile/MobileEditFormulaPage.jsx'));
const MobileFormulaDetailPage = lazyRoute(() => import('@/pages/mobile/MobileFormulaDetailPage.jsx'));
const MobileBatchesPage = lazyRoute(() => import('@/pages/mobile/MobileBatchesPage.jsx'));
const MobileProductionCostingPage = lazyRoute(() => import('@/pages/mobile/MobileProductionCostingPage.jsx'));
const MobileValidationPage = lazyRoute(() => import('@/pages/mobile/MobileValidationPage.jsx'));
const MobileValidationEditorPage = lazyRoute(() => import('@/pages/mobile/MobileValidationEditorPage.jsx'));

const desktopProtectedRoutePrefixes = [
  '/studio',
  '/dashboard',
  '/authenticator',

  '/raw-materials',
  '/raw-material',
  '/raw-material-audit',
  '/categories',
  '/formulas',
  '/batches',
  '/production-costing',
  '/validation',
];

const isDesktopProtectedRoute = (pathname) => (
  !pathname.startsWith('/mobile')
  && desktopProtectedRoutePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
);

const storefrontRoutePrefixes = [
  '/home',
  '/catalog',
  '/products',
  '/articles',
  '/about',
  '/bespoke',
  '/journal',
  '/help',
  '/terms',
  '/privacy',
  '/reviews',
  '/cart',
  '/checkout',
  '/payment',
  '/customer',
  '/welcome',
  '/track',
  '/track-order',
  '/hug',
  '/chant-nocturne',
  '/jaipong',
  '/porte-vers-le-paradis',
  '/trace-daventure',
  '/not-found',
];

// Reached by someone who tried a protected route and was bounced here, or who followed a password-reset
// mail. One reader, who is the owner, so the studio loading state is the honest one.
// The phone pair is listed for the same reason, although the branch that reads this list has already
// excluded /mobile by hand: the list is the answer to "whose screen is this", and the guard asks it of
// every public route, phone ones included.
const OWNER_DOOR_ROUTES = ['/login', '/reset-password', '/mobile/login', '/mobile/reset-password'];

const isStorefrontRoute = (pathname) => (
  !pathname.startsWith('/mobile')
  && storefrontRoutePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
);

// The hero the real page is about to render, in the language it is about to render it in. It used to
// hold its own English copy -- a third wording of the eyebrow, the headline and the brand sentence --
// so an Indonesian visitor opening the home page read English for as long as the chunk took, and then
// watched it change. The keys are the hero's own, and the header is the one the page renders, so
// there is nothing to pass it.
const HomeRouteFallback = () => {
  const { t } = useTranslate();

  return (
    <main className="min-h-screen bg-ng-ink font-ng-body text-ng-bone">
      <PublicHeader />
      <section className="mx-auto grid min-h-[68vh] max-w-[1344px] content-center px-5 py-16 sm:px-8 lg:px-12">
        <p className="font-ng-mono text-[11px] uppercase tracking-[0.22em] text-ng-ash">{t('home.eyebrow')}</p>
        <h1 className="mt-6 max-w-4xl font-ng-display text-6xl font-light leading-[0.95] sm:text-8xl">
          {t('home.heroTitle').split('\n').join(' ')}
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ng-dust">{t('home.lead')}</p>
      </section>
    </main>
  );
};

const RouteFallback = () => {
  const { pathname } = useLocation();

  if (pathname === '/home' || pathname === '/') {
    return <HomeRouteFallback />;
  }

  if (isDesktopProtectedRoute(pathname)) {
    return (
      <AuthenticatedLayout>
        <div className="page-container">
          <StudioLoadingState
            title="Preparing desktop workspace"
            description="Menyiapkan shell, data, dan halaman studio supaya transisi tidak kosong."
          />
        </div>
      </AuthenticatedLayout>
    );
  }

  if (isStorefrontRoute(pathname)) {
    return (
      // No title or description: StorefrontLoadingState reads both from the message file, and the pair
      // that used to be passed here ("Preparing storefront" over an Indonesian sentence) overrode them
      // on all 25 storefront routes.
      <StorefrontLoadingState mode={pathname.startsWith('/products/') ? 'product' : 'page'} />
    );
  }

  // The storefront gets the wordmark; the studio keeps "Memuat Studio", which is honest there.
  if (isMobileCommercePath(pathname)) {
    return <StorefrontSplash />;
  }

  if (pathname === '/mobile' || pathname.startsWith('/mobile/')) {
    return (
      <MobileLoadingState
        eyebrow="Studio"
        title="Memuat Studio..."
        subtitle="Menyiapkan halaman dan data."
        className="min-h-screen"
      />
    );
  }

  // Everything left on a desktop address is either the owner's door or an address nobody has: the
  // catch-all route renders NotFoundPage, which is a shop page, so it gets the shop's skeleton rather
  // than the studio's "Memuat Studio".
  if (!pathname.startsWith('/mobile') && !OWNER_DOOR_ROUTES.includes(pathname)) {
    return <StorefrontLoadingState mode="page" />;
  }

  return (
    <div className="grid min-h-screen place-items-center bg-editorial-paper px-4 text-center">
      <div className="w-full max-w-xl rounded-[24px] border border-editorial-charcoal/10 bg-white/85 p-5 text-left shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-editorial-charcoal/15 border-t-editorial-charcoal" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Studio</p>
            <h1 className="mt-1 text-xl font-bold text-editorial-charcoal">Memuat Studio...</h1>
          </div>
        </div>
        <div className="mt-5 space-y-3" aria-hidden="true">
          <div className="h-3 w-2/3 animate-pulse rounded-full bg-[#dce4d5]" />
          <div className="h-3 w-full animate-pulse rounded-full bg-editorial-ivory" />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="h-20 animate-pulse rounded-2xl bg-editorial-ivory" />
            <div className="h-20 animate-pulse rounded-2xl bg-editorial-ivory" />
            <div className="h-20 animate-pulse rounded-2xl bg-editorial-ivory" />
          </div>
        </div>
      </div>
    </div>
  );
};

// A phone opening the shop gets the shop: since 2026-10-31 there is one responsive set of pages.
const RootRedirect = () => <HomePage />;

const RetiredMobileStorefront = () => {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${fromRetiredMobileStorefront(pathname) || '/home'}${search}${hash}`} replace />;
};

const LegacyJournalRedirect = ({ mode = 'detail' }) => {
  const { id } = useParams();

  if (mode === 'new') {
    return <Navigate to="/studio/journal/new" replace />;
  }

  if (!id) {
    return <Navigate to="/studio/journal" replace />;
  }

  return <Navigate to={mode === 'edit' ? `/studio/journal/${id}/edit` : `/studio/journal/${id}`} replace />;
};

const MobileBrowserRedirect = () => {
  const { pathname, search, hash } = useLocation();
  const [mobileRouteTick, setMobileRouteTick] = useState(0);
  const mobilePath = isMobileBrowser() ? toMobilePath(pathname) : null;

  useEffect(() => {
    const refreshMobileRoute = () => setMobileRouteTick((current) => current + 1);
    const standaloneMediaQuery = window.matchMedia?.('(display-mode: standalone)');

    if (standaloneMediaQuery?.addEventListener) {
      standaloneMediaQuery.addEventListener('change', refreshMobileRoute);
    } else if (standaloneMediaQuery?.addListener) {
      standaloneMediaQuery.addListener(refreshMobileRoute);
    }

    return () => {
      if (standaloneMediaQuery?.removeEventListener) {
        standaloneMediaQuery.removeEventListener('change', refreshMobileRoute);
      } else if (standaloneMediaQuery?.removeListener) {
        standaloneMediaQuery.removeListener(refreshMobileRoute);
      }
    };
  }, []);

  void mobileRouteTick;

  if (!mobilePath) {
    return null;
  }

  const separator = mobilePath.includes('?') && search ? '&' : '';
  const normalizedSearch = separator ? search.slice(1) : search;

  return <Navigate to={`${mobilePath}${separator}${normalizedSearch}${hash}`} replace />;
};

// Studio's phone screens only: the phone storefront retired on 2026-10-31, and with it the tab order and
// the commerce paths that used to be exempt from these transitions.
const mobileDetailPatterns = [
  /^\/mobile\/studio\/orders\/[^/]+$/,
  /^\/mobile\/journal\/[^/]+$/,
  /^\/mobile\/raw-material\/[^/]+$/,
  /^\/mobile\/formulas\/[^/]+$/,
];

const getMobileRouteMeta = (pathname) => ({
  isMobile: pathname.startsWith('/mobile/'),
  isDetail: mobileDetailPatterns.some((pattern) => pattern.test(pathname)),
});

const pageTransitionClassNames = {
  push: 'mobile-route-transition-push',
  pop: 'mobile-route-transition-pop',
  fade: 'mobile-route-transition-fade',
};

const MobileRouteTransition = ({ children }) => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousMetaRef = useRef(getMobileRouteMeta(location.pathname));
  const currentMeta = getMobileRouteMeta(location.pathname);
  const previousMeta = previousMetaRef.current;

  let transitionKind = 'fade';

  if (currentMeta.isMobile && previousMeta.isMobile) {
    if (navigationType === 'POP' && previousMeta.isDetail) {
      transitionKind = 'pop';
    } else if (!previousMeta.isDetail && currentMeta.isDetail) {
      transitionKind = 'push';
    } else if (previousMeta.isDetail && !currentMeta.isDetail) {
      transitionKind = 'pop';
    }
  }

  useEffect(() => {
    previousMetaRef.current = currentMeta;
  }, [currentMeta]);

  if (!currentMeta.isMobile) {
    return children;
  }

  return (
    <div
      key={location.pathname}
      className={`mobile-route-transition ${pageTransitionClassNames[transitionKind] || pageTransitionClassNames.fade}`}
    >
      {cloneElement(children, { location })}
    </div>
  );
};

// The English shop is mounted at /en, so every `to="/catalog"` below keeps the prefix without any of
// the 68 links in this app having to know the shop exists twice. Read once, at module scope: a basename
// that changed under a mounted router would leave the links pointing at the other shop. Switching
// language is therefore a navigation, which useStorefrontRegion does.
const ROUTER_BASENAME = routerBasename();

/**
 * A route that exists only in the Indonesian shop.
 *
 * The English shop does not take orders through this checkout — it hands them to WhatsApp, where the
 * international price is quoted and the shipping is settled by hand. The product pages already act that
 * way, but the cart and checkout were still reachable at /en/cart and /en/checkout, and a buyer who got
 * there was shown the DOMESTIC price for a bottle whose page had just quoted them the international one
 * (La Tulipe: Rp 1.020.000 on the page, Rp 260.000 in the cart) and then offered a domestic courier.
 *
 * Sent to the catalogue rather than shown an explanation: the buyer did not choose this door, a leftover
 * cart or a stale link did, and the language switch in the header is the way back for anyone who is
 * actually shipping inside Indonesia.
 */
//
// To the CART since 13 Nov 2026, not the catalogue: the English shop has had its own basket since
// 2026-10-06, and "EN" pressed on /checkout took the buyer to /en/catalog with their order out of sight —
// and "ID" from there to /catalog, not back to the checkout (fourth visitor audit). The cart is the English
// page for the same step: the same items, the international quote, and the way to send the order.
const DomesticOnly = ({ children }) => {
  const { isInternational } = useStorefrontRegion();
  return isInternational ? <Navigate to="/cart" replace /> : children;
};

/**
 * One address, two pages — the cart since 2026-10-06.
 *
 * Dekito reversed the 18 Sep decision: the English shop takes a basket too. But not THIS basket. The
 * domestic cart totals rupiah, offers a voucher and leads to /checkout and a courier list; the
 * international one totals dollars, asks for a destination, shows the shipping and leads to WhatsApp.
 * They share storage and nothing else, so /cart renders one or the other by shop rather than one page
 * that branches inside itself — a page that renders half of itself is how the first attempt leaked a
 * domestic price under an international one. /checkout stays DomesticOnly: the English cart never
 * reaches it.
 */
const ByShop = ({ domestic, international }) => {
  const { isInternational } = useStorefrontRegion();
  return isInternational ? international : domestic;
};

function AppRoutes() {
  // The shop facts set in Studio (Fakta toko): loaded once here, and the tree re-renders when they land.
  useSiteFacts();
  return (
    <>
      <ScrollToTop />
      <ScrollRevealEffects />
      <MobileBrowserRedirect />
      <FreeVialPrompt />
      <PrefetchCheckoutOnAdd />
      <BackgroundMusic />
      <Suspense fallback={<RouteFallback />}>
      <MobileRouteTransition>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/catalog/:slug" element={<PublicProductDetailPage />} />
        <Route path="/products/:slug" element={<PublicProductDetailPage />} />
        <Route path="/hug" element={<PublicProductDetailPage slug="hug-n-1" />} />
        {/* Discontinued vanity links → send old bookmarks to the catalog instead of 404. */}
        <Route path="/chant-nocturne" element={<Navigate to="/catalog" replace />} />
        <Route path="/jaipong" element={<Navigate to="/catalog" replace />} />
        <Route path="/porte-vers-le-paradis" element={<Navigate to="/catalog" replace />} />
        <Route path="/trace-daventure" element={<Navigate to="/catalog" replace />} />
        <Route path="/articles" element={<Navigate to="/journal" replace />} />
        <Route path="/articles/:slug" element={<PublicJournalArticlePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/terms" element={<LegalPage doc="terms" />} />
        <Route path="/privacy" element={<LegalPage doc="privacy" />} />
        {/* Verified buyer reviews, all perfumes (Dekito, 20 Nov 2026). */}
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/bespoke" element={<BespokePage />} />
        <Route path="/journal" element={<PublicJournalPage />} />
        <Route path="/cart" element={<ByShop domestic={<CartPage />} international={<InternationalCartPage />} />} />
        <Route path="/checkout" element={<DomesticOnly><CheckoutPage /></DomesticOnly>} />
        <Route path="/payment" element={<PaymentPage />} />
        {/* How to pay ONE order, reached only by its token. Not in the nav, not in the sitemap, and
            disallowed in robots.txt for all three trees — the token is the whole address. */}
        <Route path="/pay/:token" element={<PaymentInstructionsPage />} />
        {/* The greeting card in every parcel points here. */}
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/customer" element={<CustomerPortalPage />} />
        <Route path="/customer/invoice/:orderNumber" element={<CustomerInvoicePage />} />
        <Route path="/track-order" element={<PublicTrackingPage />} />
        <Route path="/track-order/:code" element={<PublicTrackingPage />} />
        <Route path="/track" element={<PublicTrackingPage />} />
        <Route path="/track/:code" element={<PublicTrackingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/mobile/login" element={<MobileLoginPage />} />
        <Route path="/mobile/reset-password" element={<ResetPasswordPage mobile />} />

        {/* The phone storefront retired on 2026-10-31 — one responsive shop. Its addresses still redirect,
            because messages already sent and parcel QR codes carry them. */}
        <Route path="/mobile" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/home" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/dashboard" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/catalog" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/articles" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/products/:slug" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/articles/:slug" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/about" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/bespoke" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/cart" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/checkout" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/payment" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/welcome" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/customer" element={<RetiredMobileStorefront />} />
        <Route path="/mobile/customer/invoice/:orderNumber" element={<RetiredMobileStorefront />} />

        <Route path="/mobile/studio" element={
          <ProtectedRoute>
            <MobileDashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/authenticator" element={
          <ProtectedRoute>
            <AuthenticatorSetupPage mobile />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/dashboard" element={
          <ProtectedRoute>
            <MobileDashboardPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/products" element={
          <ProtectedRoute>
            <MobileProductListPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/products/wear" element={
          <ProtectedRoute>
            <MobileProductWearTaggingPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/products/new" element={
          <ProtectedRoute>
            <MobileProductCreatePage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/products/:id/edit" element={
          <ProtectedRoute>
            <MobileProductEditPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/product-categories" element={
          <ProtectedRoute>
            <MobileProductCategoriesPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/bespoke" element={
          <ProtectedRoute>
            <MobileBespokeSettingsPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/vouchers" element={
          <ProtectedRoute>
            <MobileVoucherManagementPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/member-codes" element={
          <ProtectedRoute>
            <MobileMemberCodesPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/reviews" element={
          <ProtectedRoute>
            <MobileReviewsPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/shipping" element={
          <ProtectedRoute>
            <MobileShippingPromotionPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/orders" element={
          <ProtectedRoute>
            <MobileOrdersPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/orders/:orderId" element={
          <ProtectedRoute>
            <MobileOrderDetailPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/fulfillment" element={
          <ProtectedRoute>
            <MobileFulfillmentPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/customers" element={
          <ProtectedRoute>
            <MobileCustomersPage />
          </ProtectedRoute>
        } />


        <Route path="/mobile/journal" element={
          <ProtectedRoute>
            <MobileJournalPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/journal" element={
          <ProtectedRoute>
            <Navigate to="/mobile/journal" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/journal/new" element={
          <ProtectedRoute>
            <MobileJournalEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/journal/:id/edit" element={
          <ProtectedRoute>
            <MobileJournalEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/journal/:id" element={
          <ProtectedRoute>
            <MobileJournalDetailPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/raw-materials/new" element={
          <ProtectedRoute>
            <MobileRawMaterialEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/raw-materials" element={
          <ProtectedRoute>
            <MobileRawMaterialsPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/materials" element={
          <ProtectedRoute>
            <Navigate to="/mobile/raw-materials" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/materials" element={
          <ProtectedRoute>
            <Navigate to="/mobile/raw-materials" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/raw-material-audit" element={
          <ProtectedRoute>
            <MobileRawMaterialAuditPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/raw-material/:id/edit" element={
          <ProtectedRoute>
            <MobileRawMaterialEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/raw-material/:id" element={
          <ProtectedRoute>
            <MobileRawMaterialDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/categories" element={
          <ProtectedRoute>
            <MobileCategoriesPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/formulas" element={
          <ProtectedRoute>
            <MobileFormulasPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/formulas" element={
          <ProtectedRoute>
            <Navigate to="/mobile/formulas" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/formulas/new" element={
          <ProtectedRoute>
            <MobileCreateFormulaPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/formulas/:id/edit" element={
          <ProtectedRoute>
            <MobileEditFormulaPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/formulas/:id" element={
          <ProtectedRoute>
            <MobileFormulaDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/batches" element={
          <ProtectedRoute>
            <MobileBatchesPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/batches/:id" element={
          <ProtectedRoute>
            <MobileBatchesPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/production-costing" element={
          <ProtectedRoute>
            <MobileProductionCostingPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/validation/new" element={
          <ProtectedRoute>
            <MobileValidationEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/validation/:id/edit" element={
          <ProtectedRoute>
            <MobileValidationEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/validation" element={
          <ProtectedRoute>
            <MobileValidationPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/validate" element={
          <ProtectedRoute>
            <Navigate to="/mobile/validation" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/validation" element={
          <ProtectedRoute>
            <Navigate to="/mobile/validation" replace />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/site-images" element={
          <ProtectedRoute>
            <MobileSiteImagesPage />
          </ProtectedRoute>
        } />
        <Route path="/mobile/studio/site-facts" element={
          <ProtectedRoute>
            <MobileSiteFactsPage />
          </ProtectedRoute>
        } />

        <Route path="/mobile/studio/export-shipping" element={
          <ProtectedRoute>
            <ExportShippingCalculatorPage mobile />
          </ProtectedRoute>
        } />

        <Route path="/studio" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/authenticator" element={
          <ProtectedRoute>
            <AuthenticatorSetupPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products" element={
          <ProtectedRoute>
            <ProductListPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products/curation" element={
          <ProtectedRoute>
            <CatalogCurationPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products/wear" element={
          <ProtectedRoute>
            <ProductWearTaggingPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products/new" element={
          <ProtectedRoute>
            <ProductCreatePage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products/inventory" element={
          <ProtectedRoute>
            <ProductInventoryPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/products/:id/edit" element={
          <ProtectedRoute>
            <ProductEditPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/product-categories" element={
          <ProtectedRoute>
            <ProductCategoriesPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/vouchers" element={
          <ProtectedRoute>
            <VoucherManagementPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/member-codes" element={
          <ProtectedRoute>
            <MemberCodesPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/reviews" element={
          <ProtectedRoute>
            <ReviewsModerationPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/shipping" element={
          <ProtectedRoute>
            <ShippingPromotionPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/orders" element={
          <ProtectedRoute>
            <OrdersPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/orders/:orderId" element={
          <ProtectedRoute>
            <OrderDetailPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/customers" element={
          <ProtectedRoute>
            <CustomersPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/bespoke" element={
          <ProtectedRoute>
            <BespokeSettingsPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/shipments" element={
          <ProtectedRoute>
            <ShipmentsPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/site-images" element={
          <ProtectedRoute>
            <SiteImageManagerPage />
          </ProtectedRoute>
        } />
        <Route path="/studio/site-facts" element={
          <ProtectedRoute>
            <SiteFactsPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/export-shipping" element={
          <ProtectedRoute>
            <ExportShippingCalculatorPage />
          </ProtectedRoute>
        } />

        <Route path="/studio/stories" element={
          <ProtectedRoute>
            <StoryEditorPage />
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Navigate to="/studio" replace />
          </ProtectedRoute>
        } />

<Route path="/studio/journal" element={
          <ProtectedRoute>
            <JournalPage />
          </ProtectedRoute>
        } />
        <Route path="/studio/journal/new" element={
          <ProtectedRoute>
            <JournalEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/studio/journal/:id/edit" element={
          <ProtectedRoute>
            <JournalEditorPage />
          </ProtectedRoute>
        } />
        <Route path="/studio/journal/:id" element={
          <ProtectedRoute>
            <JournalDetailPage />
          </ProtectedRoute>
        } />
        <Route path="/journal/new" element={
          <ProtectedRoute>
            <LegacyJournalRedirect mode="new" />
          </ProtectedRoute>
        } />
        <Route path="/journal/:id/edit" element={
          <ProtectedRoute>
            <LegacyJournalRedirect mode="edit" />
          </ProtectedRoute>
        } />
        <Route path="/journal/:id" element={
          <ProtectedRoute>
            <LegacyJournalRedirect />
          </ProtectedRoute>
        } />
        
        <Route path="/raw-materials" element={
          <ProtectedRoute>
            <RawMaterialsPage />
          </ProtectedRoute>
        } />

        <Route path="/raw-material-audit" element={
          <ProtectedRoute>
            <RawMaterialAuditPage />
          </ProtectedRoute>
        } />
        
        <Route path="/raw-material/:id" element={
          <ProtectedRoute>
            <RawMaterialDetailPage />
          </ProtectedRoute>
        } />
        
        <Route path="/categories" element={
          <ProtectedRoute>
            <CategoriesPage />
          </ProtectedRoute>
        } />
        
        <Route path="/accords" element={<Navigate to="/formulas" replace />} />
        <Route path="/accords/new" element={<Navigate to="/formulas/new" replace />} />
        <Route path="/accord/:id" element={<Navigate to="/formulas" replace />} />
        <Route path="/accords/:id" element={<Navigate to="/formulas" replace />} />
        
        <Route path="/formulas" element={
          <ProtectedRoute>
            <FormulasPage />
          </ProtectedRoute>
        } />

        <Route path="/formulas/new" element={
          <ProtectedRoute>
            <CreateFormulaPage />
          </ProtectedRoute>
        } />

        <Route path="/formulas/:id/edit" element={
          <ProtectedRoute>
            <EditFormulaPage />
          </ProtectedRoute>
        } />
        
        <Route path="/formulas/:id" element={
          <ProtectedRoute>
            <FormulaDetailPage />
          </ProtectedRoute>
        } />
        
        <Route path="/batches" element={
          <ProtectedRoute>
            <BatchProductionPage />
          </ProtectedRoute>
        } />
        <Route path="/batches/:id" element={
          <ProtectedRoute>
            <BatchProductionPage />
          </ProtectedRoute>
        } />

        <Route path="/production-costing" element={
          <ProtectedRoute>
            <ProductionCostPage />
          </ProtectedRoute>
        } />
        <Route path="/validation" element={
          <ProtectedRoute>
            <ValidationLogPage />
          </ProtectedRoute>
        } />
        <Route path="/not-found" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </MobileRouteTransition>
      </Suspense>
        <PwaInstallPrompt />
        <PwaUpdatePrompt />
        <PwaOfflineBanner />
      <Toaster />
      <ConfirmHost />
    </>
  );
}

// A data router, though nothing here loads data: it is the only kind that can hold a navigation, which
// is how a form with unsaved work asks before the sidebar or the back gesture takes it away
// (useUnsavedChangesWarning). The whole app stays one splat route around the <Routes> above, so every
// path matches exactly as it did under <BrowserRouter>.
//
// A data router also catches render errors itself and shows its own bare page. Thrown on instead, so a
// crash still reaches AppErrorBoundary and its phone diagnostics, as it did before.
const RethrowRouteError = () => { throw useRouteError(); };

const router = createBrowserRouter(
  [{ path: '*', element: <AppRoutes />, ErrorBoundary: RethrowRouteError }],
  { basename: ROUTER_BASENAME },
);

function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppErrorBoundary>
  );
}

export default App;
