import { normalizeTestimonials } from '@/utils/productTestimonials.js';
import { isStockOrderItem } from '@/utils/orderTotals.js';
import { featuredProducts } from '@/data/storefront.js';
import supabase from '@/lib/supabaseClient.js';
import { beginMobileFetchMonitor } from '@/utils/mobileRenderMonitoring.js';
import { normalizeWear } from '@/utils/productWear.js';
// No cycle: tierPricingService imports only the supabase client and a pure tier helper.
import { listTierPricesForProduct, saveTierPrice } from '@/services/tierPricingService.js';
import { planAutoTierPrices } from '@/utils/autoTierPrices.js';
import { isFreeVialProduct } from '@/utils/freeVial.js';
import { withoutNotesHeading } from '@/utils/shortNoteList.js';
import { deleteProductImages } from '@/services/productImageStorageService.js';
import { toLaunchYear } from '@/utils/launchYear.js';
import { batchParts, normalizeProcessImages } from '@/utils/processImages.js';
import { planBatchRestock } from '@/utils/batchRestock.js';
import { SOLD_IN_TAG_PREFIX, soldInOf, soldInTag } from '@/utils/soldIn.js';

export const PRODUCT_CATALOG_STORAGE_KEY = 'dekito.storefront.products.v1';
export const PRODUCT_CATALOG_LAST_VALID_STORAGE_KEY = 'dekito.storefront.products.lastValid.v1';
export const PRODUCT_DRAFT_TAG = 'Studio draft';
export const PRODUCT_BATCH_TAG_PREFIX = 'Batch key:';
const PRODUCT_STALE_WRITE = 'PRODUCT_STALE_WRITE';

export const PRODUCT_BATCH_ID_TAG_PREFIX = 'Batch ID:';
export const PRODUCT_BATCH_CODE_TAG_PREFIX = 'Batch code:';
export const PRODUCT_FORMULA_TAG_PREFIX = 'Formula ID:';
export const PRODUCT_BATCH_TARGET_TAG_PREFIX = 'Batch target ml:';
export const PRODUCT_BATCH_BOTTLE_TAG_PREFIX = 'Bottle ml:';
export const PRODUCT_BATCH_DILUTION_TAG_PREFIX = 'Dilution percent:';
export const PRODUCT_BATCH_LOSS_TAG_PREFIX = 'Loss percent:';
export const PRODUCT_BATCH_USABLE_TAG_PREFIX = 'Usable ml:';
export const PRODUCT_BATCH_COGS_TAG_PREFIX = 'COGS per bottle:';
export const PRODUCT_BATCH_STOCK_TAG_PREFIX = 'Initial stock:';
export const PRODUCT_BATCH_SKU_TAG_PREFIX = 'SKU:';
export const PRODUCT_BATCH_MOVEMENT_TAG_PREFIX = 'Stock movement:';
export const PRODUCT_BATCH_PUBLISHED_AT_TAG_PREFIX = 'Batch published at:';
export const PRODUCT_RESTOCK_THRESHOLD_TAG_PREFIX = 'Restock threshold:';
export const PRODUCT_STOCK_CORRECTION_TAG_PREFIX = 'Stock correction:';
// "Foto utama = foto botol" (Dekito, 26 Nov 2026): a checkbox in Studio, so a bottle photo he uploads himself
// counts on the home and in the catalogue like the ones served from /brand/products/. A tag, not a column, so
// nothing has to be run in the database. Hidden from every tag list here (isHiddenProductTag); the public view
// strips only the internal prefixes and lets it through, so the shop can read it.
export const PRODUCT_MAIN_PHOTO_TAG_PREFIX = 'Main photo:';
export const PRODUCT_MAIN_PHOTO_BOTTLE_TAG = 'Main photo: bottle';

const PRODUCT_INTERNAL_TAG_PREFIXES = [
  PRODUCT_BATCH_TAG_PREFIX,
  PRODUCT_BATCH_ID_TAG_PREFIX,
  PRODUCT_BATCH_CODE_TAG_PREFIX,
  PRODUCT_FORMULA_TAG_PREFIX,
  PRODUCT_BATCH_TARGET_TAG_PREFIX,
  PRODUCT_BATCH_BOTTLE_TAG_PREFIX,
  PRODUCT_BATCH_DILUTION_TAG_PREFIX,
  PRODUCT_BATCH_LOSS_TAG_PREFIX,
  PRODUCT_BATCH_USABLE_TAG_PREFIX,
  PRODUCT_BATCH_COGS_TAG_PREFIX,
  PRODUCT_BATCH_STOCK_TAG_PREFIX,
  PRODUCT_BATCH_SKU_TAG_PREFIX,
  PRODUCT_BATCH_MOVEMENT_TAG_PREFIX,
  PRODUCT_BATCH_PUBLISHED_AT_TAG_PREFIX,
  PRODUCT_RESTOCK_THRESHOLD_TAG_PREFIX,
  PRODUCT_STOCK_CORRECTION_TAG_PREFIX,
];

// Not a label and not a secret: hidden from every tag list in the app, but deliberately NOT internal — the
// public view strips internal prefixes (publicProductsView guard keeps the two lists equal), and the shop
// must read this one.
const isHiddenProductTag = (tag) => PRODUCT_INTERNAL_TAG_PREFIXES.some((prefix) => tag.startsWith(prefix))
  || tag.startsWith(PRODUCT_MAIN_PHOTO_TAG_PREFIX)
  || tag.startsWith(SOLD_IN_TAG_PREFIX);

const FALLBACK_VISUALS = [
  'from-[#f5d78f] via-[#f8efe1] to-[#d7b98b]',
  'from-[#f0b6c2] via-[#fff2f4] to-[#b97f88]',
  'from-[#a7d8d3] via-[#effaf8] to-[#efd37c]',
  'from-[#e6bd82] via-[#fff4df] to-[#b8885b]',
  'from-[#bad7b6] via-[#f6fbf0] to-[#d8c89b]',
  'from-[#9fb8b3] via-[#eef5f2] to-[#8e806d]',
];

const toSlug = (value) => String(value || 'product')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  || 'product';

