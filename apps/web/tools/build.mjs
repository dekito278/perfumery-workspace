#!/usr/bin/env node

import { undefinedExportsIn } from '../src/utils/chunkExportsAreDefined.js';
import { spawnSync } from 'node:child_process';
import { DEFAULT_SHARE_IMAGE as SHARE_IMAGE_PATH, buildOrganizationJsonLd, buildWebSiteJsonLd } from '../src/utils/seo.js';
import { MESSAGES, translate } from '../src/i18n/messages.js';
import { DEFAULT_SITE_FACTS } from '../src/data/siteFacts.js';
import { snippetImbalanceLimit } from '../src/utils/snippetBalance.js';
import { isSoldInShop } from '../src/utils/soldIn.js';
import { EN_PREFIX, alternateLinks, setDocumentLanguage, upsertAlternates } from './seo-artifacts.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const runNode = (args, options = {}) =>
  spawnSync(process.execPath, args, {
    cwd: webRoot,
    stdio: 'inherit',
    env: process.env,
    ...options,
  });

const vitePackageJsonPath = require.resolve('vite/package.json', {
  paths: [webRoot, path.resolve(webRoot, '..', '..')],
});
const viteBinPath = path.join(path.dirname(vitePackageJsonPath), 'bin', 'vite.js');
const viteResult = runNode([viteBinPath, 'build', '--outDir', 'dist']);

const BRAND_SUMMARY = 'Artisan perfume by Dekito, crafting quiet olfactive works from raw materials, memory, and personal ritual. Public storefront with a fragrance collection, bespoke consultation, and an editorial journal.';

const staticPublicPages = [
  {
    route: '/home',
    // The body a reader without JavaScript gets: the live page's own h1 and lead, in each shop's language.
    headingKey: 'home.ngTitle',
    leadKey: 'home.ngLead',
    idTitleKey: 'home.tab',
    idDescriptionKey: 'home.meta',
    title: 'SOLIVAGANT — Artisan perfume by Dekito',
    description: 'SOLIVAGANT is artisan perfume by Dekito, crafting quiet fragrance objects from raw materials, memory, and personal ritual.',
    heading: 'SOLIVAGANT',
    intro: 'Artisan perfume by Dekito, crafting quiet olfactive works from raw materials, memory, and personal ritual.',
    sections: [
      ['Fragrance Collection', 'A public catalog of perfume objects with notes, concentration, size variants, price, and availability.'],
      // Was "Request parfum custom through Aroma, Preferensi, Botol, Ongkir, and Bayar. Pre-order 7-14 hari."
      // on the English home: half Indonesian, and a lead time Studio can now change (2026-11-03).
      ['Bespoke Consultation', 'A perfume composed to order: tell us the direction, choose the size, and send the request.'],
      ['Journal', 'Editorial notes on scent memory, materials, the blending process, product stories, and perfumery culture.'],
    ],
  },
  {
    route: '/catalog',
    // The body a reader without JavaScript gets: the live page's own h1 and lead, in each shop's language.
    headingKey: 'catalog.title',
    leadKey: 'catalog.ngLead',
    idTitleKey: 'catalog.tab',
    idDescriptionKey: 'catalog.meta',
    title: 'Fragrance Collection - SOLIVAGANT',
    // Deliberately names no products. The previous description listed five, and four of them —
    // Chant Nocturne, Jaipong, Porte vers le Paradis, Trace d'Aventure — had been discontinued; their
    // routes now redirect to this page. Search results were advertising perfumes that cannot be bought.
    // A description that describes the collection instead of enumerating it cannot go stale.
    description: 'Explore the SOLIVAGANT fragrance collection: limited artisan perfume objects and quiet daily signatures, each with its notes, concentration, sizes, and price.',
    heading: 'Fragrance Collection',
    intro: 'Browse SOLIVAGANT public fragrance previews with product stories, notes pyramid, concentration, size variants, Rupiah price, and customer-facing availability.',
    // Replaced at build time by the live catalogue. This stays only for a build that cannot reach
    // Supabase, so it names no products — the previous list outlived four of the five it advertised.
    sections: [
      ['Objek terbatas', 'Small-batch artisan perfumes, released in limited runs.'],
      ['Signature harian', 'Quiet daily wear built for skin and atmosphere.'],
    ],

  },
  {
    route: '/bespoke',
    // The body a reader without JavaScript gets: the live page's own h1 and lead, in each shop's language.
    headingKey: 'bsp.title',
    leadKey: 'bsp.lead',
    idTitleKey: 'bsp.tab',
    idDescriptionKey: 'bsp.meta',
    // The English description below is half Indonesian — "Public flow: Aroma, Preferensi, Botol,
    // Ongkir, Bayar. Pre-order 7-14 hari." went out as the English shop's search-result sentence. The
    // English half of bsp.meta is Dekito's own clean twin of it, so the fix needs no new words. Revert
    // by deleting this one line.
    enDescriptionKey: 'bsp.meta',
    title: 'Bespoke Perfume Consultation - SOLIVAGANT',
    description: 'Request a SOLIVAGANT bespoke perfume: scent direction, bottle, delivery details, and payment.',
    heading: 'Bespoke Perfume Consultation',
    // No hand-written sections (removed 2026-11-03). They reached only the English page, under Indonesian
    // headings — Preferensi, Botol, Ongkir, Bayar — and promised a 100 ml bottle and a bottle choice the
    // bespoke form no longer offers. Both shops now get the live page's own heading and lead.
    sections: [],
  },
  {
    route: '/about',
    // The body a reader without JavaScript gets: the live page's own h1 and lead, in each shop's language.
    headingKey: 'about.title',
    leadKey: 'about.p1',
    idTitleKey: 'about.tab',
    idDescriptionKey: 'about.meta',
    title: 'About SOLIVAGANT — Artisan perfume by Dekito',
    // The page a fragrance database editor reads before entering the house, so the prerendered copy
    // carries the same facts the live page does and states no founding year, because nobody has.
    description: 'SOLIVAGANT is artisan perfume by Dekito, in Indonesia. Every bottle is blended and packed by Dekito and sold straight to the person who wears it.',
    heading: 'About SOLIVAGANT',
    intro: 'SOLIVAGANT is artisan perfume by Dekito: scents built from raw materials, memory and ritual, blended and packed by the perfumer and sold straight from our workbench in Indonesia and abroad.',
    sections: [
      ['The work', 'A scent is built from raw materials, memory and ritual, then tried again until it reads true.'],
      ['Bespoke', 'For a scent that is not in the collection, one is composed to order.'],
    ],
  },
  {
    route: '/help',
    // How to order and pay, shipping, tracking, a damaged parcel, privacy and contact (13 Nov 2026).
    headingKey: 'help.title',
    leadKey: 'help.lead',
    idTitleKey: 'help.tab',
    idDescriptionKey: 'help.meta',
    title: 'Help & Policies - SOLIVAGANT',
    description: 'How to order and pay, shipping, tracking, a damaged parcel, privacy, and how to reach SOLIVAGANT.',
    heading: 'Help & policies',
    intro: 'Everything about an order at SOLIVAGANT, on one page.',
    sections: [
      // The English shop's page: order in the cart (pay page + receipt) or on WhatsApp (11 Dec 2026).
      ['Order & pay', 'Add perfumes to the cart, choose your country, then place the order right there and pay in US dollars by Wise, Remitly, Western Union or a bank wire. Prefer to chat? Order on WhatsApp instead.'],
      ['Shipping', 'DHL from Indonesia at one flat rate to every country, free on larger orders.'],
    ],
  },
  {
    route: '/terms',
    headingKey: 'terms.title',
    leadKey: 'terms.lead',
    idTitleKey: 'terms.tab',
    idDescriptionKey: 'terms.meta',
    title: 'Terms & Conditions - SOLIVAGANT',
    description: 'The rules for ordering from SOLIVAGANT: prices, payment, shipping, cancelling, returns, and using the perfume.',
    heading: 'Terms & Conditions',
    intro: 'The rules for ordering from SOLIVAGANT: prices, payment, shipping, cancelling, returns, and using the perfume.',
    sections: [],
  },
  {
    route: '/privacy',
    headingKey: 'privacy.title',
    leadKey: 'privacy.lead',
    idTitleKey: 'privacy.tab',
    idDescriptionKey: 'privacy.meta',
    title: 'Privacy Policy - SOLIVAGANT',
    description: 'What SOLIVAGANT keeps about you, what it is for, who else receives it, and how to have it deleted.',
    heading: 'Privacy Policy',
    intro: 'What SOLIVAGANT keeps about you, what it is for, who else receives it, and how to have it deleted.',
    sections: [],
  },
  {
    route: '/journal',
    // The body a reader without JavaScript gets: the live page's own h1 and lead, in each shop's language.
    headingKey: 'journal.title',
    leadKey: 'journal.lead',
    idTitleKey: 'journal.tab',
    idDescriptionKey: 'journal.meta',
    title: 'Journal - SOLIVAGANT',
    description: 'SOLIVAGANT public editorial journal about scent memory, raw materials, the blending process, product stories, and perfumery culture.',
    heading: 'Journal',
    intro: 'Editorial notes from SOLIVAGANT on scent memory, raw materials, the blending process, product stories, and the culture of wearing fragrance.',
    // Replaced at build time by the live journal, for the same reason the catalogue above stopped
    // enumerating: these four titles were written once and the journal has moved on — measured
    // 30 Sep 2026, it held ONE published article and none of these was it. This stays only for a build
    // that cannot reach Supabase, so it names no articles.
    sections: [
      ['Scent memory', 'How a place, a gesture, or a remembered person becomes the structure of a brief.'],
      ['The blending process', 'Notes on materials, weighing, resting, and finishing a small perfume batch.'],
    ],
  },
];

