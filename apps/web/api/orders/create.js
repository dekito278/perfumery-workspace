// Authoritative order creation (finding #1/#2). Recomputes every price server-side from the DB so a
// crafted client can't underpay. Reuses the service-role pattern from api/orders/expire-reservations.js
// and the isomorphic builders/validators in src/utils (import-free, safe to import here).
//
// STAGING-GATED. The frontend IS wired to POST here (useCheckoutFlow.submitOrder + createBespokeRequest,
// gated on authoritativeOrdersEnabled / VITE_AUTHORITATIVE_ORDERS), but this endpoint enforces nothing
// against tampering until the direct-insert bypass is removed. Two switches remain (see
// docs/server-side-drafts/08_rollout_runbook.md):
//   1. VITE_AUTHORITATIVE_ORDERS=true  → checkout prefers this endpoint (falls back to a client-priced
//      direct insert if it errors — so the flag ALONE does not close tampering).
//   2. `revoke insert on public.storefront_orders from anon;` (07_orders_anon_insert_revoke.sql) → the
//      actual enforcement: it kills the direct-insert fallback, so a tampered order can't be inserted.
// Verify on staging first (curl a tampered price → the stored subtotal must match the server recompute).

import process from 'node:process';
import { Buffer } from 'node:buffer';
import { buildBespokeCheckoutDraft, buildBespokeItem, buildBespokeNotes } from '../../src/utils/bespokeOrder.js';
import { DEFAULT_SITE_FACTS, normalizeSiteFacts } from '../../src/data/siteFacts.js';
import { validateVoucher } from '../../src/utils/voucherValidation.js';
import { isWelcomeVoucher } from '../../src/utils/memberOffer.js';
import { applyShippingPromotionToRates } from '../../src/utils/shippingPromotion.js';
import {
  destinationSearchTerms, javaClaimIsContradicted, javaClaimNeedsProof, provinceForDestinationId,
} from '../../src/utils/shippingZoneClaim.js';
import { sanitizeClientContext } from '../../src/utils/clientContext.js';
import { resolveTierPrice, tierPricesForLine, indexTierPrices } from '../../src/utils/tierPrice.js';
import { DEFAULT_ITEM_WEIGHT_GRAM, totalItemWeightGram } from '../../src/utils/itemWeight.js';
import { isDiscoverySet, weighSetLines } from '../../src/utils/discoverySet.js';
import { WIRE_BANK } from '../../src/data/wireBank.js';
import { FREE_VIAL_LINE_QUANTITY, FREE_VIAL_PRICE_LABEL, FREE_VIAL_TAG, freeVialProblem, isFreeVialProduct, weighFreeVialLines } from '../../src/utils/freeVial.js';
import { sendOrderAlert } from '../../src/utils/orderNotifier.js';
import { asCustomerCode } from '../../src/utils/customerCode.js';
import { isInternalErrorMessage } from '../../src/utils/publicErrorMessage.js';
import { randomBytes } from 'node:crypto';
import { quoteInternationalOrder } from '../../src/utils/internationalOrder.js';
import { countryNameFor } from '../../src/utils/shippingDestination.js';
import { composeInternationalAddress, missingInternationalField } from '../../src/utils/internationalAddress.js';
import { createPaymentToken } from '../../src/utils/paymentLinkToken.js';
import { buildServerOrderText, buyerNoteFrom } from '../../src/utils/orderText.js';
import { isSoldInShop } from '../../src/utils/soldIn.js';

const jsonResponse = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
};

const rupiah = (value) => `Rp ${new Intl.NumberFormat('id-ID').format(Number(value || 0))}`;