const parseRupiah = (value) => {
  if (typeof value === 'number') return value;
  const numeric = Number(String(value || '').replace(/[^0-9]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
};

export const formatRupiah = (value) => {
  const numeric = parseRupiah(value);
  return `Rp ${new Intl.NumberFormat('id-ID').format(numeric)}`;
};

const splitList = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

export const isProductDraft = (product = {}) => (
  splitList(product.tags).some((tag) => tag.toLowerCase() === PRODUCT_DRAFT_TAG.toLowerCase())
);

// The vial rows carry stock for a gift, not something to sell. They have to be READABLE by an anonymous
// browser — that is how the cart knows which aromas are still available — so they sit in the public view
// like everything else, and are kept out of the listings here instead. One helper, eleven pages.
export const isProductVisibleInStorefront = (product = {}) => (
  !isProductDraft(product) && !isFreeVialProduct(product)
);

export const getProductPublishChecklist = (product = {}) => {
  const variants = normalizeProductVariants(product);
  const images = normalizeProductImages(product);
  const priceNumber = getProductPriceRange(variants) || parseRupiah(product.priceNumber || product.price);
  const stock = getProductStockTotal(variants) || Number(product.stock || 0);
  const slug = toSlug(product.slug || product.name);
  const isGift = isFreeVialProduct(product);
  const items = [
    { key: 'name', label: 'Nama produk', ok: Boolean(String(product.name || '').trim()), required: true, message: 'Nama produk wajib diisi.' },
    { key: 'category', label: 'Kategori', ok: Boolean(String(product.category || '').trim()), required: true, message: 'Pilih kategori sebelum publish.' },
    { key: 'summary', label: 'Ringkasan aroma', ok: Boolean(String(product.notes || '').trim()), required: true, message: 'Ringkasan aroma wajib diisi.' },
    // A gift has no price — by definition, and by enforcement: api/orders/create.js sets a vial line to
    // zero whatever its variant says, so a price here would be a number nobody can ever be charged.
    //
    // Requiring one above zero made the single product the free-vial feature needs impossible to create.
    // The picker reads the vial out of the PUBLIC catalogue, so the product has to be catalogue-visible;
    // both product forms refuse every catalogue-visible save while the checklist is unready; and a vial's
    // variants are all priced 0, so the checklist was never ready. The feature shipped complete, guarded
    // and tested, and could not be switched on at all — the Studio would not accept the row.
    //
    // Same reasoning the stock item carries below: a rule that describes a normal, correct state as an
    // unfinished product does not protect anything, it just freezes the record.
    { key: 'price', label: 'Harga', ok: isGift || priceNumber > 0, required: true, message: 'Harga produk harus lebih dari 0.' },
    // Stock is INVENTORY, not product data, so it does not block publishing — and it never blocked a
    // buyer either: the shop already shows "Stok Habis" and disables the button on its own.
    //
    // As a blocker it froze the record instead. The form refuses every save of a product that is visible
    // in the catalogue while the checklist is unready, so a sold-out perfume could not have its category,
    // notes or description corrected at all — and un-ticking "Tampilkan di katalog" to edit it would hide
    // it from the shop, with re-ticking refused for the same reason. Measured: Aquilaria tuberosa and
    // Sudra, both live in the catalogue at stock 0, could not be re-filed out of the 'Limited' category.
    //
    // Kept as a WARNING so the panel still says it out loud. An atelier selling limited runs is sold out
    // often; that is a normal state here, not an unfinished product.
    { key: 'stock', label: 'Stok', ok: stock > 0, required: false, message: 'Stok 0 — produk tampil sebagai Stok Habis.' },
    // Same reasoning as the price above, one row down the list, and the same trap: a gift-stock row has
    // no product photo to take. Requiring one made the vial impossible to MANAGE — the row can be
    // created outside the Studio, but every save from either product form aborts while the checklist is
    // unready, so its per-aroma stock could never be corrected from the screen built for exactly that.
    //
    // A rule that describes a normal, correct state as an unfinished product does not protect anything.
    // Nothing renders a vial's image anywhere: isProductVisibleInStorefront keeps the row out of all
    // eleven listings, so there is no card, no gallery and no share preview for a missing photo to spoil.
    { key: 'image', label: 'Gambar', ok: isGift || images.length > 0, required: true, message: 'Tambahkan minimal satu gambar produk.' },
    { key: 'slug', label: 'Slug', ok: Boolean(slug), required: true, message: 'Slug akan dibuat otomatis dari nama produk.' },
    { key: 'description', label: 'Deskripsi', ok: Boolean(String(product.description || '').trim()), required: false, message: 'Deskripsi belum diisi.' },
  ];
  const blocking = items.filter((item) => item.required && !item.ok);
  const warnings = items.filter((item) => !item.required && !item.ok);

  return {
    ready: blocking.length === 0,
    blocking,
    warnings,
    items,
    priceNumber,
    stock,
    slug,
  };
};

/**
 * Where a product lives publicly. This has to be the URL the build PRERENDERS, which is
 * /catalog/<slug> — seo-artifacts writes dist/catalog/<slug>/index.html and puts the same path in the
 * sitemap and the canonical tag.
 *
 * It used to return /products/<slug>. That route exists and renders the same page, but nothing is
 * prerendered there, so the server hands back the generic app shell: site title, stock image, no
 * JSON-LD. WhatsApp and Facebook do not run JavaScript, so a link shared from Studio's "Salin link
 * produk" previewed as "SOLIVAGANT - Artisan Perfumery Atelier" instead of the perfume.
 *
 * One address for every screen since the phone storefront retired (2026-10-31); the old phone address
 * redirects here.
 */
export const getProductStorefrontPath = (product = {}) => {
  const slug = toSlug(product.slug || product.name);
  if (!slug) return '';
  return `/catalog/${slug}`;
};

export const getProductSlugConflicts = (product = {}, products = []) => {
  const slug = toSlug(product.slug || product.name);
  if (!slug) return [];
  return products.filter((item) => (
    String(item.id || '') !== String(product.id || '')
    && toSlug(item.slug || item.name) === slug
  ));
};

export const getProductPublishStatus = (product = {}) => {
  const checklist = getProductPublishChecklist(product);

  if (isProductDraft(product)) {
    return {
      key: 'draft',
      label: 'Draft',
      tone: 'amber',
      reason: 'Draft - tidak tampil di toko.',
      checklist,
    };
  }

  // The gift vial is stock for a present, not something on sale: isProductVisibleInStorefront keeps it
  // out of every listing. It read "Live — Tampil di katalog customer" in the list, with a preview and a
  // copy-link button pointing at a page no buyer is meant to open.
  if (isFreeVialProduct(product)) {
    return {
      key: 'gift',
      label: 'Hadiah',
      tone: 'emerald',
      reason: 'Stok vial hadiah — tidak dijual di katalog, dipilih pembeli di keranjang.',
      checklist,
    };
  }

  if (checklist.stock <= 0) {
    return {
      key: 'stockout',
      label: 'Stok habis',
      tone: 'rose',
      reason: 'Stok 0 - produk belum bisa dibeli.',
      checklist,
    };
  }

  if (!checklist.ready) {
    return {
      key: 'blocked',
      label: 'Belum siap',
      tone: 'amber',
      reason: `Lengkapi: ${checklist.blocking.map((item) => item.label).join(', ')}.`,
      checklist,
    };
  }

  return {
    key: 'live',
    label: 'Live',
    tone: 'emerald',
    reason: 'Tampil di katalog customer.',
    checklist,
  };
};

export const getProductBatchKey = (product = {}) => {
  const tag = splitList(product.tags).find((item) => item.startsWith(PRODUCT_BATCH_TAG_PREFIX));
  return tag ? tag.slice(PRODUCT_BATCH_TAG_PREFIX.length).trim() : '';
};

export const getProductFormulaId = (product = {}) => {
  const tag = splitList(product.tags).find((item) => item.startsWith(PRODUCT_FORMULA_TAG_PREFIX));
  return tag ? tag.slice(PRODUCT_FORMULA_TAG_PREFIX.length).trim() : '';
};

const getProductInternalTagValue = (product = {}, prefix) => {
  const tag = splitList(product.tags).find((item) => item.startsWith(prefix));
  return tag ? tag.slice(prefix.length).trim() : '';
};

/** The product's main photo is a bottle photograph (the Studio checkbox). */
export const productMainPhotoIsBottle = (product = {}) => splitList(product?.tags)
  .some((tag) => tag.trim().toLowerCase() === PRODUCT_MAIN_PHOTO_BOTTLE_TAG.toLowerCase());

export const getVisibleProductTags = (product = {}) => splitList(product.tags).filter((tag) => (
  tag.toLowerCase() !== PRODUCT_DRAFT_TAG.toLowerCase()
  && !isHiddenProductTag(tag)
));

export const getProductBatchDetails = (product = {}) => ({
  batchKey: getProductBatchKey(product),
  batchId: getProductInternalTagValue(product, PRODUCT_BATCH_ID_TAG_PREFIX),
  batchCode: getProductInternalTagValue(product, PRODUCT_BATCH_CODE_TAG_PREFIX),
  formulaId: getProductFormulaId(product),
  targetMl: Number(getProductInternalTagValue(product, PRODUCT_BATCH_TARGET_TAG_PREFIX) || 0),
  bottleMl: Number(getProductInternalTagValue(product, PRODUCT_BATCH_BOTTLE_TAG_PREFIX) || 0),
  dilutionPercent: Number(getProductInternalTagValue(product, PRODUCT_BATCH_DILUTION_TAG_PREFIX) || 0),
  lossPercent: Number(getProductInternalTagValue(product, PRODUCT_BATCH_LOSS_TAG_PREFIX) || 0),
  usableMl: Number(getProductInternalTagValue(product, PRODUCT_BATCH_USABLE_TAG_PREFIX) || 0),
  cogsPerBottle: Number(getProductInternalTagValue(product, PRODUCT_BATCH_COGS_TAG_PREFIX) || 0),
  initialStock: Number(getProductInternalTagValue(product, PRODUCT_BATCH_STOCK_TAG_PREFIX) || 0),
  sku: getProductInternalTagValue(product, PRODUCT_BATCH_SKU_TAG_PREFIX),
  movement: getProductInternalTagValue(product, PRODUCT_BATCH_MOVEMENT_TAG_PREFIX),
  publishedAt: getProductInternalTagValue(product, PRODUCT_BATCH_PUBLISHED_AT_TAG_PREFIX),
});

export const getProductRestockThreshold = (product = {}, fallback = 5) => {
  const rawThreshold = product.restockThreshold ?? getProductInternalTagValue(product, PRODUCT_RESTOCK_THRESHOLD_TAG_PREFIX);
  const threshold = Number(rawThreshold === '' || rawThreshold === null || rawThreshold === undefined ? fallback : rawThreshold);
  return Number.isFinite(threshold) && threshold >= 0 ? threshold : fallback;
};

const serializeStockCorrection = (event = {}) => `${PRODUCT_STOCK_CORRECTION_TAG_PREFIX}${encodeURIComponent(JSON.stringify({
  id: event.id || `stock-${Date.now()}`,
  at: event.at || new Date().toISOString(),
  note: event.note || '',
  actor: event.actor || 'Admin',
  previousStock: Number(event.previousStock || 0),
  nextStock: Number(event.nextStock || 0),
  variants: Array.isArray(event.variants) ? event.variants : [],
}))}`;

const parseStockCorrectionTag = (tag = '') => {
  if (!String(tag).startsWith(PRODUCT_STOCK_CORRECTION_TAG_PREFIX)) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(String(tag).slice(PRODUCT_STOCK_CORRECTION_TAG_PREFIX.length).trim()));
    return {
      id: parsed.id || `stock-${parsed.at || Date.now()}`,
      at: parsed.at || new Date().toISOString(),
      note: parsed.note || '',
      actor: parsed.actor || 'Admin',
      previousStock: Number(parsed.previousStock || 0),
      nextStock: Number(parsed.nextStock || 0),
      variants: Array.isArray(parsed.variants) ? parsed.variants : [],
    };
  } catch {
    return null;
  }
};