const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[character]);

// Replace a <meta> tag's content, or insert it before </head> if it doesn't exist.
// (index.html no longer ships static OG tags — react-helmet owns them at runtime —
// so the prerendered marketing snapshots must inject rather than only replace.)
const replaceMetaContent = (html, selector, content) => {
  const escapedContent = escapeHtml(content);
  const pattern = new RegExp(`<meta ${selector} content="[^"]*" ?\\/?>`);
  const replacement = `<meta ${selector} content="${escapedContent}" />`;
  if (html.match(pattern)) return html.replace(pattern, replacement);
  return html.replace('</head>', `\t\t${replacement}\n\t</head>`);
};

const upsertCanonical = (html, href) => {
  const tag = `<link rel="canonical" href="${escapeHtml(href)}" />`;
  if (/<link rel="canonical"[^>]*>/i.test(html)) {
    return html.replace(/<link rel="canonical"[^>]*>/i, tag);
  }
  return html.replace('</head>', `\t\t${tag}\n\t</head>`);
};

// The <noscript> body of a prerendered page. It was one English block on both addresses — "Fragrance
// Collection … Quiet signatures for skin, atmosphere, and ritual" under lang="id" (measured 2026-11-02) —
// so the Indonesian page read English to every crawler that does not run scripts. Each language now gets
// the live page's own heading and lead out of the message file; the hand-written English sections go only
// to the English page, and the stock (catalogue, journal) to both, because it is product data.
const renderStaticFallback = (page, lang, facts = DEFAULT_SITE_FACTS) => {
  const M = MESSAGES[lang];
  const english = lang === 'en';
  const prefix = english ? EN_PREFIX : '';
  const sections = (english ? (page.sectionsEn || page.sections) : page.liveSections ? page.sections : []).map(([title, text]) => `
\t\t\t\t\t\t\t<article>
\t\t\t\t\t\t\t\t<h3>${escapeHtml(title)}</h3>
\t\t\t\t\t\t\t\t<p>${escapeHtml(text)}</p>
\t\t\t\t\t\t\t</article>`).join('');
  const links = [['/home', 'nav.home'], ['/catalog', 'nav.catalog'], ['/bespoke', 'nav.bespokeShort'], ['/journal', 'nav.journal']]
    .map(([route, key]) => `<a href="${route === '/journal' ? route : `${prefix}${route}`}">${escapeHtml(M[key])}</a>`).join('\n\t\t\t\t\t\t\t');

  return `<noscript>
\t\t\t\t<main class="app-boot-fallback" aria-label="SOLIVAGANT" data-boot-page>
\t\t\t\t\t<div>
\t\t\t\t\t\t<h1>${escapeHtml(M[page.headingKey] || page.heading)}</h1>
\t\t\t\t\t\t<p class="app-boot-description">${escapeHtml(page.leadKey ? translate(lang, page.leadKey, { days: facts.bespokeDays }) : page.intro)}</p>
\t\t\t\t\t\t<p class="app-boot-description">${escapeHtml(M['boot.needsJs'])}</p>${sections ? `
\t\t\t\t\t\t<section class="app-boot-sections">${sections}
\t\t\t\t\t\t</section>` : ''}
\t\t\t\t\t\t<div class="app-boot-links">
\t\t\t\t\t\t\t${links}
\t\t\t\t\t\t</div>
\t\t\t\t\t</div>
\t\t\t\t</main>
\t\t\t</noscript>`;
};

// `products` are the live rows the sitemap is built from. The catalogue snapshot lists them instead of a
// hand-written array: that array had gone stale and was advertising four discontinued perfumes with
// prices to every crawler and every visitor without JavaScript.
// The shop's name, logo and contact, for a crawler that reads the home page without running it: the live
// page adds the same two blocks once it runs (HomePage.jsx). 30 Dec 2026.
const withHomeJsonLd = (html, route, siteUrl, region) => (route !== '/home' || !siteUrl ? html : html.replace('</head>', [
  buildOrganizationJsonLd(siteUrl, process.env.VITE_STOREFRONT_WHATSAPP_NUMBER, region),
  buildWebSiteJsonLd(siteUrl, region),
].map((block) => `\t\t<script type="application/ld+json">${JSON.stringify(block)}</script>\n`).join('') + '\t</head>'));

