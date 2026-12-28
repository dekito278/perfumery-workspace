// Pure cart-line reconciliation — no aliases, no browser APIs, so it runs in node for the self-check.
import { formatRupiah } from './voucherValidation.js';

// Cart lines are a snapshot taken at add-to-cart time: price, stock cap and image are frozen in
// localStorage and were never revisited, so a cart left open for a week checked out at last week's price
// and the storefront's stock cap was always 0 (public products carry no stock) — the quantity stepper's
// cap was dead code. Reconcile against the live catalog every time the cart is read (audit round 7).
export const reconcileCartLines = (items = [], catalog = []) => {
  if (!catalog.length) return items;

  return items.map((item) => {
    const product = catalog.find((entry) => (
      entry.slug === item.productSlug || entry.slug === item.slug || entry.id === item.productId
    ));
    // Left the catalog (deleted, or its slug changed): keep the line so the buyer can see what dropped
    // out, but mark it. Silently keeping it at its stored price meant checkout only failed at the very
    // end, with the endpoint's raw `Unknown product: <slug>` (audit round 9).
    if (!product) return { ...item, unavailable: true, outOfStock: false };

    // Matched exactly the way api/orders/create.js matches: the variant id when the line names one, the
    // size otherwise. It used to be an OR between the two, with variants[0] behind it — so a line whose
    // variant had been deleted matched something else here, was RE-PRICED to that other bottle and given
    // its stock cap, and then hit the endpoint, which refuses any line naming a variant it cannot find.
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variantRef = item.variantId || item.variant_id || '';
    const variant = variants.find((option) => (
      variantRef ? option.id === variantRef : option.size === item.size
    ));
    // The same answer the endpoint gives, given in the cart instead of at the last step. This is the
    // mirror of the missing-PRODUCT case above, which exists for exactly this reason: checkout used to
    // fail at the very end with a raw English `Unknown product: <slug>`. A missing VARIANT was left
    // doing it — and doing it after quietly showing the buyer another variant's price.
    //
    // It matters most to the gift. The vial is the one product with a variant per aroma, so retiring an
    // aroma is routine; unflagged, every cart holding that gift failed checkout outright instead of
    // dropUnfulfillableGift simply taking the gift back out.
    if (variants.length && !variant) return { ...item, unavailable: true, outOfStock: false };
    const livePrice = Number(variant?.priceNumber ?? product.priceNumber ?? 0);
    const liveStock = Number(variant?.stock ?? product.stock ?? 0);
    const storedPrice = Number(item.priceNumber || 0);

    return {
      ...item,
      // THE VARIANT, WRITTEN BACK. This function already resolves it — by id when the line names one,
      // by size when it does not — and then used to throw the answer away, so a line stored with
      // variantId '' kept it for ever. Export prices are keyed by (product, variant), so such a line
      // was refused with "no international price yet" on every later visit, even after the bug that
      // created it was fixed. Healing it here reaches carts already sitting in buyers' browsers, which
      // fixing the add-to-cart buttons cannot.
      //
      // Only ever the id of a variant matched DETERMINISTICALLY. A line whose size matches nothing is
      // left alone and marked unavailable above; guessing a variant would price a bottle the buyer did
      // not choose, and being refused is better than being charged the wrong number.
      ...(variant?.id ? { variantId: variant.id, size: variant.size || item.size } : {}),
      category: product.category || item.category,
      images: product.images,
      imageUrl: product.imageUrl,
      visual: product.visual,
      ...(livePrice > 0 ? {
        priceNumber: livePrice,
        // What the line costs at retail; differs from priceNumber only for a member. The welcome code
        // reads it so it never stacks on a member price (api/orders/create.js sets the same field).
        retailPriceNumber: Number((variant ? variant.retailPriceNumber : product.retailPriceNumber) ?? livePrice) || livePrice,
        price: formatRupiah(livePrice),
        priceChanged: storedPrice > 0 && livePrice !== storedPrice,
        previousPriceNumber: storedPrice,
      } : {}),
      maxStock: liveStock,
      quantity: liveStock > 0 ? Math.min(Number(item.quantity || 1), liveStock) : Number(item.quantity || 1),
      // Stock 0 used to mean "no cap" everywhere, so a sold-out line kept whatever quantity it had and
      // rode all the way to checkout. Both flags are always written, never left over from a stale line.
      unavailable: false,
      outOfStock: liveStock <= 0,
    };
  });
};