export const getProductStockCorrections = (product = {}) => (
  splitList(product.tags)
    .map(parseStockCorrectionTag)
    .filter(Boolean)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
);

// Build a stock-correction audit entry by diffing an edited product form against the saved product.
// Returns null when nothing changed. Shared by the desktop and mobile product forms so both record the
// same audit trail. `form` needs { id, variants, stock?, stockAdjustmentNote? }.
export const buildStockCorrection = ({ form, previousProduct }) => {
  if (!previousProduct) return null;
  const previousVariants = new Map((previousProduct.variants || []).map((variant) => [variant.id || variant.size, variant]));
  const changedVariants = (form.variants || []).map((variant) => {
    const previous = previousVariants.get(variant.id || variant.size) || {};
    const before = Number(previous.stock || 0);
    const after = Number(variant.stock || 0);
    if (before === after) return null;
    return { id: variant.id || variant.size, size: variant.size, before, after };
  }).filter(Boolean);
  const previousStock = Number(previousProduct.stock || 0);
  const nextStock = (form.variants || []).reduce((sum, variant) => sum + Number(variant.stock || 0), 0) || Number(form.stock || 0);
  if (!changedVariants.length && previousStock === nextStock) return null;
  return {
    id: `stock-${Date.now()}`,
    at: new Date().toISOString(),
    actor: 'Admin',
    note: form.stockAdjustmentNote || 'Manual stock correction',
    previousStock,
    nextStock,
    variants: changedVariants,
  };
};

export const normalizeProductImages = (input = {}) => {
  const rawImages = Array.isArray(input.images)
    ? input.images
    : splitList(input.images || input.imageUrls || input.image_urls);
  const imageUrl = String(input.imageUrl || input.image_url || '').trim();
  const images = [...rawImages, imageUrl]
    .map((item) => String(item || '').trim())
    .filter(Boolean);

  return [...new Set(images)];
};