const writeStaticPublicPages = (siteUrl, products = [], journal = [], facts = DEFAULT_SITE_FACTS) => {
  const distRoot = path.join(webRoot, 'dist');
  const indexPath = path.join(distRoot, 'index.html');
  if (!fs.existsSync(indexPath)) return;

  const baseHtml = fs.readFileSync(indexPath, 'utf8');

  // NO PRICE IN THE SNAPSHOT, and the rupiah is the reason.
  //
  // This block is written once per route and served to everyone, so the English address carried the
  // Indonesian price list: `curl /en/catalog | grep Rp` answered twelve times — Rp 429.000, Rp 750.000,
  // Rp 359.000 — four times the export price, to any crawler or anyone reading the source. A stockist
  // abroad found those figures and read them as the real price. Geo cannot fix it: one prerendered file
  // answers every IP.
  //
  // A second reason not to put the dollar price here instead: from 12 Nov 2026 the domestic prices are
  // scheduled, and a number baked into HTML at build time would go on showing the old one to crawlers
  // until the next deploy. The price belongs where it is read live — the rendered page and its JSON-LD.
  //
  // Dekito's decision, 2026-10-21, asked as option (a) against edge rendering per geo.
  // Each shop's snapshot names only what that shop sells (Studio → "Dijual di", utils/soldIn.js).
  const catalogSections = products
    .filter((product) => isSoldInShop(product, false))
    .slice(0, 12)
    .map((product) => [product.name, [product.description, product.concentration].filter(Boolean).join('. ')]);
  const catalogSectionsEn = products
    .filter((product) => isSoldInShop(product, true))
    .slice(0, 12)
    .map((product) => [product.name, [product.descriptionEn || product.description, product.concentration].filter(Boolean).join('. ')]);

  const journalSections = journal
    .slice(0, 12)
    .map((post) => [post.title, post.excerpt || post.category || '']);

  // The catalogue and the journal are STOCK — they change without anyone touching this file, and a
  // snapshot that enumerates them goes stale silently. The other two describe a flow, which does not.
  const liveSections = { '/catalog': catalogSections, '/journal': journalSections };

  staticPublicPages.forEach((rawPage) => {
    const live = liveSections[rawPage.route];
    const page = live && live.length
      ? { ...rawPage, sections: live, sectionsEn: rawPage.route === '/catalog' ? catalogSectionsEn : live, liveSections: true }
      : rawPage;
    const routeName = page.route.replace(/^\/+/, '');
    const routeDir = path.join(distRoot, routeName);
    const routePath = path.join(routeDir, 'index.html');
    const canonical = siteUrl ? `${siteUrl}${page.route}` : '';

    // THE INDONESIAN PAGE SPEAKS INDONESIAN. The copy on the page objects above was written for search
    // results and is English; it stayed English on BOTH addresses, so an Indonesian searcher met an
    // Indonesian shop (lang="id", x-default in the sitemap) described to them in English.
    //
    // The Indonesian words are not newly written here: they are the same strings the live page shows
    // through t(), out of the one message file, so the two cannot drift. Where a key is missing or
    // identical on purpose — home.tab and the whole journal, both recorded in IDENTICAL_ON_PURPOSE —
    // the English literal stands, which is the existing decision rather than an omission.
    const idTitle = MESSAGES.id[page.idTitleKey] || page.title;
    const idDescription = MESSAGES.id[page.idDescriptionKey] || page.description;

    let html = baseHtml
      .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(idTitle)}</title>`)
      .replace(/<noscript>[\s\S]*?<\/noscript>/, renderStaticFallback(page, 'id', facts));
    html = replaceMetaContent(html, 'name="description"', idDescription);
    html = replaceMetaContent(html, 'property="og:type"', 'website');
    html = replaceMetaContent(html, 'property="og:site_name"', 'SOLIVAGANT');
    html = replaceMetaContent(html, 'property="og:title"', idTitle);
    html = replaceMetaContent(html, 'property="og:description"', idDescription);
    // These four pages claimed a large-image card while offering no image at all, so a link shared to
    // WhatsApp or Instagram previewed as bare text — on the four pages most likely to be shared.
    const shareImage = siteUrl ? `${siteUrl}${SHARE_IMAGE_PATH}` : SHARE_IMAGE_PATH;
    html = replaceMetaContent(html, 'property="og:image"', shareImage);
    html = replaceMetaContent(html, 'name="twitter:image"', shareImage);
    html = replaceMetaContent(html, 'name="twitter:card"', 'summary_large_image');
    html = replaceMetaContent(html, 'name="twitter:title"', idTitle);
    html = replaceMetaContent(html, 'name="twitter:description"', idDescription);
    if (canonical) {
      html = replaceMetaContent(html, 'property="og:url"', canonical);
      html = replaceMetaContent(html, 'property="og:locale"', 'id_ID');
      html = upsertCanonical(html, canonical);
      if (page.route !== '/journal') {
        html = upsertAlternates(html, alternateLinks(siteUrl, page.route));
      }
    }

    fs.mkdirSync(routeDir, { recursive: true });
    // Into the file only: the English twin below is made from `html` and adds its own.
    fs.writeFileSync(routePath, withHomeJsonLd(html, page.route, siteUrl, 'id'));

    // And the English twin of the same page. The copy above is already written in English — these four
    // descriptions were written for search results, not for the Indonesian shop — so the twin differs
    // only in what it says about ITSELF: its own canonical, its own lang, and the pair of hreflang links
    // that stop Google from having to guess which of the two addresses is the real one.
    //
    // The journal is left out on purpose: journal_posts has no English columns, so /en/journal would be
    // a second address for the same Indonesian articles. robots.txt keeps crawlers off it.
    if (canonical && page.route !== '/journal') {
      const enCanonical = `${siteUrl}${EN_PREFIX}${page.route}`;
      // The twin says what the live English page says, out of the same message file: the literals above
      // had drifted from it ("Fragrance Collection" here, "Collection" live), so a crawler saw one title and
      // a reader another (2026-11-02). The literals stay only as the fallback for a key that does not exist.
      const enTitle = MESSAGES.en[page.idTitleKey] || page.title;
      const enDescription = MESSAGES.en[page.enDescriptionKey || page.idDescriptionKey] || page.description;
      let enHtml = setDocumentLanguage(html, 'en')
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(enTitle)}</title>`)
        .replace(/<noscript>[\s\S]*?<\/noscript>/, renderStaticFallback(page, 'en', facts));
      enHtml = replaceMetaContent(enHtml, 'name="description"', enDescription);
      enHtml = replaceMetaContent(enHtml, 'property="og:title"', enTitle);
      enHtml = replaceMetaContent(enHtml, 'property="og:description"', enDescription);
      enHtml = replaceMetaContent(enHtml, 'name="twitter:title"', enTitle);
      enHtml = replaceMetaContent(enHtml, 'name="twitter:description"', enDescription);
      enHtml = replaceMetaContent(enHtml, 'property="og:url"', enCanonical);
      enHtml = replaceMetaContent(enHtml, 'property="og:locale"', 'en_US');
      enHtml = upsertCanonical(enHtml, enCanonical);
      enHtml = upsertAlternates(enHtml, alternateLinks(siteUrl, page.route));
      enHtml = withHomeJsonLd(enHtml, page.route, siteUrl, 'en');
      const enDir = path.join(distRoot, EN_PREFIX.slice(1), routeName);
      fs.mkdirSync(enDir, { recursive: true });
      fs.writeFileSync(path.join(enDir, 'index.html'), enHtml);
      // The English SHELL: what the edge returns for every English address without its own file — /en/cart,
      // /en/track-order/…, an English 404. English and with the English card, as the eighth audit asked, but
      // claiming no canonical and no twins: the tenth audit (13 Nov 2026) found all of those pages declaring
      // themselves to be /en/home, with the home page's words in the boot screen. Same rule as the Indonesian
      // shell below. It lives at /en/app.html, NOT /en/index.html: Vercel serves a file that exists before
      // any rewrite, so a shell at /en/index.html also answered the bare /en address — the English home lost
      // its canonical (seen live, 13 Nov 2026). /en/index.html stays the English home's own file.
      if (page.route === '/home') {
        fs.writeFileSync(path.join(distRoot, EN_PREFIX.slice(1), 'index.html'), enHtml);
        const enShell = enHtml
          .replace(/[\t ]*<link rel="canonical"[^>]*>\n?/gi, '')
          .replace(/[\t ]*<link rel="alternate"[^>]*>\n?/gi, '')
          .replace(/[\t ]*<meta property="og:url"[^>]*>\n?/gi, '');
        fs.writeFileSync(path.join(distRoot, EN_PREFIX.slice(1), 'app.html'), enShell);
      }
    }
  });

  // The shell itself — dist/index.html — is what Vercel's catch-all returns, and that includes the bare
  // domain: RootRedirect renders HomePage in place on desktop, so "/" is a real page, not a redirect.
  // It shipped with a RELATIVE og:image, which the Open Graph spec does not allow and crawlers do not
  // resolve, and with no description at all. Sharing solivagantscent.com therefore previewed as a title
  // and nothing else, on the one URL most likely to be pasted into a chat.
  //
  // Meta only. No canonical: this same file answers /cart, /checkout and every unknown path, and a
  // canonical here would tell search engines all of them are the home page.
  const shellPage = staticPublicPages.find((page) => page.route === '/home');
  if (shellPage) {
    const shareImage = siteUrl ? `${siteUrl}${SHARE_IMAGE_PATH}` : SHARE_IMAGE_PATH;
    let shell = baseHtml;
    // The shell answers the bare domain, and the bare domain is the INDONESIAN shop: it speaks Indonesian
    // in a link preview too (Dekito, 13 Nov 2026 — WhatsApp showed "SOLIVAGANT is an artisan perfumery
    // atelier…" for solivagantscent.com). Same words as /home, from the one message file.
    const shellTitle = MESSAGES.id[shellPage.idTitleKey] || shellPage.title;
    const shellDescription = MESSAGES.id[shellPage.idDescriptionKey] || shellPage.description;
    shell = shell.replace(/<title>.*?<\/title>/, `<title>${escapeHtml(shellTitle)}</title>`);
    shell = replaceMetaContent(shell, 'name="description"', shellDescription);
    shell = replaceMetaContent(shell, 'property="og:type"', 'website');
    shell = replaceMetaContent(shell, 'property="og:site_name"', 'SOLIVAGANT');
    shell = replaceMetaContent(shell, 'property="og:locale"', 'id_ID');
    shell = replaceMetaContent(shell, 'property="og:title"', shellTitle);
    shell = replaceMetaContent(shell, 'property="og:description"', shellDescription);
    shell = replaceMetaContent(shell, 'property="og:image"', shareImage);
    shell = replaceMetaContent(shell, 'name="twitter:image"', shareImage);
    shell = replaceMetaContent(shell, 'name="twitter:card"', 'summary_large_image');
    shell = replaceMetaContent(shell, 'name="twitter:title"', shellTitle);
    shell = replaceMetaContent(shell, 'name="twitter:description"', shellDescription);
    fs.writeFileSync(indexPath, shell);
    console.log(`[seo] Shell meta filled in (share image ${siteUrl ? 'absolute' : 'relative — no site URL configured'}).`);
    // The 404 page (15 Nov 2026). vercel.json used to send EVERY unknown address to this shell with a 200,
    // so /halaman-tidak-ada was a page as far as a crawler or a link checker could tell (noindex aside).
    // The rewrites now name the app's real route prefixes; anything else falls through to Vercel's 404,
    // which serves dist/404.html WITH status 404. It is the same shell, so the app still boots and shows
    // its own "Kayaknya kamu nyasar" page in whichever shop the address belongs to — only the status differs.
    const notFound = shell.includes('name="robots"')
      ? shell.replace(/<meta name="robots"[^>]*>/i, '<meta name="robots" content="noindex" />')
      : shell.replace(/<\/head>/i, '    <meta name="robots" content="noindex" />\n  </head>');
    fs.writeFileSync(path.join(distRoot, '404.html'), notFound);
  }
};

