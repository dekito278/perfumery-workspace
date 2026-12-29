import { schemaAvailability } from './schemaAvailability.js';
import { normalizeWhatsAppPhoneNumber } from './phoneNumber.js';
// Shared SEO helpers: canonical URLs + JSON-LD structured data builders.

export const SITE_NAME = 'SOLIVAGANT';

// The prerendered head (tools/seo-artifacts.mjs) and the live one (react-helmet) used to build titles and
// snippets separately, and drifted: every product's description was cut two different ways, and articles
// were titled "- SOLIVAGANT" in one and "- Solivagant Journal" in the other (measured 2026-11-02). These
// three are the one way both sides say it.

/** Cut near the ~155 characters a result shows, at a word, and say it was cut. */
export const metaSnippet = (value, limit = 155) => {
  const flat = String(value || '').replace(/\s+/g, ' ').trim();
  if (flat.length <= limit) return flat;
  const cut = flat.slice(0, limit - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:—-]+$/, '')}…`;
};

/** "<title> - SOLIVAGANT" while it fits the ~60 characters a result shows; the title alone when it would not. */
export const brandedTitle = (title, brand = SITE_NAME) => {
  const full = `${title} - ${brand}`;
  return full.length <= 60 ? full : String(title);
};

/** A product's snippet: its name, then its own description. */
export const productMetaDescription = (name, description) => metaSnippet(`${name} — ${description || ''}`);

/**
 * A title with the brand said ONCE.
 *
 * Both title templates append the house name — the prerendered article head adds " - SOLIVAGANT", the
 * journal page adds " - Solivagant Journal". A title that already ends in the brand therefore shipped it
 * twice: "Gaharu dan oud: dari pohon yang terluka — Solivagant - SOLIVAGANT", live on 2026-10-24.
 *
 * That came from the SEO titles I wrote for Dekito's five material articles, but the trap is the field,
 * not those five: the box is labelled "SEO Title" and says nothing about a suffix being added, so
 * anybody writing one naturally signs it with the brand. Fixing the five strings would leave the next
 * one to fall in. So the trailing mention is stripped here and the caller's suffix is appended to what
 * is left — which keeps "Journal" in the journal variant, where simply skipping the suffix would lose
 * it.
 *
 * Only a TRAILING mention goes, and only as a whole word: "Solivagant Reserve" keeps its name, and a
 * title that merely talks about the house mid-sentence is left alone.
 */
export const stripTrailingBrand = (title, brand = SITE_NAME) => {
  const text = String(title ?? '').trim();
  if (!text) return '';
  const name = String(brand ?? '').trim();
  if (!name) return text;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // An optional separator before it, and nothing but whitespace after.
  const trailing = new RegExp(`[\\s]*[-–—|:·]?[\\s]*${escaped}[\\s]*$`, 'i');
  const stripped = text.replace(trailing, '').trim();
  // Never return nothing: a title that is ONLY the brand is a real title.
  return stripped || text;
};

export const SITE_TAGLINE = 'Parfum artisan oleh Dekito';
export const BRAND_LOGO_PATH = '/brand/solivagant-logo.png';
// One share image for the whole site. There used to be two — seo.js pointed at the raw-material photo
// while the journal page had its own — so a link preview looked different depending on what was shared.
// No person in it (Dekito, 13 Nov 2026: his portrait was the WhatsApp card for the whole site), and no shelf
// photo either: brand art, drawn by tools/share-art/solivagant-share.html at 1200x630, the size WhatsApp and
// Facebook draw, so nothing is cropped by chance.
export const DEFAULT_SHARE_IMAGE = '/brand/share/solivagant-share.jpg';
// Canonical production origin. Overridable via env, but defaults to the live domain
// so canonical/OG URLs always point at production — even when viewed on a Vercel
// preview URL or localhost (both of which should not be the canonical target).
export const DEFAULT_SITE_URL = 'https://www.solivagantscent.com';

export const getSiteOrigin = () => {
  const configured = String(
    import.meta.env.VITE_PUBLIC_SITE_URL || import.meta.env.VITE_SITE_URL || ''
  ).trim();
  return (configured || DEFAULT_SITE_URL).replace(/\/+$/, '');
};

export const toAbsoluteUrl = (value, origin = getSiteOrigin()) => {
  const normalized = String(value || '').trim();
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;
  const path = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return origin ? `${origin}${path}` : path;
};

/**
 * The canonical for the shop the visitor is ACTUALLY in.
 *
 * Every runtime canonical was built as toAbsoluteUrl('/catalog') — the Indonesian path, on both shops.
 * So /en/catalog told a crawler its canonical home was /catalog: the English shop asking to be dropped
 * in favour of the Indonesian one. The prerendered /en/*\/index.html files carry the right canonical,
 * which is why this never showed up in the built output; it is the tag React writes afterwards that is
 * wrong, and Google runs the JavaScript.
 *
 * The journal is the one page that SHOULD canonical across shops: journal_posts has no English columns,
 * so /en/journal would be a second address for the same Indonesian articles, and robots.txt keeps
 * crawlers off it. Those pages pass region 'id' on purpose.
 */
export const shopCanonicalUrl = (path, region, origin = getSiteOrigin()) => {
  const bare = String(path || '').trim();
  if (!bare) return '';
  const prefix = region === 'en' ? '/en' : '';
  return toAbsoluteUrl(`${prefix}${bare.startsWith('/') ? bare : `/${bare}`}`, origin);
};

// The phone storefront's second set of URLs (/mobile/catalog, /mobile/products/<slug> …) retired on
// 2026-10-31. They answer with a permanent redirect at the edge (vercel.json) and in the router
// (fromRetiredMobileStorefront), so there is no duplicate left to name a canonical for.

// Shared with the build-time prerender so the two cannot drift again.
const availabilityUrl = (product) => schemaAvailability({
  status: product?.availability || product?.publicStatus || '',
  stock: product?.stock,
  variants: product?.variants,
});

// The number every WhatsApp button on the shop uses (VITE_STOREFRONT_WHATSAPP_NUMBER). It was typed in
// here, so a number changed in Vercel would have stayed old in search results (2026-11-03).
// The tagline in each shop's language: the English home told search engines "Parfum artisan oleh Dekito"
// (eleventh visitor audit, 15 Nov 2026).
export const SITE_TAGLINE_EN = 'Artisan perfume by Dekito';
export const buildOrganizationJsonLd = (origin = getSiteOrigin(), whatsapp = import.meta.env?.VITE_STOREFRONT_WHATSAPP_NUMBER, region = 'id') => {
  const phone = normalizeWhatsAppPhoneNumber(whatsapp || '');
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    description: region === 'en' ? SITE_TAGLINE_EN : SITE_TAGLINE,
    url: origin || undefined,
    logo: toAbsoluteUrl(BRAND_LOGO_PATH, origin),
    founder: { '@type': 'Person', name: 'Dekito' },
    contactPoint: phone ? {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: `+${phone}`,
      availableLanguage: ['id', 'en'],
    } : undefined,
  };
};

// No SearchAction: it advertised /catalog?q=…, which the catalogue never read, and Google retired the
// sitelinks search box it fed in November 2024 (removed 2026-11-02). The language follows the shop.
export const buildWebSiteJsonLd = (origin = getSiteOrigin(), region = 'id') => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: origin || undefined,
  inLanguage: region === 'en' ? 'en' : 'id-ID',
});

// `prefix` is the shop's ('/en' or ''): the English product page's trail pointed at the Indonesian pages.
export const buildBreadcrumbJsonLd = (crumbs = [], origin = getSiteOrigin(), prefix = '') => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: crumb.path ? toAbsoluteUrl(`${prefix}${crumb.path}`, origin) : undefined,
  })),
});

/**
 * @param offer  { currency, price } to state instead of the domestic one — what the ENGLISH shop must
 *   pass. Without it this emitted priceCurrency IDR and the rupiah figure to every visitor, including on
 *   /en/catalog/<slug>: structured data telling Google the bottle costs Rp 359.000 while the page in
 *   front of the buyer said US$80. Google runs the JavaScript, so the rich result is built from this.
 *   Same leak as the rupiah in the crawler snapshot, one layer in.
 */
// `description`: the page's own, in its language — the English page used to state the Indonesian one.
// Change of mind in the Indonesian shop, as the Help page says it (help.returnsChangeMind): a sealed bottle
// within 7 days, return shipping on the buyer. Stated to Google on every rupiah offer (30 Dec 2026); the
// English shop states none: its returns are per case and its buyers live in every country.
export const CHANGE_OF_MIND_RETURN_DAYS = 7;
export const DOMESTIC_RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'ID',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: CHANGE_OF_MIND_RETURN_DAYS,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
};

// The tab and search-result title of a perfume page: "La rose · Parfum Floral - SOLIVAGANT", so a search for
// "parfum floral" finds it (30 Dec 2026). A discovery set, or a product with no category, keeps its name alone.
export const productPageTitle = (name, category = '', english = false) => {
  const family = String(category || '').trim();
  if (!family || /discovery/i.test(family)) return `${name} - ${SITE_NAME}`;
  return `${name} · ${english ? `${family} perfume` : `Parfum ${family}`} - ${SITE_NAME}`;
};

export const buildProductJsonLd = (product, { origin = getSiteOrigin(), canonicalUrl, offer = null, description = '' } = {}) => {
  if (!product) return null;
  const image = toAbsoluteUrl(product.imageUrl || product.images?.[0] || DEFAULT_SHARE_IMAGE, origin);
  // Every photo the gallery shows, the cover first (sixth visitor audit, 13 Nov 2026: one of up to seven).
  const images = [...new Set([image, ...(product.images || []).map((url) => toAbsoluteUrl(url, origin))].filter(Boolean))];
  const url = canonicalUrl || toAbsoluteUrl(`/catalog/${product.slug}`, origin);
  const priceNumber = Number(product.priceNumber || 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: description || product.description || product.story || product.subtitle,
    image: images.length ? images : undefined,
    category: product.category || product.publicCategory || undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    url,
  };

  // THE CURRENCY AND THE PRICE FALL TOGETHER. Taking the currency from the offer and the price from the
  // product emitted "USD 359000" — the rupiah figure labelled as dollars, which is worse than either
  // half being wrong. So an offer without a usable price is ignored entirely rather than half-applied.
  const stated = Number(offer?.price) > 0 && offer?.currency ? offer : null;
  const offerPrice = stated ? Number(stated.price) : priceNumber;
  const offerCurrency = stated ? stated.currency : 'IDR';
  if (offerPrice > 0) {
    jsonLd.offers = {
      '@type': 'Offer',
      priceCurrency: offerCurrency,
      price: offerPrice,
      availability: availabilityUrl(product),
      url,
      seller: { '@type': 'Organization', name: SITE_NAME },
      ...(offerCurrency === 'IDR' ? { hasMerchantReturnPolicy: DOMESTIC_RETURN_POLICY } : {}),
    };
  }

  return jsonLd;
};