export const createProductVariant = (overrides = {}) => ({
  id: overrides.id || `variant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  size: overrides.size || '30 ml',
  priceNumber: Number(overrides.priceNumber || overrides.price || 0),
  compareAtPriceNumber: Number(overrides.compareAtPriceNumber || overrides.compareAtPrice || 0),
  stock: Number(overrides.stock || 0),
});

const normalizeVariant = (variant, index, fallback = {}) => {
  if (typeof variant === 'string') {
    return createProductVariant({
      id: toSlug(variant) || `variant-${index + 1}`,
      size: variant,
      priceNumber: fallback.priceNumber,
      compareAtPriceNumber: fallback.compareAtPriceNumber,
      stock: fallback.stock,
    });
  }

  return createProductVariant({
    id: variant?.id || toSlug(variant?.size) || `variant-${index + 1}`,
    size: variant?.size || fallback.size || '30 ml',
    priceNumber: parseRupiah(variant?.priceNumber || variant?.price || fallback.priceNumber),
    compareAtPriceNumber: parseRupiah(variant?.compareAtPriceNumber || variant?.compareAtPrice || fallback.compareAtPriceNumber),
    stock: Number(variant?.stock ?? fallback.stock ?? 0),
  });
};

export const normalizeProductVariants = (input = {}) => {
  const fallback = {
    size: input.size || '30 ml',
    priceNumber: parseRupiah(input.priceNumber || input.price),
    compareAtPriceNumber: parseRupiah(input.compareAtPriceNumber || input.compareAtPrice),
    stock: Number(input.stock || 0),
  };
  const rawVariants = Array.isArray(input.variants)
    ? input.variants
    : splitList(input.variants);
  const legacyStringVariants = rawVariants.every((variant) => typeof variant === 'string');
  const variants = rawVariants.length
    ? rawVariants.map((variant, index) => {
      if (legacyStringVariants) {
        const splitStock = Math.floor(fallback.stock / rawVariants.length);
        const remainder = index < (fallback.stock % rawVariants.length) ? 1 : 0;
        return normalizeVariant(variant, index, { ...fallback, stock: splitStock + remainder });
      }
      return normalizeVariant(variant, index, fallback);
    })
    : [normalizeVariant(fallback, 0, fallback)];

  return variants
    .filter((variant) => variant.size)
    .map((variant) => ({
      ...variant,
      priceNumber: Math.max(Number(variant.priceNumber || 0), 0),
      compareAtPriceNumber: Math.max(Number(variant.compareAtPriceNumber || 0), 0),
      stock: Math.max(Number(variant.stock || 0), 0),
    }));
};

export const getProductPriceRange = (variants = []) => {
  const prices = variants.map((variant) => Number(variant.priceNumber || 0)).filter((price) => price > 0);
  if (!prices.length) return 0;
  return Math.min(...prices);
};

/**
 * Which variant represents this product wherever ONE number has to stand for all of them — the catalog
 * card, the JSON-LD Offer, the og:price meta, the saved price_number column.
 *
 * The cheapest, because that is what getProductPriceRange has always displayed. The trap it closes:
 * the forms used to save variants[0]'s price while the storefront rendered the minimum, so the two
 * agreed only while the first variant happened to be the cheapest. Add a smaller size at the end of the
 * list and Google, Facebook and the catalog card each quote a different number from the product page.
 *
 * Price, compare-at price and size all come from here, so the headline always describes one bottle
 * rather than mixing the cheapest price with the first variant's size.
 */
export const getPrimaryVariant = (variants = []) => {
  const priced = variants.filter((variant) => Number(variant?.priceNumber || 0) > 0);
  if (!priced.length) return variants[0] || null;
  return priced.reduce((cheapest, variant) => (
    Number(variant.priceNumber) < Number(cheapest.priceNumber) ? variant : cheapest
  ));
};

export const getProductStockTotal = (variants = []) => variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0);

export const getProductLowStock = (product) => {
  const stock = Number(product?.stock || 0);
  return stock > 0 && stock <= getProductRestockThreshold(product);
};

const findProductForOrderItem = (products, item = {}) => products.find((product) => (
  product.id === item.id
  || product.id === item.productId
  || product.id === item.product_id
  || product.slug === item.productSlug
  || product.slug === item.product_slug
  || product.slug === item.slug
));

const findVariantForOrderItem = (product = {}, item = {}) => {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  return variants.find((variant) => (
    (item.variantId || item.variant_id)
      ? variant.id === (item.variantId || item.variant_id)
      : (variant.size === item.size)
  )) || variants[0] || null;
};

// One list, in utils/orderTotals.js. It used to be spelled out here too, and a duplicate of a rule is
// a rule that holds in one place.

export const validateOrderStock = async (items = []) => {
  const stockItems = items.filter(isStockOrderItem);
  if (!stockItems.length) return { ok: true, issues: [] };

  const editableProducts = await getEditableProducts({ table: PUBLIC_PRODUCTS_VIEW });
  const issues = stockItems.map((item) => {
    const product = findProductForOrderItem(editableProducts, item);
    const variant = product ? findVariantForOrderItem(product, item) : null;
    const requested = Math.max(Number(item.quantity || 1), 0);
    const available = Number(variant?.stock ?? product?.stock ?? 0);

    if (!product) {
      return {
        item,
        productName: item.name || 'Product',
        requested,
        available: 0,
        reason: 'not_found',
      };
    }

    if (!variant || available < requested) {
      return {
        item,
        productName: product.name,
        variantName: item.size || variant?.size || product.size || '',
        requested,
        available,
        reason: 'insufficient',
      };
    }

    return null;
  }).filter(Boolean);

  return { ok: issues.length === 0, issues };
};

const ensureUniqueSlug = (slug, products, currentId) => {
  const usedSlugs = new Set(products.filter((product) => product.id !== currentId).map((product) => product.slug));
  if (!usedSlugs.has(slug)) return slug;

  let index = 2;
  let nextSlug = `${slug}-${index}`;
  while (usedSlugs.has(nextSlug)) {
    index += 1;
    nextSlug = `${slug}-${index}`;
  }
  return nextSlug;
};

export const normalizeProduct = (input, existingProducts = []) => {
  const variants = normalizeProductVariants(input);
  const primaryVariant = variants[0] || createProductVariant();
  const priceNumber = getProductPriceRange(variants) || parseRupiah(input.priceNumber || input.price);
  const stock = getProductStockTotal(variants);
  const images = normalizeProductImages(input);
  const id = input.id || `custom-${Date.now()}`;
  const slug = ensureUniqueSlug(toSlug(input.slug || input.name), existingProducts, id);
  const visualIndex = Math.abs(String(slug).split('').reduce((sum, character) => sum + character.charCodeAt(0), 0)) % FALLBACK_VISUALS.length;
  const parsedVisibleTags = splitList(input.tags)
    .filter((tag) => !isHiddenProductTag(tag));
  const visibleTags = parsedVisibleTags.length ? parsedVisibleTags : ['Custom'];
  const preservedInternalTags = [...splitList(input.tags), ...splitList(input.internalTags)]
    .filter((tag) => PRODUCT_INTERNAL_TAG_PREFIXES.some((prefix) => tag.startsWith(prefix)))
    .filter((tag) => !tag.startsWith(PRODUCT_RESTOCK_THRESHOLD_TAG_PREFIX) && !tag.startsWith(PRODUCT_STOCK_CORRECTION_TAG_PREFIX));
  // The form sends the checkbox as a boolean; a row from the database carries only the tag.
  const bottlePhoto = typeof input.bottlePhoto === 'boolean'
    ? input.bottlePhoto
    : productMainPhotoIsBottle(input) || productMainPhotoIsBottle({ tags: input.internalTags });
  // Same shape as bottlePhoto: the form sends soldIn, a row carries only the "Sold in:" tag.
  const soldIn = soldInOf({ soldIn: input.soldIn, tags: [...splitList(input.tags), ...splitList(input.internalTags)] });
  const restockThreshold = getProductRestockThreshold(input);
  const stockCorrections = Array.isArray(input.stockCorrections) ? input.stockCorrections : getProductStockCorrections(input);

  return {
    id,
    slug,
    name: String(input.name || 'Untitled perfume').trim(),
    category: input.category || 'Uncategorized',
    price: formatRupiah(priceNumber),
    priceNumber,
    compareAtPriceNumber: Number(primaryVariant.compareAtPriceNumber || input.compareAtPriceNumber || 0),
    compareAtPrice: primaryVariant.compareAtPriceNumber ? formatRupiah(primaryVariant.compareAtPriceNumber) : '',
    size: primaryVariant.size || input.size || '30 ml',
    notes: input.notes || 'Custom scent profile',
    // Empty stays empty (eleventh visitor audit, 15 Nov 2026): "Opening note / Heart note / Base note" and
    // "A custom product entry managed from Studio." were printed on three new perfumes' pages, in their
    // search previews and share text — words the shop invented for Dekito. A page hides what is empty.
    topNotes: splitList(input.topNotes),
    heartNotes: splitList(input.heartNotes),
    baseNotes: splitList(input.baseNotes),
    mood: input.mood || 'Profil parfum bespoke',
    description: input.description || '',
    // The English copy, carried through WITHOUT an Indonesian fallback: empty means "not translated
    // yet", and productCopyFor decides what to show. This list is hand-written, so a field that is not
    // named here stops existing at this line — fromDatabaseRow passed all five in and every one of them
    // was dropped right here, which is why filling description_en changed nothing on the page.
    descriptionEn: typeof input.descriptionEn === 'string' ? input.descriptionEn : '',
    notesEn: typeof input.notesEn === 'string' ? input.notesEn : '',
    topNotesEn: splitList(input.topNotesEn),
    heartNotesEn: splitList(input.heartNotesEn),
    baseNotesEn: splitList(input.baseNotesEn),
    concentration: input.concentration || 'Eau de Parfum',
    // Null until the atelier states it. This list is hand-written and drops whatever it does not name,
    // which is how the launch year reached the database, the buyer's view, fromDatabaseRow AND
    // getPublicFragranceCatalog and still never appeared on a page: four explicit allowlists between
    // the row and the screen, and the field has to be written into every one of them.
    launchYear: toLaunchYear(input.launchYear),
    // "Parfum karya" (P2-6): the batch this bottle comes from and photos of the work. All optional; a
    // page shows them only when they are filled in.
    batchLabel: batchParts(input).name,
    batchSize: batchParts(input).size,
    processImages: normalizeProcessImages(input.processImages),
    hasBatchColumns: Boolean(input.hasBatchColumns),
    // "Kamu mungkin suka", picked in Studio (related_slugs). Was only ever set in the static seed file,
    // so for every live product the same-family rule was the whole feature.
    relatedFragrances: splitList(input.relatedFragrances),
    stock,
    variants,
    tags: [
      ...visibleTags,
      ...preservedInternalTags,
      `${PRODUCT_RESTOCK_THRESHOLD_TAG_PREFIX}${restockThreshold}`,
      ...stockCorrections.slice(0, 20).map(serializeStockCorrection),
      ...(bottlePhoto ? [PRODUCT_MAIN_PHOTO_BOTTLE_TAG] : []),
      ...(soldInTag(soldIn) ? [soldInTag(soldIn)] : []),
    ],
    bottlePhoto,
    soldIn,
    intensity: input.intensity || 'Medium',
    wear: normalizeWear(input.wear),
    featured: Boolean(input.featured),
  // A badge, not a scent family. Kept apart from `category` so a perfume can be both Floral and limited.
  limited: Boolean(input.limited),
  // Same shape as `limited`: a badge, not a scent family. See productBadge.js.
  reserve: Boolean(input.reserve),
  testimonials: normalizeTestimonials(input.testimonials),
    popularity: Number(input.popularity || 70),
    visual: input.visual || FALLBACK_VISUALS[visualIndex],
    imageUrl: images[0] || '',
    images,
    source: input.source || 'custom',
    // Preserve the row's own timestamp when we have one — saveCustomProduct uses it as an optimistic lock,
    // and stamping "now" here made every write look current no matter how stale the snapshot was.
    updatedAt: input.updatedAt || input.updated_at || new Date().toISOString(),
  };
};

const toDatabasePayload = (product) => ({
  slug: product.slug,
  name: product.name,
  category: product.category,
  price_number: product.priceNumber,
  size: product.size,
  notes: product.notes,
  top_notes: product.topNotes,
  heart_notes: product.heartNotes,
  base_notes: product.baseNotes,
  mood: product.mood,
  wear: normalizeWear(product.wear),
  description: product.description,
  // The English shop's copy. Read since 2026-09-16 but never written, so it could only be changed in SQL;
  // the forms edit it since 2026-11-02. Empty stays empty: productCopyFor falls back to the Indonesian.
  description_en: product.descriptionEn || null,
  notes_en: product.notesEn || null,
  top_notes_en: product.topNotesEn,
  heart_notes_en: product.heartNotesEn,
  base_notes_en: product.baseNotesEn,
  concentration: product.concentration,
  launch_year: product.launchYear ?? null,
  // Only once the columns exist (supabase/manual/20261115110000_batch_and_process_photos.sql), or when the
  // form holds a value: sending an unknown column would refuse EVERY product save until the SQL is run.
  ...((product.hasBatchColumns || product.batchLabel || product.batchSize || product.processImages?.length) ? {
    batch_label: product.batchLabel || null,
    batch_size: product.batchSize ?? null,
    process_image_urls: product.processImages || [],
  } : {}),
  related_slugs: product.relatedFragrances || [],
  stock: product.stock,
  variants: product.variants,
  tags: product.tags,
  intensity: product.intensity,
  featured: product.featured,
  limited: Boolean(product.limited),
  reserve: Boolean(product.reserve),
  testimonials: normalizeTestimonials(product.testimonials),
  popularity: product.popularity,
  visual: product.visual,
  image_url: product.imageUrl,
  image_urls: product.images,
  source: 'custom',
});

const fromDatabaseRow = (row) => normalizeProduct({
  updatedAt: row.updated_at,
  id: row.id,
  slug: row.slug,
  name: row.name,
  category: row.category,
  priceNumber: row.price_number,
  size: row.size,
  notes: withoutNotesHeading(row.notes),
  topNotes: row.top_notes,
  heartNotes: row.heart_notes,
  baseNotes: row.base_notes,
  mood: row.mood,
  wear: normalizeWear(row.wear),
  description: row.description,
  // English copy. Named explicitly because this list is hand-written: a field not named here simply does
  // not exist downstream, which is how the member price nudge shipped invisible in #147.
  descriptionEn: row.description_en || '',
  notesEn: withoutNotesHeading(row.notes_en),
  topNotesEn: row.top_notes_en || [],
  heartNotesEn: row.heart_notes_en || [],
  baseNotesEn: row.base_notes_en || [],
  relatedFragrances: Array.isArray(row.related_slugs) ? row.related_slugs : [],
  concentration: row.concentration,
  // Null until the atelier states it. Never derived from created_at, which is when this row was made
  // in this app and not when the perfume was released — the two are years apart on the older ones.
  launchYear: row.launch_year ?? null,
  batchLabel: row.batch_label || '',
  batchSize: row.batch_size ?? null,
  processImages: normalizeProcessImages(row.process_image_urls),
  hasBatchColumns: Object.prototype.hasOwnProperty.call(row || {}, 'batch_label'),
  stock: row.stock,
  variants: row.variants,
  tags: row.tags,
  intensity: row.intensity,
  featured: row.featured,
  limited: Boolean(row.limited),
  reserve: Boolean(row.reserve),
  testimonials: normalizeTestimonials(row.testimonials),
  popularity: row.popularity,
  visual: row.visual,
  imageUrl: row.image_url,
  images: row.image_urls,
  source: row.source || 'custom',
}, featuredProducts);

const readStoredProducts = () => {
  if (typeof window === 'undefined') return [];

  try {
    const value = window.localStorage.getItem(PRODUCT_CATALOG_STORAGE_KEY);
    return value ? JSON.parse(value) : [];
  } catch (error) {
    return [];
  }
};

const readLastValidProducts = () => {
  if (typeof window === 'undefined') return [];

  try {
    const value = window.localStorage.getItem(PRODUCT_CATALOG_LAST_VALID_STORAGE_KEY);
    const parsed = value ? JSON.parse(value) : null;
    const products = Array.isArray(parsed?.products) ? parsed.products : parsed;
    return Array.isArray(products) ? products : [];
  } catch (error) {
    return [];
  }
};


const upsertStoredProduct = (product) => {
  if (typeof window === 'undefined' || !product?.id) return;
  const storedProducts = readStoredProducts();
  const nextProducts = storedProducts.some((item) => item.id === product.id)
    ? storedProducts.map((item) => (item.id === product.id ? product : item))
    : [product, ...storedProducts];
  cacheFetchedProducts(nextProducts);
};

const removeStoredProduct = (id) => {
  if (typeof window === 'undefined' || !id) return;
  cacheFetchedProducts(readStoredProducts().filter((product) => product.id !== id));
};


const cacheLastValidProducts = (products) => {
  if (typeof window === 'undefined' || !Array.isArray(products) || products.length === 0) return;
  window.localStorage.setItem(PRODUCT_CATALOG_LAST_VALID_STORAGE_KEY, JSON.stringify({
    cachedAt: new Date().toISOString(),
    products,
  }));
};

const cacheFetchedProducts = (products) => {
  if (typeof window === 'undefined' || !Array.isArray(products) || products.length === 0) return;
  window.localStorage.setItem(PRODUCT_CATALOG_STORAGE_KEY, JSON.stringify(products));
  cacheLastValidProducts(products);
};

const withTimeout = (promise, timeoutMs, timeoutMessage) => {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    window.clearTimeout(timeoutId);
  });
};

const PREFETCH_CACHE_TTL_MS = 30000;

let catalogProductsRequest = null;
let catalogProductsWarmCache = null;
let catalogProductsWarmCacheAt = 0;

const dispatchProductsUpdated = () => {
  if (typeof window === 'undefined') return;
  catalogProductsRequest = null;
  catalogProductsWarmCache = null;
  catalogProductsWarmCacheAt = 0;
  window.dispatchEvent(new CustomEvent('dekito:products-updated'));
};

export const getCatalogProducts = () => {
  return readStoredProducts().length ? readStoredProducts() : readLastValidProducts();
};

export const getLocalCatalogProducts = () => getCatalogProducts();

// The public storefront reads storefront_products_public: the same columns, minus draft rows and minus the
// internal tags (COGS, batch ids, stock corrections…). The table itself is admin-only under RLS, and an RLS
// refusal answers 200 with zero rows — so a non-admin reading the table would see an empty catalog, not an
// error. Admin pages keep reading the table; view rows never enter the admin cache (they lack the internal
// tags a product save must carry forward).
export const PUBLIC_PRODUCTS_VIEW = 'storefront_products_public';

/** Non-enumerable so it survives being handed around but never reaches a payload or a render. */
const markStale = (products, stale) => {
  if (!Array.isArray(products)) return products;
  Object.defineProperty(products, 'stale', { configurable: true, enumerable: false, value: Boolean(stale) });
  return products;
};

export const getEditableProducts = async ({ useLastValidFallback = true, timeoutMs = 5000, table = 'storefront_products' } = {}) => {
  const fetchMonitor = beginMobileFetchMonitor('storefront-products', {
    thresholdMs: 2200,
    metadata: { timeoutMs },
  });

  try {
    const query = supabase
      .from(table)
      .select('*')
      .order('created_at', { ascending: false });

    const { data, error } = typeof window === 'undefined'
      ? await query
      : await withTimeout(query, timeoutMs, 'Storefront products request timed out');

    if (error) {
      throw error;
    }

    // No local merge. mergeLocalFallbackProducts used to splice `custom-*` products — the ones the old
    // save fallback invented — back into the fetched catalog, and cacheFetchedProducts then wrote them
    // straight back to localStorage, so a phantom re-appeared on every fetch forever. With the fallback
    // gone this is self-healing: the first successful fetch overwrites the cache with real rows only.
    const products = (data || []).map(fromDatabaseRow);
    if (table === 'storefront_products') cacheFetchedProducts(products);
    fetchMonitor.finish('success', { count: products.length });
    // Explicitly not stale: a fresh read must clear the flag, or a single failure marks the catalogue
    // stale for the rest of the session even after the connection comes back.
    return markStale(products, false);
  } catch (error) {
    console.warn('Using local storefront products fallback:', error.message || error);
    const fallbackProducts = useLastValidFallback ? readLastValidProducts() : [];
    const products = fallbackProducts.length ? fallbackProducts : readStoredProducts();
    fetchMonitor.finish('fallback', {
      count: products.length,
      error: error.message || String(error),
    });
    // Marked, not silent. This catalogue came out of this browser's own storage because the server could
    // not be reached, so its prices and descriptions are as old as the last successful visit. Dekito hit
    // exactly this through a VPN and was shown a product description replaced two days earlier — the
    // server no longer held that text anywhere. A buyer cannot tell, and will add a stale price to a
    // cart the server then prices properly at checkout.
    return markStale(products, true);
  }
};

export const getCatalogProductsAsync = async () => {
  return getEditableProducts({ useLastValidFallback: true, timeoutMs: 4200, table: PUBLIC_PRODUCTS_VIEW });
};

export const prefetchCatalogProducts = ({ force = false } = {}) => {
  const cacheIsFresh = catalogProductsWarmCache && Date.now() - catalogProductsWarmCacheAt < PREFETCH_CACHE_TTL_MS;
  if (!force && cacheIsFresh) {
    return Promise.resolve(catalogProductsWarmCache);
  }

  if (!catalogProductsRequest || force) {
    catalogProductsRequest = getCatalogProductsAsync().then((products) => {
      catalogProductsWarmCache = products;
      catalogProductsWarmCacheAt = Date.now();
      return products;
    }).finally(() => {
      catalogProductsRequest = null;
    });
  }

  return catalogProductsRequest;
};


/**
 * Writes the member and export prices that follow this product's retail price.
 *
 * Never throws. The product is already saved by the time this runs, so turning a tier-price failure into
 * a thrown error would tell the admin their product did not save when it did. It reports instead: the
 * caller gets counts and named failures, and the forms put that in front of the person who can fix it.
 * Silence would be the one unacceptable outcome — this repo has shipped "saved" that meant "refused"
 * several times, and money is exactly where that must not happen again.
 */
const applyAutoTierPrices = async ({ product, previousProduct }) => {
  try {
    const { rows, schemaReady } = await listTierPricesForProduct(product.id);
    if (!schemaReady) return { written: 0, kept: 0, failures: [], schemaReady: false };

    const { writes, kept } = planAutoTierPrices({ product, previousProduct, savedRows: rows });
    const failures = [];
    let written = 0;

    for (const write of writes) {
      try {
        await saveTierPrice({
          productId: product.id,
          variantId: write.variantId,
          tier: write.tier,
          priceNumber: write.priceNumber,
        });
        written += 1;
      } catch (error) {
        failures.push(`${write.tier}${write.variantId ? ` (${write.variantId})` : ''}: ${error.message}`);
      }
    }

    return { written, kept: kept.length, failures, schemaReady: true };
  } catch (error) {
    return { written: 0, kept: 0, failures: [error.message || String(error)], schemaReady: true };
  }
};

export const saveCustomProduct = async (input) => {
  const editableProducts = await getEditableProducts();
  const product = normalizeProduct(input, [...featuredProducts, ...editableProducts]);
  const payload = toDatabasePayload(product);

  try {
    const isUpdate = Boolean(product.id) && !String(product.id).startsWith('custom-');
    // Optimistic lock on update: this is a blind full-row write, so a form opened before an order deducted
    // stock used to save the pre-order variants back and silently resurrect the sold units. Refuse the
    // write instead of clobbering, and tell the admin to reload (audit round 7).
    const expectedUpdatedAt = isUpdate ? (input.updatedAt || input.updated_at || '') : '';
    let query = isUpdate
      ? supabase.from('storefront_products').update(payload).eq('id', product.id)
      : supabase.from('storefront_products').insert(payload);
    if (expectedUpdatedAt) {
      query = query.eq('updated_at', expectedUpdatedAt);
    }

    const { data, error } = await query.select('*').maybeSingle();

    if (error) {
      throw error;
    }

    if (!data && expectedUpdatedAt) {
      const conflict = new Error(`${product.name} sudah berubah di tempat lain (kemungkinan stok terpotong order baru). Muat ulang halaman sebelum menyimpan.`);
      conflict.code = PRODUCT_STALE_WRITE;
      throw conflict;
    }

    const savedProduct = fromDatabaseRow(data);
    upsertStoredProduct(savedProduct);
    dispatchProductsUpdated();

    // Member and export prices follow the retail price from here. Done after the product write, never
    // before: a tier price for a product that failed to save is a price attached to nothing.
    //
    // It lives in this service rather than in the four screens that call it — the two product forms and
    // the two batch pages — because a rule repeated four times is a rule that holds in three.
    const autoTierPrices = await applyAutoTierPrices({
      product: savedProduct,
      previousProduct: editableProducts.find((candidate) => candidate.id === savedProduct.id) || null,
    });
    return { ...savedProduct, autoTierPrices };
  } catch (error) {
    if (error?.code === PRODUCT_STALE_WRITE) {
      throw error;
    }
    // No local-draft fallback. It wrote the product to localStorage and returned it as if saved, and
    // mergeLocalFallbackProducts then showed that phantom in the admin's own catalog list — so a product
    // refused by RLS, blocked by an expired session or rejected by a constraint all looked live to the
    // one person who could have fixed it (audit round 9).
    throw new Error(`${product.name} gagal disimpan ke server: ${error.message || 'penyebab tidak diketahui'}. Produk BELUM tersimpan — muat ulang halaman dan coba lagi.`);
  }
};

/**
 * A finished batch adds its bottles to a product that already exists (17 Nov 2026), instead of minting a
 * second draft of the same perfume. Writes `variants`, `stock` and `tags` only, never through
 * saveCustomProduct: that path also fills in missing member/export prices, and a restock must not touch a
 * price. Guarded by the row's updated_at, so an order that cut stock in between is never written over.
 */
export const restockProductFromBatch = async ({ productId, variantId, bottles, note }) => {
  const { data: row, error: readError } = await supabase
    .from('storefront_products')
    .select('id, name, stock, variants, tags, updated_at')
    .eq('id', productId)
    .maybeSingle();
  if (readError) throw new Error(`Produk tujuan gagal dibaca: ${readError.message}`);

  const plan = planBatchRestock({ row, variantId, bottles, note });
  const tags = [...splitList(row.tags), serializeStockCorrection(plan.correction)];
  const { data, error } = await supabase
    .from('storefront_products')
    .update({ variants: plan.variants, stock: plan.stock, tags })
    .eq('id', productId)
    .eq('updated_at', row.updated_at)
    .select('*')
    .maybeSingle();
  if (error) throw new Error(`Stok gagal ditambah: ${error.message}`);
  // Zero rows: the product changed after it was read (an order cut its stock), or RLS refused. Either way
  // nothing was written, and saying "added" would be a lie.
  if (!data) {
    throw new Error(`${row.name} berubah saat stok mau ditambah, atau sesi admin belum terverifikasi. Stok BELUM bertambah — muat ulang lalu coba lagi.`);
  }
  const saved = fromDatabaseRow(data);
  upsertStoredProduct(saved);
  dispatchProductsUpdated();
  return saved;
};

// Tagging writes one column, not the whole row. saveCustomProduct is a blind full-row write guarded by
// an optimistic lock on updated_at — right for the product form, wrong here: a tagging page held open
// while an order deducts stock would either refuse every save or, without the lock, write the pre-order
// variants back and resurrect sold units. Touching only `wear` cannot do either.
export const saveProductWear = async (productId, wear) => {
  const normalized = normalizeWear(wear);
  const { data, error } = await supabase
    .from('storefront_products')
    .update({ wear: normalized })
    .eq('id', productId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Tag gagal disimpan: ${error.message}`);
  }
  // Zero rows is an RLS refusal answering 200 with no error, not a missing product: the id came from a
  // row this session just read. Reporting it as saved is how a tag silently fails to reach the shop.
  if (!data) {
    throw new Error('Tag tidak tersimpan di server. Sesi admin mungkin belum terverifikasi authenticator — muat ulang, verifikasi, lalu coba lagi.');
  }

  return normalized;
};