// llms.txt describes the site to AI crawlers, so it lists the public storefront and
// nothing else. It is built from staticPublicPages — the same curated routes,
// titles and descriptions used for the prerendered marketing snapshots — rather
// than scraped from src/pages, which is how the previous generator ended up
// publishing the studio surface (/dashboard, /orders, /customers, /vouchermanagement,
// …) under filename-derived URLs that were mostly not real routes.
// Every prerendered page must offer a share image. Four of them claimed a large-image card while
// providing none, so sharing the home page, the catalogue, the journal or the bespoke page to WhatsApp
// previewed as bare text — and those are the four most likely to be shared.
const assertEveryPageHasShareImage = (distRoot) => {
  const bare = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const html = fs.readFileSync(full, 'utf8');
        const match = html.match(/<meta property="og:image" content="([^"]*)"/);
        if (!match || !match[1].trim()) bare.push(path.relative(distRoot, full) || 'index.html');
      }
    }
  };
  walk(distRoot);

  if (bare.length) {
    throw new Error(
      `these prerendered pages ship no og:image, so a shared link previews as bare text:\n  ${bare.join('\n  ')}`,
    );
  }
};

const writeLlmsTxt = (distRoot, siteUrl) => {
  const absolute = (route) => (siteUrl ? `${siteUrl}${route}` : route);
  const body = staticPublicPages
    // The English shop's own title and description, the ones its pages carry: page.description for /bespoke
    // read "Public flow: Aroma, Preferensi, Botol, Ongkir, Bayar. Pre-order 7-14 hari." until 2026-11-03.
    .map((page) => `- [${MESSAGES.en[page.idTitleKey] || page.title}](${absolute(page.route)}): `
      + `${MESSAGES.en[page.enDescriptionKey || page.idDescriptionKey] || page.description}`)
    .join('\n');

  fs.writeFileSync(
    path.join(distRoot, 'llms.txt'),
    `# SOLIVAGANT\n\n> ${BRAND_SUMMARY}\n\n## Pages\n${body}\n`,
  );
};

