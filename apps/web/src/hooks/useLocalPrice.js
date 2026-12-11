import { useEffect, useState } from 'react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { useShippingDestination } from '@/hooks/useShippingDestination.js';
import { formatLocalPrice, localCurrencyFor } from '@/utils/localCurrency.js';

// Daily market rates per US dollar (free, no key, ~340 currencies). Mirror first, CDN second; a visitor whose
// browser reaches neither simply sees US$ alone. Cached for 12 hours so a browse of 20 pages fetches once.
const RATE_SOURCES = [
  'https://latest.currency-api.pages.dev/v1/currencies/usd.json',
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
];
const CACHE_KEY = 'solivagant.fx.usd.v1';
const CACHE_MS = 12 * 60 * 60 * 1000;

let ratesPromise = null;
const loadRates = () => {
  if (ratesPromise) return ratesPromise;
  ratesPromise = (async () => {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached?.rates && Date.now() - cached.at < CACHE_MS) return cached.rates;
    } catch { /* storage blocked or junk: fetch */ }
    for (const url of RATE_SOURCES) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const rates = (await response.json())?.usd;
        if (!rates || typeof rates !== 'object') continue;
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rates })); } catch { /* fine */ }
        return rates;
      } catch { /* next source */ }
    }
    return null;
  })();
  return ratesPromise;
};

/**
 * `localFor(usd)` → "AED 365" (the buyer's own money, rounded, today's rate) or '' — English shop only, and
 * only for a destination whose currency is not the dollar. Resolved in an effect: prerendered HTML and the
 * first paint carry US$ alone, never one visitor's currency.
 */
export const useLocalPrice = () => {
  const { isInternational } = useTranslate();
  const { country } = useShippingDestination();
  const currency = isInternational ? localCurrencyFor(country) : '';
  const [rates, setRates] = useState(null);

  useEffect(() => {
    if (!currency) return undefined;
    let live = true;
    loadRates().then((loaded) => { if (live) setRates(loaded); });
    return () => { live = false; };
  }, [currency]);

  return {
    currency: rates && currency ? currency : '',
    localFor: (usd) => (rates && currency ? formatLocalPrice(usd, currency, rates) : ''),
  };
};
