// Where the first-visit card may appear (Dekito, 1 Dec 2026): only on pages people browse — never over a
// cart, a form, a payment, an order or an account. Phone routes carry a /mobile prefix; /en is the router's
// basename and never reaches here.
// Not on a product page either (11 Dec 2026): it rose over the description right under the price, and that
// page already says the free-vial rule in its own block. The catalogue LIST keeps it.
const BROWSE = /^\/(?:home|catalog|about|help|reviews|(?:journal|articles)(?:\/.*)?)?$/;

export const isWelcomePage = (pathname = '/') => BROWSE.test(String(pathname).replace(/^\/mobile(?=\/|$)/, '') || '/');
