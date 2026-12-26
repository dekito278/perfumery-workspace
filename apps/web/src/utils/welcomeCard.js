// Where the first-visit card may appear (Dekito, 1 Dec 2026): only on pages people browse — never over a
// cart, a form, a payment, an order or an account. Phone routes carry a /mobile prefix; /en is the router's
// basename and never reaches here.
// Not on a product page either (11 Dec 2026): it rose over the description right under the price, and that
// page already says the free-vial rule in its own block. The catalogue LIST keeps it.
const BROWSE = /^\/(?:home|catalog|about|help|reviews|(?:journal|articles)(?:\/.*)?)?$/;

// One card per visit (buyer audit, 26 Dec 2026): the iPhone "add to Home Screen" card came up 9 s in and sat on
// top of the welcome card, covering its text and button. A visit that has shown the welcome card shows no
// install card; the next visit may. Kept in sessionStorage, so "visit" means this tab.
export const WELCOME_THIS_VISIT_KEY = 'solivagant.welcomeThisVisit.v1';
export const WELCOME_SHOWN_EVENT = 'solivagant:welcome-shown';
export const welcomeShownThisVisit = () => {
  try { return window.sessionStorage.getItem(WELCOME_THIS_VISIT_KEY) === '1'; } catch { return false; }
};

export const isWelcomePage = (pathname = '/') => BROWSE.test(String(pathname).replace(/^\/mobile(?=\/|$)/, '') || '/');
