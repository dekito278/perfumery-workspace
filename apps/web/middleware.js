// Vercel Routing Middleware: sends each visitor to the shop of the country they are in, before any page is
// served (Dekito, 18 Nov 2026). The rules, and what they leave alone, are in src/utils/shopByCountry.js.
import { countryCookie, shopRedirect } from './src/utils/shopByCountry.js';

export const config = {
  // Shop pages only — never files, the API, or the Studio. The function checks the page list again.
  matcher: [
    '/',
    '/en',
    '/:first(home|catalog|products|articles|about|bespoke|journal|help|terms|privacy|reviews|cart|checkout|welcome|hug|chant-nocturne|jaipong|porte-vers-le-paradis|trace-daventure|customer)/:rest*',
    '/en/:first(home|catalog|products|articles|about|bespoke|journal|help|terms|privacy|reviews|cart|checkout|welcome|hug|chant-nocturne|jaipong|porte-vers-le-paradis|trace-daventure|customer)/:rest*',
  ],
};

export default function middleware(request) {
  const decision = shopRedirect({
    url: request.url,
    country: request.headers.get('x-vercel-ip-country') || '',
    userAgent: request.headers.get('user-agent') || '',
    cookie: request.headers.get('cookie') || '',
  });
  // No decision: carry on to the page as asked (what @vercel/functions' next() sends).
  // The page pre-selects the shipping destination from this (see COUNTRY_COOKIE). Sent on the served page and
  // on the redirect, so it is there whichever the buyer's first response is.
  const visitor = countryCookie(request.headers.get('x-vercel-ip-country') || '');
  if (!decision) {
    const passThrough = new Headers({ 'x-middleware-next': '1' });
    if (visitor) passThrough.append('Set-Cookie', visitor);
    return new Response(null, { headers: passThrough });
  }
  const headers = new Headers({ Location: decision.location, 'Cache-Control': 'private, no-store' });
  if (decision.setCookie) headers.append('Set-Cookie', decision.setCookie);
  if (visitor) headers.append('Set-Cookie', visitor);
  return new Response(null, { status: 307, headers });
}
