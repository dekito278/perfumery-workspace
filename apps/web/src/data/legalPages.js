// What /terms and /privacy say, and to which shop. Import-free so the guard can run it.
//
// THE POLICIES ARE NOT RETYPED. Payment, shipping, returns and refunds are the Help page's own sentences
// (help.*), so the terms a buyer agrees to can never say something else than the page that explains them.
//
// The privacy lines describe what the code really stores and sends. Adding a tracker, a new service that
// receives buyer data, or a new field on an order means changing them too.

export const LEGAL_ROUTES = { terms: '/terms', privacy: '/privacy' };

export const LEGAL_COPY = {
  terms: { tab: 'terms.tab', meta: 'terms.meta', title: 'terms.title', lead: 'terms.lead', contact: 'terms.contact', nav: 'nav.terms' },
  privacy: { tab: 'privacy.tab', meta: 'privacy.meta', title: 'privacy.title', lead: 'privacy.lead', contact: 'privacy.contact', nav: 'nav.privacy' },
};

const TERMS = ({ isInternational, hasDoku, hasProblemWindow }) => [
  { id: 'who', title: 'legal.whoTitle', lines: ['legal.who'] },
  { id: 'price', title: 'terms.priceTitle', lines: ['terms.price', 'terms.mistake'] },
  {
    id: 'pay',
    title: 'help.orderTitle',
    lines: [isInternational ? 'help.orderEn' : hasDoku ? 'help.orderIdDoku' : 'help.orderIdTransfer'],
  },
  {
    id: 'ship',
    title: 'help.shipTitle',
    // The shipping rule the buyer agrees to, with the Help page's own sentence (30 Dec 2026: Terms never named it).
    lines: isInternational ? ['help.shipEn', 'help.shipEnShare', 'intlQuote.duties'] : ['help.shipId'],
  },
  {
    id: 'returns',
    title: 'help.returnsTitle',
    lines: [
      hasProblemWindow ? 'help.problemPromise' : 'help.problemAsk',
      'help.returnsChangeMind',
      'help.returnsCancel',
      'help.returnsBespoke',
      ...(isInternational ? ['help.returnsAbroad'] : []),
      'help.returnsRefund',
    ],
  },
  { id: 'use', title: 'terms.useTitle', lines: ['terms.use', 'terms.batch'] },
  // Member codes and buyer reviews exist in the Indonesian shop only.
  ...(isInternational ? [] : [{ id: 'member', title: 'terms.memberTitle', lines: ['help.member', 'terms.reviews'] }]),
  { id: 'content', title: 'terms.contentTitle', lines: ['terms.content', 'terms.brands'] },
  { id: 'law', title: 'terms.lawTitle', lines: ['terms.law', 'terms.changes'] },
];

const PRIVACY = ({ isInternational, hasDoku }) => [
  { id: 'who', title: 'legal.whoTitle', lines: ['legal.who'] },
  {
    id: 'collect',
    title: 'privacy.collectTitle',
    lines: ['privacy.collectOrder', 'privacy.collectProof', 'privacy.collectAccount', 'privacy.collectVisit'],
  },
  { id: 'why', title: 'privacy.whyTitle', lines: ['privacy.why', 'privacy.noAds'] },
  {
    id: 'share',
    title: 'privacy.shareTitle',
    lines: [
      'privacy.shareLead',
      'privacy.shareCourier',
      ...(!isInternational && hasDoku ? ['privacy.shareDoku'] : []),
      'privacy.shareHost',
      'privacy.shareGoogle',
      'privacy.shareChat',
      ...(isInternational ? ['privacy.shareRates'] : []),
    ],
  },
  { id: 'cookies', title: 'privacy.cookiesTitle', lines: ['privacy.cookies', 'privacy.storage'] },
  { id: 'keep', title: 'privacy.keepTitle', lines: ['privacy.keep'] },
  {
    id: 'rights',
    title: 'privacy.rightsTitle',
    lines: ['privacy.rights', ...(isInternational ? ['privacy.rightsAbroad'] : []), 'privacy.changes'],
  },
];

export const legalSections = (doc, shop = {}) => (doc === 'privacy' ? PRIVACY : TERMS)(shop);
