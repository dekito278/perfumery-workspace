import { useEffect, useMemo, useState } from 'react';
import { useCatalogProducts } from '@/hooks/useCatalogProducts.js';
import { getMyPriceTier, getPublicMemberPrices, getTierPricesFor } from '@/services/tierPricingService.js';
import { applyTierPrices } from '@/utils/tierPricedCatalog.js';
import { attachMemberPrices } from '@/utils/memberPriceNudge.js';
import { formatRupiah } from '@/services/productCatalogService.js';
import supabase from '@/lib/supabaseClient.js';
import { useStorefrontRegion } from '@/hooks/useStorefrontRegion.js';
import { withShopNames } from '@/utils/discoverySet.js';
import { carryCatalogFlags } from '@/utils/catalogArrayFlags.js';
import { isSoldInShop } from '@/utils/soldIn.js';
import { isFreeVialProduct, vialProductWithout } from '@/utils/freeVial.js';

// The tier the visitor is on and the prices they are entitled to. Both are resolved by the server from
// the session — nothing here asks the browser who it is.
//
// Every failure is silent on purpose. Retail is a real price, so a visitor who sees it has not been told
// anything false; a red banner on a shop front because a lookup timed out would be worse than the
// answer being slightly less generous. Studio is where the same condition has to be loud.
//
// ONE lookup for the whole page, not one per hook call. This hook is reached from the page, from the
// cart, and from the header, and each mount used to run its own pair of RPCs — measured at fourteen
// round trips for a single product page, before counting the extra pair that onAuthStateChange fires
// the moment it subscribes. useCatalogProducts already had a warm cache for exactly this reason; this
// is the same pattern, module-level so no provider has to be mounted.
let tierState = { tier: 'retail', index: {}, memberPercent: null, keepsMemberPrice: false, codeName: '', codesReady: false };
let tierLoaded = false;
let inFlight = null;
const listeners = new Set();

const notify = () => { for (const listener of listeners) listener(tierState); };

const loadTierPrices = () => {
  if (inFlight) return inFlight;
  inFlight = Promise.all([getMyPriceTier(), getTierPricesFor()])
    .then(([{ tier, memberPercent, keepsMemberPrice, codeName, codesReady }, { index }]) => {
      tierState = { tier, index, memberPercent, keepsMemberPrice, codeName, codesReady };
      tierLoaded = true;
      notify();
    })
    .finally(() => { inFlight = null; });
  return inFlight;
};

/** After a member code is redeemed: the session is the same, so nothing else would reload the prices. */
export const refreshTierPrices = () => {
  tierLoaded = false;
  return loadTierPrices();
};

// Signing in can make someone a member, so the prices on screen have to follow the session. One
// subscription for the app, and INITIAL_SESSION is ignored: it fires on subscribe and would only repeat
// the load this module already does.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'INITIAL_SESSION') return;
  tierLoaded = false;
  loadTierPrices();
});

// The member prices everyone may see, so a visitor who is not signed in can be shown the reason to.
// Not tied to the session: the same index applies before and after signing in, so it is loaded once
// per app rather than once per auth change.
let memberState = { index: {} };
let memberLoaded = false;
let memberInFlight = null;
const memberListeners = new Set();

const loadMemberPrices = () => {
  if (memberInFlight) return memberInFlight;
  memberInFlight = getPublicMemberPrices()
    .then(({ index }) => {
      memberState = { index };
      memberLoaded = true;
      for (const listener of memberListeners) listener(memberState);
    })
    .finally(() => { memberInFlight = null; });
  return memberInFlight;
};

export const useMemberPrices = () => {
  const [state, setState] = useState(memberState);

  useEffect(() => {
    memberListeners.add(setState);
    if (!memberLoaded) loadMemberPrices();
    else setState(memberState);
    return () => { memberListeners.delete(setState); };
  }, []);

  return state;
};

export const useTierPrices = () => {
  const [state, setState] = useState(tierState);

  useEffect(() => {
    listeners.add(setState);
    if (!tierLoaded) loadTierPrices();
    else setState(tierState);
    return () => { listeners.delete(setState); };
  }, []);

  return state;
};

/** The catalog as this visitor may buy it. Every buyer-facing surface reads this, not the raw catalog. */
export const useStorefrontProducts = (options) => {
  const products = useCatalogProducts(options);
  const { tier, index, memberPercent, keepsMemberPrice } = useTierPrices();
  const { index: memberIndex } = useMemberPrices();
  const { isInternational } = useStorefrontRegion();
  return useMemo(
    // The nudge is for retail visitors only. A code member can pay MORE than the product member price
    // (a 5% community), so "finds nothing lower" no longer keeps a member from being nudged — the tier does.
    () => {
      // A perfume Dekito sells in the other shop only is simply not in this one (Studio → "Dijual di"):
      // not listed, no page, not in the cart. Every buyer surface reads this hook, so this is the one cut.
      const here = products.filter((product) => isSoldInShop(product, isInternational));
      // ...and neither is its free vial.
      const awayNames = products.filter((product) => !here.includes(product)).map((product) => product.name);
      const shop = here.length === products.length ? products : carryCatalogFlags(
        here.map((product) => (isFreeVialProduct(product) ? vialProductWithout(product, awayNames) : product)),
        products,
      );
      const priced = applyTierPrices(shop, tier, index, formatRupiah, memberPercent, keepsMemberPrice);
      // The English shop reads the discovery sets by their English names (utils/discoverySet.js).
      // `loading` and `stale` hang off the array (useCatalogProducts), so they are carried across the rename.
      const base = tier === 'retail' ? attachMemberPrices(priced, memberIndex) : priced;
      const named = withShopNames(base, isInternational);
      return named === base ? base : carryCatalogFlags(named, base);
    },
    [products, tier, index, memberPercent, keepsMemberPrice, memberIndex, isInternational],
  );
};

export default useStorefrontProducts;
