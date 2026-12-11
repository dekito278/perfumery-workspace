// The buyer's own money beside the dollar price (Dekito, 11 Dec 2026): "orang tuh bisa tahu pasti kurang
// lebih harganya" — a buyer in Dubai reads AED without doing sums, and that is what makes a price attractive.
//
// It is a GUIDE, never the charge. The price stays US$ (his, the same in every country) and US$ is what the
// pay page asks for; the local figure carries "≈", is rounded, and moves with a daily market rate. Catalogue
// and product page lead with it (that is where a buyer is drawn in); cart and pay page lead with US$ (that
// is where they need the exact number to send).
//
// Import-free so the guard runs it.

// Currency → the destinations (CARD_COUNTRIES) that use it. A country missing here shows US$ only.
// Left out on purpose: AR CU IR KP LB SS SY VE ZW and XS (Somaliland) — an official rate there is not what
// people pay, so a "≈" figure would mislead more than help. ID is not a destination of the English shop, and
// rupiah never shows there anyway (18 Nov 2026).
const GROUPS = {
  EUR: 'AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC MT NL PT SI SK SM VA GF GP MQ RE YT ME KV IC XY',
  USD: 'US AS EC FM GU MH MP PR PW SV TC VG VI TL PA XB XE',
  XCD: 'AG AI DM GD KN LC MS VC XN',
  XOF: 'BF BJ CI GW ML NE SN TG',
  XAF: 'CF CG CM GA GQ TD',
  XPF: 'NC PF',
  AUD: 'AU KI NR TV',
  NZD: 'NZ CK NU',
  GBP: 'GB GG JE FK GI SH',
  DKK: 'DK FO GL',
  CHF: 'CH LI',
  XCG: 'XC XM',
};
const SINGLE = 'BN:BND HK:HKD KH:KHR LA:LAK MM:MMK MO:MOP MY:MYR PH:PHP SG:SGD TH:THB VN:VND CN:CNY JP:JPY '
  + 'KR:KRW PG:PGK TW:TWD CA:CAD MX:MXN AE:AED BD:BDT BH:BHD IN:INR JO:JOD KW:KWD LK:LKR MV:MVR NP:NPR '
  + 'OM:OMR PK:PKR QA:QAR SA:SAR CZ:CZK HU:HUF NO:NOK PL:PLN RO:RON SE:SEK TR:TRY ZA:ZAR AF:AFN AL:ALL '
  + 'AM:AMD AO:AOA AW:AWG AZ:AZN BA:BAM BB:BBD BI:BIF BM:BMD BO:BOB BR:BRL BS:BSD BT:BTN BW:BWP BY:BYN '
  + 'BZ:BZD CD:CDF CL:CLP CO:COP CR:CRC CV:CVE DJ:DJF DO:DOP DZ:DZD EG:EGP ER:ERN ET:ETB FJ:FJD GE:GEL '
  + 'GH:GHS GM:GMD GN:GNF GT:GTQ GY:GYD HN:HNL HT:HTG IL:ILS IQ:IQD IS:ISK JM:JMD KE:KES KG:KGS KM:KMF '
  + 'KY:KYD KZ:KZT LR:LRD LS:LSL LY:LYD MA:MAD MD:MDL MG:MGA MK:MKD MN:MNT MR:MRU MU:MUR MW:MWK MZ:MZN '
  + 'NA:NAD NG:NGN NI:NIO PE:PEN PY:PYG RS:RSD RU:RUB RW:RWF SB:SBD SC:SCR SD:SDG SL:SLE SO:SOS SR:SRD '
  + 'ST:STN SZ:SZL TJ:TJS TM:TMT TN:TND TO:TOP TT:TTD TZ:TZS UA:UAH UG:UGX UY:UYU UZ:UZS VU:VUV WS:WST '
  + 'YE:YER ZM:ZMW';

export const COUNTRY_CURRENCY = Object.freeze({
  ...Object.fromEntries(Object.entries(GROUPS).flatMap(([cur, list]) => list.split(' ').map((c) => [c, cur]))),
  ...Object.fromEntries(SINGLE.split(' ').map((pair) => pair.split(':'))),
});

/** The currency to show beside US$ for a destination, or '' when US$ alone is right. */
export const localCurrencyFor = (country) => {
  const currency = COUNTRY_CURRENCY[String(country || '').toUpperCase()] || '';
  return currency === 'USD' ? '' : currency;
};

/** Rounded the way a person would say it: 364 → 365, 2,341 → 2,340, 15,537 → 15,500, 145,237 → 145,000. */
export const roundLocal = (amount) => {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const digits = Math.floor(Math.log10(value)) + 1;
  const step = digits <= 2 ? 1 : digits === 3 ? 5 : 10 ** (digits - 3);
  return Math.max(step, Math.round(value / step) * step);
};

/**
 * "AED 365" for US$99 in the UAE, or '' when there is nothing honest to show (no currency, no rate, no price).
 * `rates` is per US dollar, keyed by lower-case code, the shape the rate file publishes.
 */
export const formatLocalPrice = (usd, currency, rates) => {
  const rate = Number(rates?.[String(currency || '').toLowerCase()]);
  const dollars = Number(usd);
  if (!currency || !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(dollars) || dollars <= 0) return '';
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(roundLocal(dollars * rate));
  } catch {
    return '';
  }
};