// The Studio photos (site-images bucket) baked into the home page, so its hero starts downloading with the
// page instead of after the app has run AND listed the bucket (15 Nov 2026: ~6 s on a slow phone before
// the hero appeared). window.__SITE_IMAGES__ seeds useSiteImages, which still re-lists the bucket and wins
// if Studio changed a photo after this deploy. The preload is added only on the home addresses: the shell
// file also answers /cart, /checkout and the rest, which have no hero. Any failure bakes nothing, and the
// page behaves exactly as before.
const BAKED_HOME_FILES = ['index.html', 'home/index.html', 'en/index.html', 'en/home/index.html'];
const bakeSiteImages = async (env) => {
  if (!env.supabaseUrl || !env.supabaseKey) return;
  const {
    SITE_IMAGES_BUCKET, SITE_IMAGES_FOLDER, siteImageEntries, PHONE_HERO_WIDTHS, PHONE_HERO_MEDIA, DESKTOP_HERO_MEDIA,
  } = await import('../src/utils/siteImageMap.js');
  const { getOptimizedStorageImageUrl, getStorageImageSrcSet } = await import('../src/utils/storageImage.js');
  let files;
  try {
    const res = await fetch(`${env.supabaseUrl}/storage/v1/object/list/${SITE_IMAGES_BUCKET}`, {
      method: 'POST',
      headers: { apikey: env.supabaseKey, Authorization: `Bearer ${env.supabaseKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: SITE_IMAGES_FOLDER, limit: 100, offset: 0 }),
    });
    if (!res.ok) throw new Error(`storage ${res.status}`);
    files = await res.json();
  } catch (error) {
    console.warn('[site-images] not baked:', error.message || error);
    return;
  }
  const publicUrlFor = (name) => `${env.supabaseUrl}/storage/v1/object/public/${SITE_IMAGES_BUCKET}/${SITE_IMAGES_FOLDER}/${name}`;
  const map = Object.fromEntries(siteImageEntries(files, publicUrlFor));
  const hero = map['home-hero'];
  const links = hero ? [
    { media: PHONE_HERO_MEDIA, href: getOptimizedStorageImageUrl(hero, PHONE_HERO_WIDTHS.at(-1)), srcset: getStorageImageSrcSet(hero, PHONE_HERO_WIDTHS) },
    { media: DESKTOP_HERO_MEDIA, href: getOptimizedStorageImageUrl(hero, 1600), srcset: getStorageImageSrcSet(hero) },
  ] : [];
  const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
  const script = '<script data-site-images>window.__SITE_IMAGES__=' + json(map) + ';(function(){'
    + "var p=location.pathname.replace(/\\/+$/,'')||'/';"
    + "if(['/','/home','/en','/en/home'].indexOf(p)<0)return;"
    + 'var l=' + json(links) + ';'
    + "for(var i=0;i<l.length;i++){var e=document.createElement('link');e.rel='preload';e.as='image';"
    + "e.setAttribute('imagesrcset',l[i].srcset);e.setAttribute('imagesizes','100vw');e.media=l[i].media;e.href=l[i].href;"
    + 'document.head.appendChild(e);}})();</script>';
  let baked = 0;
  for (const rel of BAKED_HOME_FILES) {
    const file = path.join(webRoot, 'dist', rel);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8').replace(/\s*<script data-site-images>[\s\S]*?<\/script>/, '');
    fs.writeFileSync(file, html.replace(/<\/head>/i, `    ${script}\n  </head>`));
    baked += 1;
  }
  console.log(`[site-images] ${Object.keys(map).length} Studio photo(s) baked into ${baked} home file(s)${hero ? ', hero preloaded' : ''}.`);
};

const generateSeoArtifacts = async () => {
  const distRoot = path.join(webRoot, 'dist');
  const indexPath = path.join(distRoot, 'index.html');
  if (!fs.existsSync(indexPath)) return;

  const {
    STATIC_PUBLIC_ROUTES, resolveEnv, fetchPublicProducts, fetchPublishedJournal, fetchSiteFacts,
    writeProductPages, writeJournalPages, writeSitemap, finalizeRobots,
  } = await import('./seo-artifacts.mjs');

  const env = resolveEnv(webRoot);
  if (!env.siteUrl) {
    console.warn('[seo] No site URL configured (set VITE_PUBLIC_SITE_URL). Skipping canonical URLs, product prerender, and sitemap.');
  }

  assertAdvertisedRoutesExist(STATIC_PUBLIC_ROUTES);
  let products = [];
  let journal = [];
  try {
    [products, journal] = await Promise.all([fetchPublicProducts(env), fetchPublishedJournal(env)]);
  } catch (error) {
    // A 4xx is not an outage: Supabase answered and refused the query, which means the code asks for a
    // column the database does not have yet. Measured 2026-11-03 — code for a pending migration built
    // GREEN with every product page gone and the sitemap down from 53 URLs to 9. Fail instead, so the live
    // deployment stays as it was until the migration has run. An outage (5xx, network) still only warns.
    if (/Supabase 4\d\d /.test(String(error.message || '')) && !process.env.SEO_ALLOW_EMPTY_CATALOG) {
      console.error(`[seo] ${error.message} — the database refused the build's own query. Run the pending `
        + 'migration first (supabase/migrations), or set SEO_ALLOW_EMPTY_CATALOG=1 to build without the pages.');
      process.exit(1);
    }
    console.warn('[seo] Supabase fetch failed, skipping product prerender/sitemap products:', error.message || error);
  }

  // A shop that builds with zero products is a configuration bug, not an empty catalogue: it shipped for
  // months as an unindexable storefront because nothing complained. Only fatal when the fetch itself
  // succeeded — a Supabase outage lands in the catch above and must not block an urgent deploy. The
  // escape hatch is for a genuinely empty environment.
  if (!products.length && journal.length && !process.env.SEO_ALLOW_EMPTY_CATALOG) {
    console.error(
      '[seo] Supabase answered but returned zero products, while the journal fetch worked — so this is not '
      + 'connectivity. Check that fetchPublicProducts still reads a table the anon key can see '
      + '(storefront_products_public), and that RLS on it has not changed. Set SEO_ALLOW_EMPTY_CATALOG=1 to '
      + 'build anyway.',
    );
    process.exit(1);
  }

  // Apart from the Promise.all above on purpose: the facts are optional (their defaults are the shop's
  // last words), so a missing row must never cost the build its products.
  const facts = await fetchSiteFacts(env);
  writeStaticPublicPages(env.siteUrl, products, journal, facts);
  await bakeSiteImages(env);
  writeLlmsTxt(distRoot, env.siteUrl);

  if (env.siteUrl && (products.length || journal.length)) {
    const baseHtml = fs.readFileSync(indexPath, 'utf8');
    if (products.length) {
      console.log(`[seo] Prerendered ${writeProductPages(distRoot, baseHtml, products, env.siteUrl)} product page(s).`);
    }
    if (journal.length) {
      // No cover: the photo of the perfume the article is about (30 Dec 2026), as the live page does.
      const withImages = journal.map((post) => ({
        ...post,
        image: post.image || products.find((product) => product.slug === post.relatedProductSlug)?.image || '',
      }));
      console.log(`[seo] Prerendered ${writeJournalPages(distRoot, baseHtml, withImages, env.siteUrl)} journal article(s).`);
    }
  }

  assertPrerenderedPagesAreIntact();
  assertEveryPageHasShareImage(distRoot);

  const urls = writeSitemap(distRoot, env.siteUrl, { products, journal });
  assertLanguagePairsAreCoherent(env.siteUrl, [
    ...STATIC_PUBLIC_ROUTES.filter((route) => route !== '/journal'),
    ...products.map((product) => `/catalog/${product.slug}`),
  ]);
  if (urls) {
    finalizeRobots(distRoot, env.siteUrl);
    console.log(`[seo] Wrote sitemap.xml with ${urls} URL(s).`);
    assertAdvertisedRoutesExist(sitemapPaths(distRoot), 'sitemap URL');
  }
};

// The bespoke option prices live in storefront_bespoke_options. defaultBespokeSettings in
// services/bespokeSettingsService.js is the copy the app falls back to when that table cannot be reached,
// and it had drifted a long way: 30 ml read Rp 350.000 there against Rp 200.000 in the shop, with
// different labels besides. Nothing compared them, and nothing would have.
//
// A warning, never a failure. Prices are changed in the studio, not in a deploy, so a stale fallback must
// not block shipping an unrelated fix — and a build that cannot reach Supabase must still succeed.
const warnIfBespokeDefaultsDrifted = async () => {
  const COLLECTIONS = { bottleSizes: 'bottleSizes', bottleTypes: 'bottleTypes', capDesigns: 'capDesigns', labelDesigns: 'labelDesigns', exoticMaterials: 'exoticMaterials' };
  try {
    const { resolveEnv } = await import('./seo-artifacts.mjs');
    const { supabaseUrl, supabaseKey } = resolveEnv(webRoot);
    if (!supabaseUrl || !supabaseKey) return;

    const response = await fetch(`${supabaseUrl}/rest/v1/storefront_bespoke_options?select=collection_key,label,price,enabled`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length) return;

    const source = fs.readFileSync(path.join(webRoot, 'src', 'services', 'bespokeSettingsService.js'), 'utf8');
    const block = source.slice(source.indexOf('export const defaultBespokeSettings'), source.indexOf('const toSlug'));

    const differences = [];
    for (const key of Object.keys(COLLECTIONS)) {
      const section = block.slice(block.indexOf(`${key}: [`), block.indexOf(']', block.indexOf(`${key}: [`)));
      // Accept either quote style: one description contains a newline, so those entries are written with
      // double quotes and JSON escaping rather than single quotes.
      const bundled = new Map([...section.matchAll(/label: (?:'([^']*)'|"((?:[^"\\]|\\.)*)")[\s\S]*?price: (\d+)/g)]
        .map((m) => [m[1] ?? JSON.parse(`"${m[2]}"`), Number(m[3])]));
      const live = new Map(rows.filter((row) => row.collection_key === key && row.enabled !== false).map((row) => [row.label, Number(row.price || 0)]));

      for (const [label, price] of live) {
        if (!bundled.has(label)) differences.push(`${key}: the shop has "${label}" (${price}); the fallback does not`);
        else if (bundled.get(label) !== price) differences.push(`${key}: "${label}" is ${price} in the shop, ${bundled.get(label)} in the fallback`);
      }
      for (const label of bundled.keys()) {
        if (!live.has(label)) differences.push(`${key}: the fallback still offers "${label}"; the shop does not`);
      }
    }

    if (differences.length) {
      console.warn(
        `[bespoke] WARNING: ${differences.length} difference(s) between the bundled fallback prices and the `
        + `shop. Customers only see the fallback while storefront_bespoke_options is unreachable, but while `
        + `it drifts that view is wrong:\n  ${differences.join('\n  ')}\n  Update defaultBespokeSettings in `
        + 'src/services/bespokeSettingsService.js.',
      );
    } else {
      console.log('[bespoke] fallback option prices match the shop.');
    }
  } catch {
    // Offline, timed out, or the table moved: none of that should stop a deploy.
  }
};

// Some numbers are configured twice — once for the cron or the order endpoint, once for the browser,
// where the value is baked in at build time. Each pair used to be held together by a comment asking
// whoever changed one to remember the other. Both sides act on these, so a mismatch is silent and costs
// money: an unpaid order cancelled early is a lost sale, and a shipping weight that differs from the
// buyer's quote means the order is created at a fee they never saw.
//
// Each entry resolves both sides the way the shipped code actually does, including its fallbacks.
const PAIRED_ENV = [
  {
    what: 'payment reservation TTL (hours)',
    server: (env) => env('PAYMENT_RESERVATION_TTL_HOURS'),
    client: (env) => env('VITE_PAYMENT_RESERVATION_TTL_HOURS'),
    fallback: 24,
    names: ['PAYMENT_RESERVATION_TTL_HOURS', 'VITE_PAYMENT_RESERVATION_TTL_HOURS'],
    consequence: 'the cron and the browser would cancel unpaid reservations at different times, and the studio would show the buyer a deadline nobody enforces',
  },
  {
    what: 'per-item shipping weight (grams)',
    // api/orders/create.js reads DEFAULT_ITEM_WEIGHT_GRAM and falls back to the client's own variable,
    // so setting only the VITE one keeps both sides equal — only an explicit server override can drift.
    server: (env) => env('DEFAULT_ITEM_WEIGHT_GRAM') || env('VITE_DEFAULT_ITEM_WEIGHT_GRAM'),
    client: (env) => env('VITE_DEFAULT_ITEM_WEIGHT_GRAM'),
    fallback: 300,
    names: ['DEFAULT_ITEM_WEIGHT_GRAM', 'VITE_DEFAULT_ITEM_WEIGHT_GRAM'],
    consequence: 'the buyer would be quoted one ongkir at checkout and the order created with another, because api/orders/create.js reprices shipping from its own weight',
  },
  {
    // Same shape as the weight above, and found the same way: the server reads its own name and falls
    // back to the client's, so setting only the VITE one keeps both halves on one project and only an
    // explicit server override can drift. What makes this one worth the check is the consequence, not
    // the likelihood — the two sides would not disagree by a number, they would be looking at two
    // different databases.
    what: 'Supabase project URL',
    kind: 'text',
    server: (env) => env('SUPABASE_URL') || env('VITE_SUPABASE_URL'),
    client: (env) => env('VITE_SUPABASE_URL'),
    names: ['SUPABASE_URL', 'VITE_SUPABASE_URL'],
    consequence: 'the browser would read the catalogue from one project while every order, webhook and nightly sweep wrote to another, and Studio would never see the orders being placed',
  },
];

// The canonical origin is resolved twice, and the two chains are not the same. tools/seo-artifacts.mjs
// also honours SITE_URL, which the browser cannot see — a non-VITE variable is never exposed to the
// bundle. Set only SITE_URL and the prerendered pages carry one canonical while every runtime canonical,
// og:url and JSON-LD carries another: two different origins claiming to be the same page, which is how
// a search engine is told to ignore the hint entirely.
//
// The default is also written out as a literal in both files, so that is compared here rather than
// trusted to stay equal.
const assertCanonicalOriginAgrees = async () => {
  const { loadDotEnv } = await import('./seo-artifacts.mjs');
  const fileEnv = loadDotEnv(webRoot);
  const env = (name) => String(process.env[name] ?? fileEnv[name] ?? '').trim();

  const runtimeSource = fs.readFileSync(path.join(webRoot, 'src', 'utils', 'seo.js'), 'utf8');
  const runtimeDefault = runtimeSource.match(/DEFAULT_SITE_URL = '([^']+)'/)?.[1];
  const buildSource = fs.readFileSync(path.join(webRoot, 'tools', 'seo-artifacts.mjs'), 'utf8');
  const buildDefault = buildSource.match(/DEFAULT_SITE_URL = '([^']+)'/)?.[1];
  if (!runtimeDefault || !buildDefault) {
    console.error('[origin] could not read DEFAULT_SITE_URL from both resolvers — update this guard.');
    process.exit(1);
  }
  if (runtimeDefault !== buildDefault) {
    console.error(`[origin] DEFAULT_SITE_URL is "${buildDefault}" in tools/seo-artifacts.mjs but "${runtimeDefault}" in src/utils/seo.js.`);
    process.exit(1);
  }

  const trim = (value) => value.replace(/\/+$/, '');
  // Exactly the chains the two files use today.
  const built = trim(env('VITE_PUBLIC_SITE_URL') || env('SITE_URL') || env('VITE_SITE_URL') || buildDefault);
  const runtime = trim(env('VITE_PUBLIC_SITE_URL') || env('VITE_SITE_URL') || runtimeDefault);

  if (built !== runtime) {
    console.error(
      `[origin] prerendered pages would claim ${built} while the running app claims ${runtime}. SITE_URL is `
      + 'set but the browser cannot read it — only VITE_ variables reach the bundle. Set '
      + 'VITE_PUBLIC_SITE_URL to the origin you want.',
    );
    process.exit(1);
  }
  console.log(`[origin] canonical origin: ${built} in both the prerender and the app.`);

  // Whichever origin is configured, it has to be the one that actually answers. Pointing the sitemap and
  // every canonical at a host that 307s to another host tells a crawler the page lives somewhere it does
  // not: the URLs it is given all redirect, and a canonical aimed at a redirect is a weak signal at best.
  // A warning, never a failure — the build must not depend on the network being up.
  try {
    const probe = await fetch(`${built}/catalog`, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(4000),
    });
    if (probe.status >= 300 && probe.status < 400) {
      const target = probe.headers.get('location') || '(unknown)';
      console.warn(
        `[origin] WARNING: ${built} answers ${probe.status} and redirects to ${target}. Every sitemap URL `
        + 'and every canonical tag currently points at a redirect. Set VITE_PUBLIC_SITE_URL to the origin '
        + 'that serves 200 directly.',
      );
    }
  } catch {
    // Offline, DNS not resolving, or the site is down: none of that should stop a deploy.
  }
};