const getSupabaseRest = () => {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  return {
    restUrl: `${url.replace(/\/$/, '')}/rest/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  };
};

const sbSelect = async (path) => {
  const { restUrl, headers } = getSupabaseRest();
  const r = await fetch(`${restUrl}/${path}`, { headers });
  if (!r.ok) throw new Error(`Supabase read failed: ${await r.text()}`);
  return r.json();
};

const sbRpc = async (fn, body) => {
  const { restUrl, headers } = getSupabaseRest();
  const r = await fetch(`${restUrl}/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Supabase rpc ${fn} failed: ${await r.text()}`);
  return r.json();
};

// Reads a relation that may not exist yet: the migrations here are applied by hand, and until they are,
// every buyer is simply retail. A missing table or column is not an error.
//
// EVERY OTHER failure is. The catch-all this replaces had a headline about unapplied migrations and a
// subject of "anything at all", and all three callers price or gate on the answer: an empty array is
// read as retail tier, no tier prices, and no voucher redemptions. So a Supabase read that merely
// blipped charged a member the RETAIL price for every line — the exact case the tier-price caller's own
// comment calls "the worst version of two implementations disagreeing", a buyer shown one price and
// charged another — and nothing compares the total against what she confirmed on screen.
//
// Measured before narrowing this: storefront_customers.tier, storefront_voucher_usage_records.auth_user_id
// and storefront_product_prices all exist in production today, so the delay this was written for is over
// and nothing routine reaches the swallow any more.
const MISSING_RELATION = /42P01|42703|PGRST20[45]|does not exist|Could not find the (table|column)/i;

// The bespoke lead time the buyer agreed to, as Dekito set it in Studio (Fakta Toko), for the brief's
// record. A failed read must not stop an order: it falls back to the default, which is also what the
// page shows when its own read fails.
const bespokePreorderDays = async () => {
  try {
    const rows = await sbSelect('storefront_site_settings?select=facts&id=eq.default');
    return normalizeSiteFacts(rows?.[0]?.facts).bespokeDays;
  } catch {
    return DEFAULT_SITE_FACTS.bespokeDays;
  }
};

const sbSelectOptional = async (path) => {
  try {
    return await sbSelect(path);
  } catch (error) {
    if (MISSING_RELATION.test(String(error?.message || ''))) return [];
    throw error;
  }
};

// Who is buying, taken from their own access token and nothing else. The customer code the browser sends
// is printed on every invoice, so resolving a tier from it would let anyone paste a reseller's code and
// buy at reseller prices. No token, or a token that does not verify, is retail.
// Returns the account id as well as the tier: a per-account voucher limit can only be counted against a
// verified identity, and this is the only place one exists. ANON is the safe answer for both — retail
// prices, and no account, which a per-account voucher refuses rather than waves through.
const ANONYMOUS_BUYER = { tier: 'retail', authUserId: null };

const resolveBuyer = async (req) => {
  const header = String(req.headers?.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return ANONYMOUS_BUYER;

  let verified = '';

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return ANONYMOUS_BUYER;

  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return ANONYMOUS_BUYER;
    const user = await response.json();
    if (!user?.id) return ANONYMOUS_BUYER;

    verified = user.id;
  } catch {
    // A token that does not verify is retail, deliberately: that is the whole point of not trusting the
    // customer code the browser sends. Reached only while the identity is still unknown.
    return ANONYMOUS_BUYER;
  }

  // Past this line the identity is PROVEN. A failed status read refuses the order instead of guessing a
  // price — the same call this endpoint already makes for an invalid voucher: refuse, and let checkout
  // re-price, rather than charge more (or less) than the buyer confirmed.
  //
  // storefront_member_status is the rule the storefront displays with (member code, paid order, legacy,
  // or an admin-set tier; reseller unchanged). Until its migration runs, the old rule answers here AND in
  // the browser — signed in = member — so the two readers keep agreeing on either side of the switch.
  try {
    const rows = await sbRpc('storefront_member_status', { p_auth_user_id: verified });
    const row = Array.isArray(rows) ? rows[0] : rows;
    const percent = Number(row?.member_percent);
    return {
      tier: ['member', 'reseller'].includes(row?.tier) ? row.tier : 'retail',
      memberPercent: Number.isFinite(percent) && percent > 0 ? percent : null,
      // A member before (and apart from) their code pays the cheaper of the two. Read exactly as the
      // storefront reads it (tierPricingService.getMyPriceTier): absent = false.
      keepsMemberPrice: row?.keeps_member_price === true,
      authUserId: verified,
    };
  } catch (error) {
    if (!/PGRST202|42883|does not exist|schema cache/i.test(String(error?.message || ''))) throw error;
  }
  const rows = await sbSelectOptional(
    `storefront_customers?auth_user_id=eq.${encodeURIComponent(verified)}&select=tier&limit=1`,
  );
  return { tier: rows?.[0]?.tier === 'reseller' ? 'reseller' : 'member', memberPercent: null, keepsMemberPrice: false, authUserId: verified };
};

// How much of this code the account has already redeemed. Advisory: it lets checkout be refused with the
// right message before an order exists, but storefront_record_voucher_usage is what actually enforces
// the limit, inside the lock. A missing auth_user_id column (migration not applied) reads as 0, which is
// exactly right — without the column there is no per-account limit to enforce either. A read that FAILED
// no longer reads as 0: it used to let the pre-check pass and leave the refusal to the lock below, where
// the buyer was told the quota had run out.
const countAccountRedemptions = async (code, authUserId) => {
  if (!authUserId) return 0;
  const rows = await sbSelectOptional(
    `storefront_voucher_usage_records?voucher_code=eq.${encodeURIComponent(code)}`
    + `&auth_user_id=eq.${encodeURIComponent(authUserId)}&select=amount`,
  );
  return (rows || []).reduce((sum, row) => sum + (Number(row?.amount) || 0), 0);
};

// Paid, not-cancelled orders of this account: through its linked customer record (the rule member status
// uses) or the account written on the order itself. Only the welcome code asks. null = could not count,
// which refuses the code rather than waving it through.
const countPaidOrders = async (authUserId) => {
  if (!authUserId) return 0;
  try {
    const id = encodeURIComponent(authUserId);
    const customers = await sbSelect(`storefront_customers?auth_user_id=eq.${id}&select=id`);
    const ids = (customers || []).map((row) => row?.id).filter(Boolean);
    const owners = [`client_context->>buyer_account.eq.${authUserId}`];
    if (ids.length) owners.push(`customer_id.in.(${ids.join(',')})`);
    const rows = await sbSelect(
      `storefront_orders?payment_status=eq.paid&status=neq.cancelled&or=(${encodeURIComponent(owners.join(','))})&select=id&limit=1`,
    );
    return (rows || []).length;
  } catch (error) {
    console.warn('countPaidOrders failed:', error?.message || error);
    return null;
  }
};

// Why a voucher was refused, in words the buyer can act on.
//
// storefront_record_voucher_usage raises THREE different things, and this endpoint used to answer all of
// them with "kemungkinan kuota habis" — the global-quota wording. The two it got wrong both mattered:
// a buyer who was not signed in was told the code had run out, so the one thing that would have fixed it
// (signing in, which is also what the member price is for — see the migration that added the rule) read
// as pointless; and a buyer who had already redeemed it was sent to look for another code.
//
// An allowlist, not an echo: a database error message is not something to forward to a buyer, and the
// generic line stays the default for anything unrecognised. Matched on the part of each raise that
// carries no interpolated value, so a code with an unlucky name cannot change which branch fires.
const VOUCHER_REFUSAL_MESSAGES = [
  ['hanya untuk pembeli yang masuk', (code) => `Voucher ${code} hanya untuk pembeli yang masuk ke akunnya. Masuk dengan Google dulu.`],
  ['sudah dipakai di akun ini', (code) => `Voucher ${code} sudah pernah dipakai di akun ini.`],
  ['Kuota voucher sudah habis', (code) => `Voucher ${code} sudah habis kuotanya. Checkout ulang tanpa voucher tersebut.`],
];

const voucherRefusalMessage = (error, code) => {
  const raised = String(error?.message || '');
  const matched = VOUCHER_REFUSAL_MESSAGES.find(([signature]) => raised.includes(signature));
  return matched
    ? matched[1](code)
    : `Voucher ${code} sudah tidak tersedia (kemungkinan kuota habis). Checkout ulang tanpa voucher tersebut.`;
};

// --- authoritative price recompute (never trust a client price) ------------------------------------

// This endpoint is unauthenticated and reserves stock, so an unbounded item list is an amplifier: each
// line costs its own sequential Supabase read, and every accepted order holds inventory until the daily
// sweep. The caps are far above any real order (the shop sells perfume by the bottle) — they exist to
// bound the work one request can ask for, not to police buyers (audit round 9).
const MAX_ORDER_LINES = 50;
const MAX_LINE_QUANTITY = 100;

const priceCatalogItems = async (items = [], buyerTier = 'retail', memberPercent = null, keepsMemberPrice = false) => {
  if (items.length > MAX_ORDER_LINES) {
    throw new Error(`Order has too many item lines (${items.length}, max ${MAX_ORDER_LINES})`);
  }
  let subtotal = 0;
  const vialVariantIds = [];
  let bottles = 0;
  const resolved = [];
  for (const line of items) {
    const slug = String(line.productSlug || line.product_slug || line.slug || '').trim();
    const qty = Math.max(1, Math.round(Number(line.quantity || 1)));
    if (!Number.isFinite(qty) || qty > MAX_LINE_QUANTITY) {
      throw new Error(`Quantity out of range for ${slug || 'item'} (max ${MAX_LINE_QUANTITY})`);
    }
    if (!slug) throw new Error('Item missing productSlug');
    const rows = await sbSelect(`storefront_products?slug=eq.${encodeURIComponent(slug)}&select=id,slug,name,category,price_number,variants,tags,reserve`);
    const product = rows?.[0];
    if (!product) throw new Error(`Unknown product: ${slug}`);
    // Studio → "Dijual di": a perfume sold abroad only is not on sale here (utils/soldIn.js).
    if (!isSoldInShop(product, false)) throw new Error(`Unknown product: ${slug}`);
    let unitPrice = Number(product.price_number || 0);
    let size = line.size || null;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variantRef = line.variantId || line.variant_id || '';
    // Match the same way findVariantForOrderItem does: by id when given, else by size.
    const variant = variants.find((v) => (variantRef ? (v.id === variantRef) : (v.size === line.size)));
    if (variantRef && !variant) throw new Error(`Unknown variant ${variantRef} for ${slug}`);
    // Products carry their real price on variants; if the product has variants but the client's
    // size/variantId matches none, refuse rather than silently charging the base price_number.
    if (variants.length && !variant) throw new Error(`No matching variant for ${slug} (size "${line.size || ''}")`);
    if (variant) {
      unitPrice = Number(variant.priceNumber ?? variant.price_number ?? product.price_number ?? 0);
      size = variant.size || size;
    }

    // The buyer's tier price, from the same rule the storefront displays with — a buyer shown one price
    // and charged another is the worst version of two implementations disagreeing. `overseas` is false:
    // overseas sales are quoted by hand and entered in Studio, they do not come through this endpoint.
    const tierRows = await sbSelectOptional(
      // `select=*` on purpose, not a column list. The scheduled-price column (effective_at) arrives with
      // a migration, and PostgREST answers 400 for a column it does not have yet — naming it here would
      // have broken order creation on any deploy that landed before the migration ran. A star over at
      // most three rows per product costs nothing and cannot be out of step with the schema.
      `storefront_product_prices?product_id=eq.${encodeURIComponent(product.id)}&select=*`,
    );
    // And the SCHEDULED prices, which live in their own table because the one above has
    // unique (product_id, variant_id, tier) and cannot hold today's member price and November's at the
    // same time. sbSelectOptional swallows a missing table, so this endpoint keeps working before the
    // migration runs — it simply finds nothing scheduled.
    const scheduledRows = await sbSelectOptional(
      `storefront_price_schedule?product_id=eq.${encodeURIComponent(product.id)}&select=*`,
    );
    // A member code prices from retail alone, so it applies even to a product with no tier rows at all —
    // except a Reserve bottle, whose member price is its price (Dekito, 14 Nov 2026, for Ambar Segara).
    // The catalogue the buyer sees applies the same exception (utils/tierPricedCatalog.js).
    const lineMemberPercent = product.reserve ? null : memberPercent;
    // The line's retail price, kept beside what the buyer pays: the welcome code never stacks on a
    // member price, and needs the retail figure to tell how much the member price already saved.
    let retailUnitPrice = unitPrice;
    if (tierRows.length || scheduledRows.length || (buyerTier === 'member' && lineMemberPercent)) {
      // The SERVER's clock decides when a price changes, never the buyer's device. indexTierPrices drops
      // rows whose effective_at has not arrived and, among those in force, keeps the latest — without
      // that second rule the winner was whichever row this query happened to return last.
      const index = indexTierPrices(
        [...tierRows, ...scheduledRows].map((row) => ({ ...row, slug })),
        { asOf: Date.now() },
      );
      const linePrices = tierPricesForLine(index, slug, variant?.id || '');
      retailUnitPrice = resolveTierPrice({ retailPrice: unitPrice, tierPrices: linePrices, tier: 'retail', overseas: false });
      unitPrice = resolveTierPrice({
        retailPrice: unitPrice,
        tierPrices: linePrices,
        tier: buyerTier,
        overseas: false,
        memberPercent: lineMemberPercent,
        keepsMemberPrice,
      });
    }

    // The gift, decided from the product's own tags rather than from anything the client sent. Three
    // things follow, and all three are server-side because all three are worth tampering with: it costs
    // nothing whatever the variant says, each vial line is ONE vial whatever quantity it claims, and the
    // number of vials is checked against the bottles after the loop (one per bottle, at most three, each a
    // different scent — Dekito, 18 Nov 2026; it was one per order). Without the clamp a stranger could POST
    // fifty free vials and empty the stock of a scent without paying for anything.
    const isVial = isFreeVialProduct(product);
    if (isVial) {
      vialVariantIds.push(String(variant?.id || size || ''));
      unitPrice = 0;
    } else if (!isDiscoverySet(product)) {
      // A discovery set is not a bottle and earns no vial (18 Nov 2026).
      bottles += qty;
    }
    const lineQuantity = isVial ? FREE_VIAL_LINE_QUANTITY : qty;

    subtotal += unitPrice * lineQuantity;
    // Preserve the client line's display fields (image, name, ...) but enforce the DB price AND category —
    // voucher category-restrictions read item.category, so a client-sent category must never be trusted.
    // Only the display fields the order screens and the invoice read come from the client line — never
    // its cart bookkeeping (previousPriceNumber, priceChanged, maxStock), which used to be stored on every
    // order verbatim (ninth visitor audit, 13 Nov 2026). The vial keeps its "<vial> — <aroma>" name.
    const { previousPriceNumber: _previous, priceChanged: _changed, maxStock: _max, ...display } = line;
    resolved.push({ ...display, slug, name: isVial ? (line.name || product.name) : (product.name || line.name), category: product.category || line.category, quantity: lineQuantity, priceNumber: unitPrice, retailPriceNumber: isVial ? 0 : retailUnitPrice, price: isVial ? FREE_VIAL_PRICE_LABEL : rupiah(unitPrice), size,
      // ONLY the gift tag, never the product's own. This endpoint reads storefront_products, the base
      // table, whose tags carry the internal ones the public view strips — batch ids, stock corrections,
      // and the per-bottle COGS. Copying them onto an order item would publish Dekito's costs to the
      // buyer's portal and invoice payload. Set here rather than taken from the client line, so nobody
      // can label a bottle they paid for as a gift on their own receipt.
      tags: isVial ? [FREE_VIAL_TAG] : [] });
  }
  // A gift with no bottle at all is refused further on as "nothing priced" (422), as it always was.
  const vialProblem = bottles > 0 ? freeVialProblem({ bottles, variantIds: vialVariantIds }) : '';
  if (vialProblem) throw new Error(vialProblem);
  return { subtotal, resolved, quantity: resolved.reduce((sum, l) => sum + l.quantity, 0) };
};

// Deduct stock for a catalog order via the atomic, idempotent RPC (it sets inventory_deducted itself).
const deductInventory = async (orderId) => {
  if (!orderId) return;
  await sbRpc('storefront_deduct_inventory_for_order', { p_order_id: String(orderId) });
};

// Resolve the bespoke option ids to authoritative {label, price} per collection. Rejects unknown/disabled
// ids (covers finding #4 server-side). `optionIds` is the {size, bottleType, capDesign, labelDesign,
// exoticMaterial} object the client now stores on the brief.
const priceBespokeOptions = async (optionIds = {}) => {
  const ids = Object.values(optionIds).map((id) => String(id || '').trim()).filter(Boolean);
  if (!ids.length) return { subtotal: 0, labels: {} };
  const inList = ids.map((id) => `"${id.replace(/"/g, '')}"`).join(',');
  const rows = await sbSelect(`storefront_bespoke_options?id=in.(${encodeURIComponent(inList)})&select=id,label,price,enabled,collection_key`);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const collectionToField = {
    bottleSizes: 'size', bottleTypes: 'bottleType', capDesigns: 'capDesign',
    labelDesigns: 'labelDesign', exoticMaterials: 'exoticMaterial',
  };
  let subtotal = 0;
  const labels = {};
  for (const [, id] of Object.entries(optionIds)) {
    const trimmed = String(id || '').trim();
    if (!trimmed) continue;
    const opt = byId.get(trimmed);
    if (!opt || opt.enabled === false) throw new Error(`Unknown or disabled bespoke option: ${trimmed}`);
    subtotal += Number(opt.price || 0);
    const field = collectionToField[opt.collection_key];
    if (field) labels[field] = opt.label;
  }
  return { subtotal, labels };
};

