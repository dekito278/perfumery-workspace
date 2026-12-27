// Where the background music plays (Dekito, 28 Dec 2026: "selain di bagian detail produk, seluruhnya nyala"):
// every shop page, cart, checkout, payment and order pages included. Not on a perfume's own page (it fades out
// there), and never in Studio or its login. Paths are inside the shop (the router's basename strips /en).
const MUSIC_PATHS = [
  /^\/$/, /^\/home$/, /^\/catalog$/, /^\/journal$/, /^\/articles\/[^/]+$/, /^\/about$/, /^\/help$/, /^\/reviews$/,
  /^\/bespoke$/, /^\/terms$/, /^\/privacy$/, /^\/cart$/, /^\/checkout$/, /^\/payment$/, /^\/pay\/[^/]+$/, /^\/welcome$/,
  /^\/customer(\/invoice\/[^/]+)?$/, /^\/track(-order)?(\/[^/]+)?$/,
];

export const musicAllowedOn = (pathname) => MUSIC_PATHS.some((re) => re.test(String(pathname).replace(/\/+$/, '') || '/'));