// QRIS is one environment variable away from taking money the shop cannot confirm.
//
// api/doku/qris.js mints a real SNAP QRIS code and works. Nothing can CONFIRM one: notification.js only
// understands the Jokul envelope and status.js polls the Jokul checkout API, so a SNAP payment never
// marks its order paid — and the reservation sweep then cancels that order 24 hours later. A buyer pays,
// and the order they paid for is cancelled.
//
// That warning has been written in two comments since audit round 7, in files nobody opens to decide an
// env var. `VITE_QRIS_ENABLED=true` is set in a Vercel dashboard, and comments do not reach there. This
// turns the warning into a gate: switch QRIS on before the webhook can read a SNAP notification and the
// build refuses.
//
// The marker is what a SNAP branch must actually name — DOKU's own field for the invoice a SNAP
// notification is about. A branch that handles SNAP cannot avoid reading it, and no amount of unrelated
// editing produces it by accident.
const assertQrisCanBeConfirmed = async () => {
  const { loadDotEnv } = await import('./seo-artifacts.mjs');
  const fileEnv = loadDotEnv(webRoot);
  const enabled = String(process.env.VITE_QRIS_ENABLED ?? fileEnv.VITE_QRIS_ENABLED ?? '').trim().toLowerCase() === 'true';
  if (!enabled) {
    console.log('[qris] off — the SNAP payment path stays dark until its webhook branch exists.');
    return;
  }

  const webhook = fs.readFileSync(path.join(webRoot, 'api', 'doku', 'notification.js'), 'utf8');
  if (!/partnerReferenceNo/.test(webhook)) {
    console.error(
      '[qris] VITE_QRIS_ENABLED is true, but api/doku/notification.js has no SNAP branch — it still reads '
      + 'only the Jokul envelope, and api/doku/status.js polls the Jokul checkout API. A QRIS payment '
      + 'would never mark its order paid, and the reservation sweep would cancel that order 24 hours '
      + 'later: the buyer pays, and the order they paid for is cancelled.\n'
      + '  Add the branch first (verify X-SIGNATURE as HMAC-SHA512 over '
      + '`POST:<path>:<accessToken>:<sha256hex(body)>:<X-TIMESTAMP>`, then map partnerReferenceNo + '
      + 'latestTransactionStatus through mapDokuStatus), verify it against the DOKU sandbox, and only '
      + 'then switch this on.',
    );
    process.exit(1);
  }
  console.log('[qris] on, and the webhook can read a SNAP notification.');
};

const assertPairedEnvAgrees = async () => {
  // Read what Vite will actually bake in, not just the shell: on Vercel the project variables arrive in
  // process.env, but locally they live in apps/web/.env, and comparing only process.env would report a
  // clean pair while the bundle carried a different number.
  const { loadDotEnv } = await import('./seo-artifacts.mjs');
  const fileEnv = loadDotEnv(webRoot);
  const env = (name) => process.env[name] ?? fileEnv[name];

  reportStorefrontWhatsApp((name) => String(env(name) ?? ''));

  for (const pair of PAIRED_ENV) {
    const rawServer = String(pair.server(env) ?? '').trim();
    const rawClient = String(pair.client(env) ?? '').trim();
    // A URL pair has no fallback to default to and nothing to compare numerically: an unset pair is the
    // app's own problem (supabaseClient throws on a missing VITE_SUPABASE_URL), while two values that
    // disagree is this check's problem.
    if (pair.kind === 'text') {
      if (rawServer && rawClient && rawServer.replace(/\/$/, '') !== rawClient.replace(/\/$/, '')) {
        console.error(
          `[env] ${pair.what}: server "${rawServer}", browser "${rawClient}" — set ${pair.names[0]} and `
          + `${pair.names[1]} to the same project. Left as is, ${pair.consequence}.`,
        );
        process.exit(1);
      }
      console.log(`[env] ${pair.what}: ${rawClient || rawServer ? 'one project on both sides' : 'unset here'}.`);
      continue;
    }
    const server = rawServer ? Number(rawServer) : pair.fallback;
    const client = rawClient ? Number(rawClient) : pair.fallback;

    if (!Number.isFinite(server) || !Number.isFinite(client) || server <= 0 || client <= 0) {
      console.error(`[env] ${pair.names[0]}="${rawServer}" / ${pair.names[1]}="${rawClient}" — ${pair.what} must be a positive number.`);
      process.exit(1);
    }
    if (server !== client) {
      // Name only the side that is actually missing. Saying "one of them is unset" when both are set
      // sends whoever reads this looking in the wrong place.
      const unset = [!rawServer && pair.names[0], !rawClient && pair.names[1]].filter(Boolean);
      const hint = unset.length
        ? `${unset.join(' and ')} ${unset.length > 1 ? 'are' : 'is'} unset and defaulting to ${pair.fallback}`
        : 'both are set, to different values';
      console.error(
        `[env] ${pair.what}: server ${server}, browser ${client} — ${hint}. Set ${pair.names[0]} and `
        + `${pair.names[1]} to the same value. Left as is, ${pair.consequence}.`,
      );
      process.exit(1);
    }
    console.log(`[env] ${pair.what}: ${server} on both sides${rawServer || rawClient ? '' : ' (default)'}.`);
  }
};

// The overseas-enquiry button hides itself when no WhatsApp number is configured — deliberately, since a
// button that opens WhatsApp with no recipient is worse than no button. The cost of that choice is that
// a missing variable removes a storefront feature in complete silence, which is exactly the sort of thing
// nobody notices until a buyer asks why they cannot contact anyone. So the build says which it is.
const reportStorefrontWhatsApp = (env) => {
  const raw = env('VITE_STOREFRONT_WHATSAPP_NUMBER') || '';
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) {
    console.warn('[env] VITE_STOREFRONT_WHATSAPP_NUMBER is empty — the "Tanya ongkir" button will not '
      + 'appear on the storefront. Set it here and in Vercel.');
    return;
  }
  console.log(`[env] storefront WhatsApp: ${digits} (overseas enquiry button is live).`);
};

