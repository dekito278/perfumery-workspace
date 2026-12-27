// Where the background music plays (Dekito, 27 Dec 2026): the browsing pages only. A product page, the
// cart/checkout/payment pages, Studio and everything else fade it out. Paths are inside the shop (the
// router's basename strips /en). Anything not listed has no music.
const MUSIC_PATHS = [/^\/$/, /^\/home$/, /^\/catalog$/, /^\/journal$/, /^\/articles\/[^/]+$/, /^\/about$/, /^\/help$/, /^\/reviews$/, /^\/bespoke$/];

export const musicAllowedOn = (pathname) => MUSIC_PATHS.some((re) => re.test(String(pathname).replace(/\/+$/, '') || '/'));