// --- authoritative shipping (reuse the RajaOngkir proxy, apply the DB promo) ------------------------

const computeShippingFee = async (baseUrl, { destinationId, destination, weight, courier, service, subtotal }) => {
  if (!destinationId) return { fee: 0, summary: '' };
  const res = await fetch(`${baseUrl}/api/shipping/rates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ destinationId, weight, couriers: courier ? [courier] : undefined }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || 'Failed to price shipping');
  const rates = Array.isArray(data.rates) ? data.rates : [];
  // Fail closed. Silently falling back to rates[0] charged the buyer a different courier and price than
  // the one they picked and saw on the checkout screen (audit round 7).
  const exact = rates.find((r) => r.courierCode === courier && r.service === service);
  if (!exact && courier && service) {
    throw new Error('Layanan pengiriman yang dipilih sudah tidak tersedia. Pilih ulang kurir dan layanan.');
  }
  const chosen = exact || rates[0];
  if (!chosen) throw new Error('No shipping rate for the selected destination/courier');

  const [promoRow] = await sbSelect('storefront_shipping_promotion_settings?id=eq.default&select=*').catch(() => []);

  // The promo pays out by ZONE, and the zone was being read from province and label strings in this
  // request body while the id the cost was priced from came in beside them, unchecked against each
  // other. Forging provinceName to a Java province turned an Rp 85.000 Papua parcel into Rp 0, saved on
  // the order. See shippingZoneClaim.js for the measurements and for why this VERIFIES the claim instead
  // of recomputing the zone: a lookup that misses must never overcharge an honest Java buyer.
  if (javaClaimNeedsProof({ promo: { enabled: promoRow?.enabled, preset: promoRow?.preset }, destination })) {
    let trustedProvince = '';
    // Two terms at most: one upstream call each, and only ever on an order that claims the paying side
    // of a live promo.
    for (const term of destinationSearchTerms(destination).slice(0, 2)) {
      const found = await fetch(`${baseUrl}/api/shipping/rates?search=${encodeURIComponent(term)}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
      trustedProvince = provinceForDestinationId(found?.destinations, destinationId);
      if (trustedProvince) break;
    }
    if (javaClaimIsContradicted(trustedProvince)) {
      throw new Error('Alamat pengiriman tidak cocok dengan daerah yang dipilih. Pilih ulang tujuan pengiriman.');
    }
  }

  const [promoted] = applyShippingPromotionToRates(
    [{ ...chosen, cost: Math.round(Number(chosen.cost || 0)) }],
    destination,
    promoRow
      ? {
        enabled: promoRow.enabled, preset: promoRow.preset, javaAmount: promoRow.java_amount,
        otherAmount: promoRow.other_amount, minimumSubtotal: promoRow.minimum_subtotal,
        startsAt: promoRow.starts_at, endsAt: promoRow.ends_at,
      }
      : undefined,
    { subtotal },
  );
  const fee = Math.round(Number(promoted?.cost ?? chosen.cost ?? 0));
  const summary = `${promoted?.courierName || chosen.courierName || courier} ${promoted?.serviceLabel || chosen.serviceLabel || service} / ${rupiah(fee)}`;
  return { fee, summary };
};