// Every prerendered page must still be a page. Eighteen product pages and a journal article shipped as
// blank documents because the title replacement started matching at a <title> written inside an HTML
// comment and ran to the real </title>, eating the comment's closing --> along the way. The rest of the
// file — the stylesheet, #root and the module script — was then swallowed by an unterminated comment.
// Nothing noticed: the files were the right size, returned 200, and carried correct meta tags.
const assertPrerenderedPagesAreIntact = () => {
  const distRoot = path.join(webRoot, 'dist');
  if (!fs.existsSync(distRoot)) return;

  const pages = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'assets') walk(full);
      else if (entry.name === 'index.html') pages.push(full);
    }
  };
  walk(distRoot);

  const broken = [];
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8');
    const opens = (html.match(/<!--/g) || []).length;
    const closes = (html.match(/-->/g) || []).length;
    const rel = path.relative(distRoot, page);
    if (opens !== closes) broken.push(`${rel}: ${opens} <!-- but ${closes} --> (an unterminated comment hides the rest of the page)`);
    else if (!html.includes('id="root"')) broken.push(`${rel}: no #root element`);
    else if (!/<script[^>]+type="module"/.test(html)) broken.push(`${rel}: no module script, so the app never boots`);
    else if ((html.match(/<title>/g) || []).length !== 1) {
      // A <title> written inside a comment counts here on purpose: that is exactly what the title
      // replacement used to latch onto, and keeping the tag out of prose keeps the trap from returning.
      broken.push(`${rel}: ${(html.match(/<title>/g) || []).length} <title> tags — one of them may be inside a comment, which is what broke the prerender before; do not write the tag name as markup in prose`);
    }
  }

  if (broken.length) {
    console.error(`[prerender] ${broken.length} of ${pages.length} prerendered page(s) would render blank:\n  ${broken.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`[prerender] ${pages.length} page(s) intact.`);
};

// The two shops must agree about each other, or hreflang is worse than not shipping it at all.
//
// Google reads an hreflang set only when every page in it names every other AND names itself, and it
// drops the whole set the moment one page disagrees. The trap is that nothing looks broken when it does:
// the pages still load, the tags are still there, and the English shop just quietly stops being indexed
// — the exact outcome this was built to fix. Checked against what is actually ON DISK, so it catches a
// twin that was never written as readily as one whose tags went wrong.
const assertLanguagePairsAreCoherent = (siteUrl, expectedRoutes = []) => {
  const distRoot = path.join(webRoot, 'dist');
  if (!siteUrl || !expectedRoutes.length) return;

  const enRoot = path.join(distRoot, EN_PREFIX.slice(1));
  // The list of pages to check comes from what the build MEANT to write, never from what is sitting in
  // dist/en. Reading it off the English shop is how the first version of this check passed while all 18
  // English product pages were missing: nothing was there to be found wrong.
  const routes = expectedRoutes;
  const written = [];
  if (fs.existsSync(enRoot)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(path.join(dir, entry.name));
        else if (entry.name === 'index.html') written.push(`/${path.relative(enRoot, dir)}`);
      }
    };
    walk(enRoot);
  }

  const problems = [];
  const tagsIn = (html, re) => html.match(re) || [];

  for (const route of routes) {
    const pair = [
      { lang: 'id', file: path.join(distRoot, route.slice(1), 'index.html'), url: `${siteUrl}${route}` },
      { lang: 'en', file: path.join(enRoot, route.slice(1), 'index.html'), url: `${siteUrl}${EN_PREFIX}${route}` },
    ];
    for (const { lang, file, url } of pair) {
      if (!fs.existsSync(file)) {
        problems.push(`${route}: the ${lang} half was never written (${path.relative(distRoot, file)})`);
        continue;
      }
      const html = fs.readFileSync(file, 'utf8');
      if (!new RegExp(`<html lang="${lang}"`).test(html)) {
        problems.push(`${route} [${lang}]: the document does not say lang="${lang}"`);
      }
      const canonical = tagsIn(html, /<link rel="canonical" href="([^"]+)"/)[1];
      if (canonical !== url) {
        problems.push(`${route} [${lang}]: canonical is ${canonical || 'missing'}, not its own address ${url}`);
      }
      const alternates = tagsIn(html, /<link rel="alternate"[^>]*>/g);
      if (alternates.length !== 3) {
        problems.push(`${route} [${lang}]: ${alternates.length} hreflang link(s), expected id + en + x-default`);
      } else if (!alternates.some((tag) => tag.includes(`href="${url}"`))) {
        problems.push(`${route} [${lang}]: the hreflang set never names this page — Google drops a set that is not self-referential`);
      }
      // The English page states its own price in DOLLARS (the overseas row, read at build time through
      // storefront_prices_for_me — Dekito's brief, 14 Nov 2026, P2-7) or no price at all. A rupiah figure
      // there is the domestic price list on the international address.
      if (lang === 'en' && /product:price:currency" content="IDR"|"priceCurrency":"IDR"/.test(html)) {
        problems.push(`${route} [en]: carries a rupiah price, which on the English page is the wrong price`);
      }
    }
  }

  // Neither shop may describe itself far more thinly than the other.
  //
  // The Indonesian page used to lead with the note list while the English one led with the story, so the
  // MAIN shop's search result was "HUG N°1 — Metallic, milky, musky" — three words, in English — against
  // a full sentence on the smaller shop. Nothing was broken, nothing was missing, and no check could see
  // it: both descriptions existed and both were in a language.
  //
  // Held as a ratio rather than a source field, because the failure is the IMBALANCE and it can arrive
  // from either side. Measured across all 18 products after the fix: the tightest pair is 0.95. The
  // floor is 0.6, which no honest pair comes near and which the old note-list snippet (0.21) fails.
  //
  // ONE PERFUME OUT OF BALANCE IS CONTENT, NOT A BROKEN BUILD (30 Nov 2026). The snippets are written from
  // what Dekito types in Studio, so this check reads his data — and on 29 Nov a new perfume with no
  // description yet, a three-word note line in one shop and the full note list in the other, failed it. Every
  // deploy after that failed too, silently: the site stayed on its old version and nothing told him why. A
  // code regression moves the whole catalogue at once (the old note-list snippet failed all 18); a gap in
  // one product's copy moves one. So: a few are named in the log for him to fill in, and only a catalogue-wide
  // imbalance stops the build.
  const lopsided = [];
  let comparedSnippets = 0;
  for (const route of routes) {
    if (!route.startsWith('/catalog/')) continue;
    const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
    const describe = (html) => (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
    const id = describe(read(path.join(distRoot, route.slice(1), 'index.html')));
    const en = describe(read(path.join(enRoot, route.slice(1), 'index.html')));
    if (!id || !en) continue;
    comparedSnippets += 1;
    const ratio = Math.min(id.length, en.length) / Math.max(id.length, en.length);
    if (ratio < 0.6) {
      lopsided.push(
        `${route}: one shop's search snippet is ${Math.round(ratio * 100)}% the length of the other's `
        + `(id ${id.length}, en ${en.length}) — one of them is describing the perfume and the other is `
        + 'listing notes',
      );
    }
  }
  if (lopsided.length > snippetImbalanceLimit(comparedSnippets)) problems.push(...lopsided);
  else if (lopsided.length) {
    console.warn(`[i18n] ${lopsided.length} perfume(s) described unevenly between the shops — content to fill in Studio, not a build failure:\n  ${lopsided.join('\n  ')}`);
  }

  // And nothing in the English shop that the build did not mean to put there — a leftover from a route
  // that was renamed keeps answering 200 with stale copy long after its Indonesian twin has moved.
  for (const route of written) {
    // /en/ is the English home under its shortest address; its Indonesian twin is the bare domain, whose
    // file is the shell (dist/index.html) rather than a route of its own.
    if (route === '/') continue;
    if (!routes.includes(route)) problems.push(`${EN_PREFIX}${route}: an English page with no Indonesian twin`);
  }

  // And every rewrite that names a file must name one that exists. Measured on production: Vercel does
  // NOT 404 a rewrite whose destination is missing, it falls through to the catch-all — which is exactly
  // why this is worth checking. /materials had been rewritten to /materials/index.html for months after
  // that page stopped being prerendered, and nothing showed it: the URL still answered 200, just with
  // the generic shell instead of the page the config promised. A rewrite that quietly does nothing is
  // config nobody can reason about.
  const vercelPath = path.join(webRoot, 'vercel.json');
  if (fs.existsSync(vercelPath)) {
    const { rewrites = [] } = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
    for (const { source, destination } of rewrites) {
      if (!destination?.endsWith('/index.html') || destination === '/index.html') continue;
      // A destination with a parameter (/en/articles/:slug -> /articles/:slug/index.html) names a file per
      // value; one that was not prerendered falls through to the shell, as measured above.
      if (destination.includes(':')) continue;
      if (!fs.existsSync(path.join(distRoot, destination.slice(1)))) {
        problems.push(`vercel.json rewrites ${source} to ${destination}, which the build does not produce`);
      }
    }
  }

  // And the sitemap may not point at a page it does not also list: an alternate naming a URL that is in
  // no <loc> is a claim about a page Google was never told exists.
  const sitemapPath = path.join(distRoot, 'sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    const xml = fs.readFileSync(sitemapPath, 'utf8');
    const locs = new Set((xml.match(/<loc>([^<]+)<\/loc>/g) || []).map((t) => t.slice(5, -6)));
    for (const href of new Set((xml.match(/<xhtml:link[^>]*href="([^"]+)"/g) || []).map((t) => t.match(/href="([^"]+)"/)[1]))) {
      if (!locs.has(href)) problems.push(`sitemap: ${href} is named as an alternate but is not listed as a URL`);
    }
  }

  if (problems.length) {
    console.error(`[i18n] ${problems.length} problem(s) between the two shops:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`[i18n] ${routes.length} page(s) exist in both shops, each naming itself and its twin.`);
};