/**
 * The featured flag alone, for the curation screen. Written the way saveProductWear is: zero rows back is
 * an RLS refusal answering 200 with no error, not a missing product — the id came from a row this session
 * just read. Reporting that as saved is how a change silently fails to reach the shop.
 */
export const saveProductFeatured = async (productId, featured) => {
  const { data, error } = await supabase
    .from('storefront_products')
    .update({ featured: Boolean(featured) })
    .eq('id', productId)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`Status pilihan gagal disimpan: ${error.message}`);
  if (!data) {
    throw new Error('Status pilihan tidak tersimpan di server. Sesi admin mungkin belum terverifikasi authenticator — muat ulang, verifikasi, lalu coba lagi.');
  }
  return Boolean(featured);
};

// The files a deleted product leaves behind. Best-effort and never awaited: storage failing must not
// turn a completed delete into a reported failure, and the row is already gone by the time this runs.
const forgetProductImages = (urls) => {
  if (!urls?.length) return;
  deleteProductImages(urls).catch((cleanupError) => {
    console.warn('Product image cleanup skipped:', cleanupError.message || cleanupError);
  });
};

export const deleteCustomProduct = async (id) => {
  // A `custom-*` id never reached the database — it is a leftover from the old save fallback, which
  // invented one whenever a save failed. storefront_products.id is a uuid, so sending that id to
  // PostgREST answers 22P02 rather than deleting anything; evicting it locally IS the whole delete.
  // Without this branch those leftovers would become permanently undeletable now that failures throw.
  if (String(id).startsWith('custom-')) {
    // Its images were uploaded to the bucket even though the row never existed, so they orphan too.
    const stored = readStoredProducts().find((product) => String(product?.id) === String(id));
    removeStoredProduct(id);
    dispatchProductsUpdated();
    forgetProductImages(stored?.image_urls || stored?.images);
    return;
  }

  // The images come back from the row that is actually deleted rather than from whatever the caller was
  // holding: this used to live in the page, so deleting a product from the PHONE left every one of its
  // files in the bucket forever — unreachable, because the row that named them was gone.
  const { data, error } = await supabase
    .from('storefront_products')
    .delete()
    .eq('id', id)
    .select('id, image_urls');

  if (error) {
    throw new Error(`Produk gagal dihapus: ${error.message}`);
  }
  // Zero rows means RLS refused it (200 + empty, error === null). The old catch dropped the product from
  // localStorage and reported success, so the admin deleted its images from storage while the row stayed
  // live in the public catalog — and only that browser thought it was gone.
  if (!data?.length) {
    throw new Error('Produk tidak terhapus di server. Muat ulang halaman — sesi admin mungkin sudah kedaluwarsa.');
  }

  removeStoredProduct(id);
  dispatchProductsUpdated();
  // Only now: the zero-row throw above is what proves the row is gone. Deleting the files first would
  // strip the pictures off a product that RLS had refused to delete and that is still in the catalogue.
  forgetProductImages(data[0]?.image_urls);
};

