// Where the first-visit card may appear (Dekito, 1 Dec 2026): only on pages people browse — never over a
// cart, a form, a payment, an order or an account. Phone routes carry a /mobile prefix; /en is the router's
// basename and never reaches here.
const BROWSE = /^\/(?:(?:home|catalog|about|help|journal|articles|reviews)(?:\/.*)?)?$/;

export const isWelcomePage = (pathname = '/') => BROWSE.test(String(pathname).replace(/^\/mobile(?=\/|$)/, '') || '/');