// A chunk small enough to be a rounding error still costs a whole request, and the phone pays for it in
// latency rather than bytes.
//
// Rollup splits a module shared by two lazy routes into its own chunk however small it is, and the
// phone's first screen was pulling EIGHT of them — MobileLoadingSkeleton 214 B, MobileEmptyState 361 B,
// badge 818 B and five more, 7 kB between them — in a second wave that only began once the route chunk
// had parsed. Nothing looked wrong: every file was correct, cached well, and served 200.
//
// Counted on the OUTPUT, not read off the config, so it cannot be satisfied by a setting that has
// stopped working. 80 before, 7 after; the ceiling leaves room without allowing the swarm back.
const assertNoChunkSwarm = () => {
  const assetsDir = path.join(webRoot, 'dist', 'assets');
  if (!fs.existsSync(assetsDir)) return;
  const tiny = fs.readdirSync(assetsDir)
    .filter((file) => file.endsWith('.js'))
    .map((file) => [file, fs.statSync(path.join(assetsDir, file)).size])
    .filter(([, size]) => size < 3000);
  if (tiny.length > 12) {
    console.error(
      `[bundle] ${tiny.length} javascript chunks are under 3 kB. Each one is a round trip a phone waits `
      + 'for, and together they are a rounding error of bytes. Raise experimentalMinChunkSize in '
      + `vite.config.js — and measure the entry graph after, because merging is not free.\n  `
      + tiny.slice(0, 10).map(([file, size]) => `${file} (${size} B)`).join('\n  '),
    );
    process.exit(1);
  }
  console.log(`[bundle] ${tiny.length} chunk(s) under 3 kB — no swarm of round trips on the first screen.`);
};

// Everything the build advertises must be a route the app actually serves. /materials was in the sitemap,
// had a prerendered page with its own title and description, and was listed in llms.txt for AI crawlers —
// while App.jsx had no route for it, so every arrival got the 404 page. The page component exists and is
// finished; it was simply never wired up, and nothing connected the advertising to the routing.
//
// The four static routes are the FLOOR, not the subject. The build advertises far more than them: every
// product page, every journal article, and an English twin of each — 46 URLs in today's sitemap against
// the 4 this check began with. A slug in the sitemap that no route matches is a 404 handed straight to
// Google, which is the very thing /materials was.
const assertAdvertisedRoutesExist = (advertised, what = 'advertised static route') => {
  if (!advertised.length) return;
  const app = fs.readFileSync(path.join(webRoot, 'src', 'App.jsx'), 'utf8');
  // The catch-all is dropped on purpose: it matches every string, so with it in the list a path nobody
  // renders would "match" the 404 route and pass.
  const routed = [...app.matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]).filter((route) => !route.endsWith('*'));
  if (routed.length < 40) {
    console.error(`[routes] only ${routed.length} routes parsed from App.jsx — the parse is broken, not the routing.`);
    process.exit(1);
  }
  // A parameterised route stands for many URLs, and the English shop is the same router under a
  // basename — /en/catalog/hug-n-1 is served by <Route path="/catalog/:slug">, so the prefix comes off
  // before the comparison rather than every twin being counted missing.
  const matchesRoute = (candidate) => {
    const withoutSlash = candidate.length > 1 ? candidate.replace(/\/$/, '') : candidate;
    const bare = withoutSlash === EN_PREFIX
      ? '/'
      : (withoutSlash.startsWith(`${EN_PREFIX}/`) ? withoutSlash.slice(EN_PREFIX.length) : withoutSlash);
    return routed.some((route) => new RegExp(`^${route.replace(/:[^/]+/g, '[^/]+')}$`).test(bare));
  };
  const missing = advertised.filter((route) => !matchesRoute(route));
  if (missing.length) {
    console.error(
      `[routes] the build advertises ${missing.join(', ')} in the sitemap, the prerendered pages and `
      + 'llms.txt, but App.jsx has no matching <Route path>. Visitors from search land on the 404 page. '
      + 'Either add the route or stop advertising the path.',
    );
    process.exit(1);
  }
  console.log(`[routes] ${advertised.length} ${what}(s) exist in App.jsx.`);
};

// What the build ACTUALLY advertised, read back off the file it just wrote rather than from a list that
// has to be kept in step with it by hand.
const sitemapPaths = (distRoot) => {
  const file = path.join(distRoot, 'sitemap.xml');
  if (!fs.existsSync(file)) return [];
  return [...fs.readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => {
      try { return new URL(match[1]).pathname; } catch { return ''; }
    })
    .filter(Boolean);
};

// Chunks listed as deferred in vite.config.js must never be reachable from the entry by a STATIC import.
// They were not, and then Rollup hoisted Vite's preload helper into pdf-export-vendor: because every chunk
// that uses a dynamic import must statically import that helper, the entry chunk gained
// `import { _ } from './pdf-export-vendor.js'` and every visitor to a product page downloaded 520 kB of
// jspdf and html2canvas. Nothing in the bundle output showed it — the chunk was still listed as separate,
// still absent from modulepreload, and still only imported dynamically in the source.
// A build whose output cannot run must not be deployed. See chunkExportsAreDefined.js for the day every
// preview deployment was a dead page while the build exited 0 and the Vercel check went green.
const assertChunksDefineWhatTheyExport = () => {
  const assetsDir = path.join(webRoot, 'dist', 'assets');
  if (!fs.existsSync(assetsDir)) return;
  const chunks = fs.readdirSync(assetsDir).filter((file) => file.endsWith('.js'));
  if (!chunks.length) {
    console.error('[bundle] no chunks emitted — nothing was built, so nothing was checked.');
    process.exit(1);
  }
  for (const file of chunks) {
    const { count, names } = undefinedExportsIn(fs.readFileSync(path.join(assetsDir, file), 'utf8'));
    if (count) {
      console.error(
        `[bundle] ${file} exports ${count} name(s) it never defines (${names.join(', ')}${count > names.length ? ', …' : ''}). `
        + 'The browser would stop on the first one and the app would not boot.\n'
        + '  Measured cause, 2026-10-25: this happens when the client Supabase env is ABSENT. '
        + 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY exist in Vercel for Production only, so every '
        + 'PREVIEW deployment built a hollow bundle and served a dead page while the build exited 0. '
        + 'Set both for Preview too. Removing experimentalMinChunkSize does NOT fix it — that was tested.',
      );
      process.exit(1);
    }
  }
  console.log(`[bundle] ${chunks.length} chunk(s) define every name they export.`);
};

const assertDeferredChunksStayLazy = () => {
  const distRoot = path.join(webRoot, 'dist');
  const indexPath = path.join(distRoot, 'index.html');
  if (!fs.existsSync(indexPath)) return;

  const viteConfig = fs.readFileSync(path.join(webRoot, 'vite.config.js'), 'utf8');
  const deferred = [...(viteConfig.match(/const deferredPreloadChunks = \[([\s\S]*?)\]/)?.[1] || '')
    .matchAll(/'([^']+)'/g)].map((m) => m[1]);
  if (!deferred.length) return;

  const entry = fs.readFileSync(indexPath, 'utf8').match(/<script[^>]+src="\/assets\/([^"]+\.js)"/)?.[1];
  if (!entry) return;

  // Walk only STATIC imports. `import("./x.js")` has a paren before the quote and never matches.
  const staticImports = (file) => {
    const full = path.join(distRoot, 'assets', file);
    if (!fs.existsSync(full)) return [];
    const code = fs.readFileSync(full, 'utf8');
    return [...code.matchAll(/(?:\bimport|\bfrom)\s*["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]);
  };

  const seen = new Set();
  const queue = [entry];
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const offender = deferred.find((name) => file.startsWith(name));
    if (offender) {
      console.error(
        `[bundle] "${offender}" is reachable from the entry chunk by a static import, so every visitor `
        + `downloads it. Chain reached ${file}. Check what Rollup hoisted into that chunk — the preload `
        + 'helper is the usual culprit — and pin it in getManualChunk.',
      );
      process.exit(1);
    }
    queue.push(...staticImports(file));
  }
  console.log(`[bundle] ${deferred.length} deferred chunk(s) stay out of the entry graph (${seen.size} chunks walked).`);
};

await assertPairedEnvAgrees();
await assertCanonicalOriginAgrees();
await assertQrisCanBeConfirmed();
await warnIfBespokeDefaultsDrifted();

if (viteResult.status === 0) {
  assertChunksDefineWhatTheyExport();
  assertDeferredChunksStayLazy();
  assertNoChunkSwarm();
  await generateSeoArtifacts();
}

process.exit(viteResult.status ?? 1);