// --- handler ---------------------------------------------------------------------------------------

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return jsonResponse(res, 405, { message: 'Method not allowed' }); }
  try {
    const input = JSON.parse((await readBody(req)) || '{}');
    const baseUrl = `https://${req.headers.host}`;
    const clientContext = sanitizeClientContext(input.client);

    const isBespoke = input.source === 'bespoke' || Boolean(input.bespoke);

    // Two client strings are copied into the order row as they arrive: the buyer's notes and the
    // checkout draft. Nothing bounded them, so the only ceiling was Vercel's request body — megabytes of
    // text in a row that both Studio order screens render in full (audit round 9, O-4).
    //
    // Refused rather than truncated. Cutting a note in half throws away the end, which on a bespoke
    // brief is the part that matters; a buyer told her note is too long can shorten it herself.
    //
    // The limits come from measuring, not from taste: the longest realistic checkout draft — a
    // twenty-line cart with long product names, a full address and a note — is 1,749 characters, and a
    // generously written bespoke brief is 881. These are an order of magnitude above both, and they take
    // the worst case from 4.5 MB to 28 KB.
    const tooLong = [
      ['notes', input.notes, 8000],
      ['checkoutDraft', input.checkoutDraft, 20000],
    ].find(([, value, limit]) => typeof value === 'string' && value.length > limit);
    if (tooLong) {
      return jsonResponse(res, 422, {
        message: 'Catatan pesanan terlalu panjang. Persingkat sedikit, lalu coba lagi.',
        reason: 'input_too_long',
        field: tooLong[0],
      });
    }

    if (input.international) {
      // Its own catch: the shared one below answers in Indonesian, and this buyer reads English.
      try {
        return await createInternationalOrder(res, input, clientContext);
      } catch (error) {
        console.error('International order failed:', error?.message || error);
        const message = isInternalErrorMessage(error?.message) || /[Pp]esanan|Stok/.test(String(error?.message))
          ? 'Your order could not be created. Please try again in a moment, or message us on WhatsApp.'
          : error.message;
        return jsonResponse(res, 400, { message });
      }
    }

    // 1. Item prices (authoritative, from DB)
    const buyer = await resolveBuyer(req);
    const buyerTier = buyer.tier;
    const catalog = await priceCatalogItems(input.items || [], buyerTier, buyer.memberPercent, buyer.keepsMemberPrice);
    const bespoke = isBespoke ? await priceBespokeOptions(input.bespoke?.optionIds || {}) : { subtotal: 0, labels: {} };
    const itemsSubtotal = catalog.subtotal + bespoke.subtotal;
    if (itemsSubtotal <= 0) return jsonResponse(res, 422, { message: 'Order has no priced items' });

    // 2. Shipping (authoritative)
    // If the client expressed any shipping intent (courier/service/destination) it MUST include a
    // destinationId — otherwise computeShippingFee silently returns fee 0 and the buyer ships for free.
    const ship = input.shipping || {};
    if ((ship.courier || ship.service || ship.destination) && !ship.destinationId) {
      return jsonResponse(res, 422, { message: 'Shipping destination is required to price shipping' });
    }
    // The other half of that guard, which was missing: it only fires when the caller VOLUNTEERS part of a
    // shipping intent. A caller that simply omits `shipping` skipped straight past it, computeShippingFee
    // returned fee 0, and the order was created with the freight never charged. This endpoint is
    // unauthenticated, and the order it would leave behind looks ordinary — thirty of the thirty-three
    // orders in this shop legitimately carry no courier line, because every bespoke request is quoted by
    // hand afterwards.
    //
    // The test is what is IN THE PARCEL, never what the caller calls the order. `isBespoke` is
    // `input.source === 'bespoke' || Boolean(input.bespoke)` — both come from the request, so gating this
    // on it meant one extra word bought free freight on a cart of bottles. catalog.resolved is this
    // endpoint's own lookup of the items against the database: bottles are being shipped, so they have to
    // be priced. A brief with no bottles is the flow that is genuinely quoted by hand.
    //
    // Rupiah is for delivery inside Indonesia (Dekito's brief, 14 Nov 2026, P0-2), so EVERY order on this
    // path — bottles or a bespoke brief — must name a domestic courier destination, which the fee below
    // prices again through the domestic rate API. An address abroad has no such destination; its order
    // belongs to the international branch above, priced in dollars from the export card.
    if (!ship.destinationId) {
      return jsonResponse(res, 422, {
        message: 'Pilih area tujuan pengiriman di Indonesia. Untuk pengiriman ke luar negeri, pesan lewat keranjang internasional.',
        reason: 'domestic_destination_required',
      });
    }
    // This must equal what the browser quoted with, because the fee computed here is the one the order is
    // created at. assertPairedEnvAgrees() in apps/web/tools/build.mjs refuses to build when they differ.
    // Note RAJAONGKIR_DEFAULT_WEIGHT_GRAM is NOT this: it is a total-weight fallback inside
    // api/shipping/rates.js for callers that send no weight, which this one never does.
    const itemWeight = Number(process.env.DEFAULT_ITEM_WEIGHT_GRAM || process.env.VITE_DEFAULT_ITEM_WEIGHT_GRAM || DEFAULT_ITEM_WEIGHT_GRAM);
    // Per size, from the same table getCheckoutShippingWeight reads. `catalog.resolved` carries the size
    // this endpoint decided on, not the one the client sent, so the weight is as authoritative as the
    // price. A bespoke order is one bottle whose size is the option the endpoint just priced.
    // A bespoke brief is one bottle, whose size is the option this endpoint just priced. Appended rather
    // than branched: an order carrying both a brief and catalog lines weighs both, which the old
    // quantity-based formula silently did not.
    const weighedLines = isBespoke
      ? [...catalog.resolved, { size: bespoke.labels?.size || '', quantity: 1 }]
      : catalog.resolved;
    // The gift weighs a vial, whatever its variant is called. A label naming the aroma parses to no
    // millilitres and would fall to the flat fallback, which is heavier than the bottle it rides with —
    // freight charged for something that is not in the box, on both sides of the quote.
    // A discovery set weighs its weighed 250 g (utils/discoverySet.js), the same on the browser's quote.
    const weight = totalItemWeightGram(weighSetLines(weighFreeVialLines(weighedLines)), itemWeight);
    const { fee: shippingFee, summary: shippingSummary } = await computeShippingFee(baseUrl, {
      destinationId: input.shipping?.destinationId,
      destination: input.shipping?.destination,
      weight,
      courier: input.shipping?.courier,
      service: input.shipping?.service,
      subtotal: itemsSubtotal,
    });

    // 3. Voucher (authoritative — validate against the DB row, compute the discount here)
    let voucherDiscount = 0;
    let voucherSnapshot = null;
    const voucherCode = String(input.voucherCode || '').trim().toUpperCase();
    if (voucherCode) {
      const [voucherRow] = await sbSelect(`storefront_vouchers?code=eq.${encodeURIComponent(voucherCode)}&select=*`);
      const verdict = validateVoucher({
        code: voucherCode,
        voucher: voucherRow,
        subtotal: itemsSubtotal,
        items: catalog.resolved,
        accountId: buyer.authUserId,
        accountRedemptions: await countAccountRedemptions(voucherCode, buyer.authUserId),
        paidOrders: isWelcomeVoucher(voucherCode) ? await countPaidOrders(buyer.authUserId) : 0,
      });
      // Dropping an invalid voucher server-side charged the buyer more than the total they confirmed.
      // Refuse instead, so checkout can re-price and show them the real number (audit round 7).
      if (!verdict.valid) {
        return jsonResponse(res, 422, {
          message: verdict.message || `Voucher ${voucherCode} tidak bisa dipakai`,
          reason: verdict.reason,
        });
      }
      if (verdict.valid) {
        voucherDiscount = Math.max(Number(verdict.discountAmount || 0), 0);
        voucherSnapshot = {
          code: voucherCode,
          discountType: voucherRow.discount_type,
          discountValue: voucherRow.discount_value,
          discountAmount: voucherDiscount,
          subtotalBeforeDiscount: itemsSubtotal,
          subtotalAfterDiscount: Math.max(itemsSubtotal - voucherDiscount, 0),
        };
      }
    }

    // 4. Authoritative total (matches the client: (items − voucher) + shipping). Ignore any client total.
    const subtotal = Math.max(itemsSubtotal - voucherDiscount, 0) + shippingFee;
    if (subtotal <= 0) return jsonResponse(res, 422, { message: 'Order has no payable amount' });

    // 5. Customer (same upsert/dedupe the browser uses)
    //
    // WITHOUT the order increment. This runs before the order exists, before voucher quota and before
    // stock — and all three can still refuse. Incrementing here meant a checkout that failed on any of
    // them left the buyer's order_count permanently one too high, which is not just a number on the
    // customer screen: customerService counts "repeat" buyers as order_count > 1 and totals every count
    // for the orders figure, so one failed checkout promotes a first-time buyer to a returning one
    // (audit round 9, O-3). The increment happens below, once the order is real.
    const customerArgs = {
      // Sanitised, not trusted: the database checks ^SOLI[0-9]{5}$, and a buyer who mistypes her own
      // code must not lose the order over an optional field (2026-09-21, SOLIO932).
      p_customer_code: asCustomerCode(input.customer?.code),
      p_customer_name: input.customer?.name?.trim() || 'Walk-in customer',
      p_contact: input.customer?.contact?.trim() || '-',
      p_delivery_address: input.delivery?.address || null,
      p_delivery_area: input.delivery?.area || null,
      p_notes: null,
    };
    const customer = (await sbRpc('storefront_upsert_customer', {
      ...customerArgs,
      p_increment_order: false,
    }))?.[0] || null;

    // 6. Build the order lines + brief (bespoke uses the shared isomorphic builders + server prices/labels)
    const briefRequest = isBespoke ? {
      ...input.bespoke,
      ...bespoke.labels, // server-resolved labels override any client-sent ones
      customerCode: customer?.customer_code || input.customer?.code || '',
      customerName: input.customer?.name,
      contact: input.customer?.contact,
      deliveryAddress: input.delivery?.address,
      deliveryArea: input.delivery?.area,
      itemPrice: bespoke.subtotal,
      totalPrice: subtotal,
      shippingFee,
      shippingSummary,
      voucherCode: voucherSnapshot?.code || '',
      voucherDiscount,
      paymentProvider: input.paymentProvider || 'manual',
      preorderDays: await bespokePreorderDays(),
    } : null;

    const productItems = isBespoke ? [buildBespokeItem(briefRequest)] : catalog.resolved;
    const items = voucherSnapshot
      ? [...productItems, {
        id: `voucher-${voucherSnapshot.code}`,
        slug: `voucher-${voucherSnapshot.code.toLowerCase()}`,
        type: 'voucher_discount',
        name: `Voucher ${voucherSnapshot.code}`,
        category: 'Voucher',
        size: '-',
        price: `-${rupiah(voucherSnapshot.discountAmount)}`,
        priceNumber: -voucherSnapshot.discountAmount,
        quantity: 1,
        voucherCode: voucherSnapshot.code,
        discountAmount: voucherSnapshot.discountAmount,
        subtotalBeforeDiscount: voucherSnapshot.subtotalBeforeDiscount,
        subtotalAfterDiscount: voucherSnapshot.subtotalAfterDiscount,
        voucherSnapshot,
      }]
      : productItems;

    const paymentProvider = input.paymentProvider || 'manual';
    // What staff read and copy for a cart order, written from what this request actually charges. The
    // browser's own text was stored before — with its own subtotal, shipping and total — so a courier
    // rate that moved between quote and submit left Studio showing a total the buyer never paid.
    const catalogText = isBespoke ? null : buildServerOrderText({
      customerName: input.customer?.name?.trim() || '',
      customerCode: customer?.customer_code || asCustomerCode(input.customer?.code) || '',
      contact: input.customer?.contact?.trim() || '',
      address: input.delivery?.address || '',
      area: input.delivery?.area || '',
      shippingSummary,
      paymentProvider,
      lines: catalog.resolved,
      itemsSubtotal,
      voucherCode: voucherSnapshot?.code || '',
      voucherDiscount,
      shippingFee,
      total: subtotal,
      buyerNote: buyerNoteFrom(input),
    });
    const payload = {
      // High-entropy suffix so order numbers can't be enumerated by guessing timestamps (matches
      // orderService.createOrderNumber). The anon payment-session lookup RPC keys off this number.
      order_number: `DKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      status: 'pending_payment',
      customer_name: input.customer?.name?.trim() || 'Walk-in customer',
      customer_code: customer?.customer_code || input.customer?.code || null,
      customer_id: customer?.id || null,
      contact: input.customer?.contact?.trim() || '-',
      notes: isBespoke ? buildBespokeNotes(briefRequest) : catalogText.notes,
      items,
      quantity: isBespoke ? 1 : (catalog.quantity || 0),
      subtotal,
      checkout_draft: isBespoke ? buildBespokeCheckoutDraft(briefRequest) : catalogText.checkoutDraft,
      payment_provider: paymentProvider,
      // Real provider ids are 'manual_transfer_bca'/'doku'; ['manual','whatsapp'] never matched.
      payment_status: ['manual_transfer_bca', 'manual'].includes(paymentProvider) ? 'pending' : 'unpaid',
      // The courier the buyer picked and paid for. It was written into the notes and nowhere else, so
      // courier_name stayed null on every order ever placed — and the public tracking page, which reads
      // that column, told all 11 shipped buyers "Kurir: belum tersedia" about a parcel already on a van.
      courier_name: shippingSummary || null,
      source: isBespoke ? 'bespoke_request' : (input.source || 'storefront'),
      // The signed-in account that placed this order, from the verified session (resolveBuyer), never from
      // the request body. It lets that account review the perfumes once they ship (Dekito, 20 Nov 2026) —
      // storefront_my_reviewable_items reads it — without linking the account to a customer row found by
      // phone number, which would hand a stranger who typed someone's number their order history.
      client_context: buyer.authUserId ? { ...clientContext, buyer_account: buyer.authUserId } : clientContext,
      ...(isBespoke ? { bespoke_production_status: 'review_brief' } : {}),
    };

    const { restUrl, headers } = getSupabaseRest();
    const insertRes = await fetch(`${restUrl}/storefront_orders`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });
    if (!insertRes.ok) {
      console.error('Order insert failed:', await insertRes.text());
      throw new Error('Gagal membuat pesanan. Coba lagi sebentar.');
    }
    const [order] = await insertRes.json();

    // Reserve voucher quota here, server-side, before stock. The page flows used to do this from the
    // browser after create returned, so a closed tab between the two left a discounted order that never
    // consumed quota (audit round 9, V-2). The RPC is idempotent per order. Release paths are already
    // server-side: api/doku/notification (terminal cancel) and api/orders/expire-reservations (sweep).
    if (voucherSnapshot) {
      try {
        const usageArgs = {
          p_voucher_code: voucherSnapshot.code, p_order_id: order.id, p_order_number: order.order_number, p_amount: 1,
        };
        try {
          await sbRpc('storefront_record_voucher_usage', { ...usageArgs, p_auth_user_id: buyer.authUserId });
        } catch (rpcError) {
          // PostgREST resolves a function by its argument NAMES, so passing p_auth_user_id to the
          // pre-migration 4-argument version is "function not found" — not a refusal. Retrying without it
          // keeps every existing voucher checkout working until Dekito applies the migration; a real
          // refusal (quota, per-account) does not match this and is rethrown to the handler below.
          const missingSignature = /PGRST202|Could not find the function|does not exist/i.test(String(rpcError?.message || ''));
          if (!missingSignature) throw rpcError;
          console.warn('Per-account voucher migration not applied; recording usage without the account.');
          await sbRpc('storefront_record_voucher_usage', usageArgs);
        }
      } catch (voucherError) {
        await fetch(`${restUrl}/storefront_orders?order_number=eq.${encodeURIComponent(order.order_number)}`, {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify({ status: 'cancelled', payment_status: 'expired' }),
        }).catch(() => {});
        return jsonResponse(res, 409, { message: voucherRefusalMessage(voucherError, voucherSnapshot.code) });
      }
    }

    // Reserve stock for catalog lines (bespoke has none). The RPC is atomic + idempotent and raises on
    // insufficient stock — if it does, cancel the just-created order so no orphan holds a payment window,
    // then surface the error (the client falls back / shows "stok tidak cukup").
    if (!isBespoke) {
      try {
        await deductInventory(order.id || order.order_number);
      } catch (stockError) {
        await fetch(`${restUrl}/storefront_orders?order_number=eq.${encodeURIComponent(order.order_number)}`, {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify({ status: 'cancelled', payment_status: 'expired' }),
        }).catch(() => {});
        // A cancelled order is never swept, so give the quota back here or it stays burned.
        if (voucherSnapshot) {
          await sbRpc('storefront_release_voucher_usage', { p_order_id: order.id, p_order_number: order.order_number }).catch(() => {});
        }
        throw new Error(stockError.message || 'Stok tidak cukup untuk salah satu produk');
      }
    }

    // NOW the order exists, its voucher quota is reserved and its stock is held. Counting it here means
    // the tally can only ever be short, never inflated — and short by a failure that left a real order
    // standing, which is the direction to be wrong in. Swallowed for the same reason the alert below is:
    // a customer metric must not cost a buyer her order.
    await sbRpc('storefront_upsert_customer', { ...customerArgs, p_increment_order: true })
      .catch((countError) => {
        console.warn('Order created but customer order_count not incremented:', countError?.message || countError);
      });

    // Tell the owner. Awaited (serverless freezes after the response) but never fatal — sendOrderAlert
    // swallows its own failures, so a dead webhook cannot cost us a paid order.
    await sendOrderAlert({ order, event: 'created', env: process.env });

    return jsonResponse(res, 200, { order, itemsSubtotal, shippingFee, voucherDiscount, subtotal });
  } catch (error) {
    // Curated sentences are kept — they are the useful ones ("Voucher tidak bisa digunakan"). Anything
    // that reads like machinery is replaced: this endpoint answers a BUYER, and the failing row of a
    // constraint error carries her own name, phone and address back onto her screen.
    console.error('Order creation failed:', error?.message || error);
    const message = isInternalErrorMessage(error?.message)
      ? 'Pesanan belum bisa dibuat. Coba lagi sebentar lagi, atau hubungi kami lewat WhatsApp.'
      : error.message;
    return jsonResponse(res, 400, { message });
  }
}

// --- the English shop's order (Dekito, 10 Nov 2026) ------------------------------------------------
//
// Below the handler on purpose: several guards read the FIRST occurrence of a call in this file as the
// domestic flow's, and this branch repeats some of those calls.
//
// Until now the English cart ended at a WhatsApp message and Dekito retyped the order in Studio. Here the
// buyer's own cart becomes the order: export price per bottle and DHL shipping, both recomputed from the
// database with quoteInternationalOrder (the cart's arithmetic), a /pay/<token> link minted here, stock
// held like any other order. What the browser sends is only WHICH bottles and WHERE; never a price.
//
// Deliberately narrower than the domestic path: no voucher, no bespoke brief, no domestic courier. Each
// is a domestic promotion or a hand-quoted flow, and accepting them here would be pricing the server
// never agreed to. The free vial IS offered in the English cart (since 2026-10-06), so it is accepted
// here on the same terms as at home: decided by the product's own tag, at most one, free, and outside
// the bottle count, so it changes neither the shipping nor the total.

// One line on purpose: priceIsNotGuessed reads every line shaped `  ['…',` in this file as a voucher
// refusal signature.
const INTERNATIONAL_FIELDS = [['name', 120], ['email', 200], ['phone', 40], ['address', 600], ['city', 120], ['region', 120], ['postcode', 20]];

const readExportPolicy = async () => {
  const rows = await sbSelectOptional('storefront_export_shipping_settings?id=eq.default&select=*');
  return rows?.[0] || null;
};

const priceInternationalLines = async (items = []) => {
  if (!Array.isArray(items) || !items.length) return { lines: [], gifts: [] };
  if (items.length > MAX_ORDER_LINES) throw new Error(`Too many lines in this order (max ${MAX_ORDER_LINES})`);
  const lines = [];
  const gifts = [];
  for (const line of items) {
    const slug = String(line?.productSlug || line?.product_slug || line?.slug || '').trim();
    const quantity = Math.max(1, Math.round(Number(line?.quantity || 1)));
    if (!slug) throw new Error('Item missing productSlug');
    if (!Number.isFinite(quantity) || quantity > MAX_LINE_QUANTITY) throw new Error(`Quantity out of range for ${slug}`);
    const rows = await sbSelect(`storefront_products?slug=eq.${encodeURIComponent(slug)}&select=id,slug,name,category,price_number,variants,tags`);
    const product = rows?.[0];
    if (!product) throw new Error(`Unknown product: ${slug}`);
    // Studio → "Dijual di": a perfume sold in Indonesia only is not on sale abroad (utils/soldIn.js).
    if (!isSoldInShop(product, true)) throw new Error(`Unknown product: ${slug}`);
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variantRef = String(line?.variantId || line?.variant_id || '');
    const variant = variants.find((v) => (variantRef ? v.id === variantRef : v.size === line?.size));
    if (variants.length && !variant) throw new Error(`No matching variant for ${slug}`);
    if (isFreeVialProduct(product)) {
      // Counted against the bottles once every line is read (one per bottle, at most three, distinct).
      gifts.push({ product, variant, slug, name: product.name, size: variant?.size || line?.size || '' });
      continue;
    }
    const basePrice = Number(variant?.priceNumber ?? variant?.price_number ?? product.price_number ?? 0);
    const tierRows = await sbSelectOptional(`storefront_product_prices?product_id=eq.${encodeURIComponent(product.id)}&select=*`);
    const scheduledRows = await sbSelectOptional(`storefront_price_schedule?product_id=eq.${encodeURIComponent(product.id)}&select=*`);
    const index = indexTierPrices([...tierRows, ...scheduledRows].map((row) => ({ ...row, slug })), { asOf: Date.now() });
    const tierPrices = tierPricesForLine(index, slug, variant?.id || '');
    lines.push({
      product, variant, slug, quantity,
      name: product.name,
      size: variant?.size || line?.size || '',
      // The retail price IN FORCE (a scheduled one once it has arrived) — what the cart compares with.
      retailPrice: resolveTierPrice({ retailPrice: basePrice, tierPrices, tier: 'retail' }),
      tierPrices,
    });
  }
  // A gift with no bottle falls through to the quote's own refusal (422), as it always did.
  const vialProblem = lines.length ? freeVialProblem({
    // A set is not a bottle: it earns no free vial (utils/discoverySet.js).
    bottles: lines.filter((line) => !isDiscoverySet(line.product)).reduce((sum, line) => sum + line.quantity, 0),
    variantIds: gifts.map((gift) => String(gift.variant?.id || gift.size || '')),
  }) : '';
  if (vialProblem) throw new Error(vialProblem);
  return { lines, gifts };
};

const createInternationalOrder = async (res, input, clientContext) => {
  const buyer = input.international || {};
  const fields = Object.fromEntries(INTERNATIONAL_FIELDS.map(([key]) => [key, String(buyer[key] || '').trim()]));
  const tooLong = INTERNATIONAL_FIELDS.find(([key, limit]) => fields[key].length > limit);
  if (tooLong) return jsonResponse(res, 422, { message: `The ${tooLong[0]} field is too long.`, field: tooLong[0] });
  const missing = missingInternationalField(fields, buyer.country);
  if (missing) return jsonResponse(res, 422, { message: `Please fill in your ${missing}.`, field: missing });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    return jsonResponse(res, 422, { message: 'Please check your email address.', field: 'email' });
  }
  if (input.voucherCode || input.bespoke || input.shipping) {
    return jsonResponse(res, 422, { message: 'Vouchers and domestic shipping do not apply to international orders.' });
  }

  const { lines, gifts } = await priceInternationalLines(input.items);
  const quote = quoteInternationalOrder({ country: buyer.country, lines, policy: await readExportPolicy() });
  if (!quote.ok) return jsonResponse(res, 422, { message: quote.reason, reason: 'international_quote' });

  const countryName = countryNameFor(quote.country, 'en');
  const contact = [fields.email, fields.phone].filter(Boolean).join(' · ');
  const deliveryAddress = composeInternationalAddress(fields, countryName);
  const customerArgs = {
    p_customer_code: null,
    p_customer_name: fields.name,
    p_contact: contact,
    p_delivery_address: deliveryAddress,
    p_delivery_area: countryName,
    p_notes: null,
  };
  const customer = (await sbRpc('storefront_upsert_customer', { ...customerArgs, p_increment_order: false }))?.[0] || null;

  const rate = quote.subtotalIdr / quote.totalUsd;
  const items = quote.lines.map((line) => ({
    id: line.product.id,
    slug: line.slug,
    productSlug: line.slug,
    name: line.name,
    category: line.product.category || '',
    cartSlug: `${line.slug}-${line.variant?.id || line.size}`,
    variantId: line.variant?.id || '',
    size: line.size,
    quantity: line.quantity,
    priceNumber: line.unitUsd * rate,
    price: `US$${line.unitUsd}`,
    tags: [],
  })).concat(gifts.map((gift) => ({
    id: gift.product.id,
    slug: gift.slug,
    productSlug: gift.slug,
    name: gift.name,
    category: gift.product.category || '',
    cartSlug: `${gift.slug}-${gift.variant?.id || gift.size}`,
    variantId: gift.variant?.id || '',
    size: gift.size,
    quantity: FREE_VIAL_LINE_QUANTITY,
    priceNumber: 0,
    price: FREE_VIAL_PRICE_LABEL,
    tags: [FREE_VIAL_TAG],
  })));
  const eta = quote.transitDays ? `${quote.transitDays[0]}–${quote.transitDays[1]} business days after dispatch` : '';
  const paymentToken = createPaymentToken(randomBytes);
  const payload = {
    order_number: `DKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    status: 'pending_payment',
    customer_name: fields.name,
    customer_code: customer?.customer_code || null,
    customer_id: customer?.id || null,
    contact,
    notes: [
      `Order luar negeri dari toko EN (web) — ${countryName}.`,
      `Parfum US$${quote.goodsUsd} · Ongkir DHL US$${quote.shippingUsd} · Total US$${quote.totalUsd} (kurs toko Rp ${rate.toLocaleString('id-ID')}).`,
      `Alamat:\n${deliveryAddress}`,
      // Under its own label, or the order pages and the shipping label read it as more of the address.
      String(input.notes || '').trim() ? `Notes: ${String(input.notes).trim().slice(0, 2000)}` : '',
    ].filter(Boolean).join('\n'),
    items,
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: quote.subtotalIdr,
    checkout_draft: '',
    payment_provider: 'manual',
    payment_status: 'pending',
    payment_token: paymentToken,
    // The same block Studio's export screen freezes onto its orders (ExportShippingCalculatorPage), read by
    // /payment?order= — the page the Studio message templates and the buyer's portal link to. Without it
    // that page shows the domestic BCA account for a dollar order. Same sources as
    // INTERNATIONAL_TRANSFER_PAYMENT in cartService.js: WIRE_BANK (data/wireBank.js) + the BCA account env.
    payment_response: {
      amountUsd: quote.totalUsd,
      currency: 'USD',
      amountIdr: quote.subtotalIdr,
      usdRate: rate,
      bankName: WIRE_BANK.name,
      swift: WIRE_BANK.swift,
      accountNumber: process.env.VITE_PAY_BANK_ACCOUNT || '',
      accountName: process.env.VITE_PAY_BANK_HOLDER || '',
      bankAddress: WIRE_BANK.address,
    },
    courier_name: `DHL Express / US$${quote.shippingUsd}${eta ? ` / ${eta}` : ''}`,
    source: 'storefront',
    client_context: { ...clientContext, shop: 'en' },
  };

  const { restUrl, headers } = getSupabaseRest();
  const insertRes = await fetch(`${restUrl}/storefront_orders`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify(payload),
  });
  if (!insertRes.ok) {
    console.error('International order insert failed:', await insertRes.text());
    throw new Error('Your order could not be created. Please try again in a moment.');
  }
  const [order] = await insertRes.json();

  try {
    await deductInventory(order.id || order.order_number);
  } catch (stockError) {
    await fetch(`${restUrl}/storefront_orders?order_number=eq.${encodeURIComponent(order.order_number)}`, {
      method: 'PATCH',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'cancelled', payment_status: 'expired' }),
    }).catch(() => {});
    console.warn('International order stock refused:', stockError?.message || stockError);
    return jsonResponse(res, 409, { message: 'One of these perfumes just ran out. Please check your cart.', reason: 'stock' });
  }

  await sbRpc('storefront_upsert_customer', { ...customerArgs, p_increment_order: true }).catch(() => {});
  await sendOrderAlert({ order, event: 'created', env: process.env });

  // Only what the buyer's browser needs to go on: where to pay, and what it said.
  return jsonResponse(res, 200, {
    orderNumber: order.order_number,
    paymentToken,
    goodsUsd: quote.goodsUsd,
    shippingUsd: quote.shippingUsd,
    totalUsd: quote.totalUsd,
  });
};