export const deductInventoryForOrder = async (order) => {
  if (!order || order.inventoryDeducted || !Array.isArray(order.items)) {
    return [];
  }

  const stockItems = order.items.filter(isStockOrderItem);
  if (!stockItems.length) return [];

  try {
    const orderId = order.id || order.orderNumber || order.order_number;
    const { data, error } = await supabase.rpc('storefront_deduct_inventory_for_order', {
      p_order_id: orderId,
    });

    if (error) {
      throw error;
    }

    const events = Array.isArray(data) ? data : [];
    dispatchProductsUpdated();
    return events;
  } catch (error) {
    // No client fallback. The old path re-read and re-saved product rows from the browser; UPDATE on
    // storefront_products is admin-only, so for everyone else it did nothing and reported success
    // (audit round 9, P-4). The RPC is the only way stock moves.
    throw new Error(error.message || 'Gagal mengurangi stok untuk order ini');
  }
};

export const restoreInventoryForOrder = async (order, reason = 'Order cancelled/payment failed stock released') => {
  if (!order || !order.inventoryDeducted || !Array.isArray(order.inventoryEvents)) {
    return [];
  }

  const deductibleEvents = order.inventoryEvents.filter((event) => (
    Number(event.quantity || 0) > 0
    && event.type !== 'restore'
    && event.direction !== 'in'
  ));
  if (!deductibleEvents.length) return [];

  try {
    const orderId = order.id || order.orderNumber || order.order_number;
    const { data, error } = await supabase.rpc('storefront_restore_inventory_for_order', {
      p_order_id: orderId,
      p_reason: reason,
    });

    if (error) {
      throw error;
    }

    const events = Array.isArray(data) ? data : [];
    dispatchProductsUpdated();
    return events;
  } catch (error) {
    // No client fallback, for the same reason deductInventoryForOrder has none — "the RPC is the only way
    // stock moves" — and for one more that made this side the worse of the two.
    //
    // The fallback re-read every editable product, restored the units in memory, and saved the changed ones
    // with `Promise.all`. That rejects on the FIRST failure, so a half-finished restore left some products
    // holding their units back and the rest already returned, and then THREW — so the caller never reached
    // markOrderInventoryRestored. The order kept inventory_deducted = true with its stock partly handed
    // back, and the next cancel, expiry or delete restored the same units a second time. That function's own
    // comment says exactly this: "a flag left true lets a second cancel restore the same units again."
    //
    // The deduct side's fallback merely did nothing and reported success (audit round 9, P-4). This one did
    // something and reported failure, which is how stock gets invented.
    //
    // Measured 2026-10-02 against the live database: storefront_restore_inventory_for_order is one of the
    // 31 RPCs registered in production, so the condition the fallback was written for does not hold — and
    // every way the RPC can fail (no network, RLS refusal, the function gone) breaks the fallback too,
    // because it needs the same connection and the same admin rights to write the same table.
    throw new Error(error.message || 'Gagal mengembalikan stok untuk order ini');
  }
};
