import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslate } from '@/hooks/useTranslate.js';
import { productCopyFor } from '@/utils/productCopy.js';
import { sceneLinesFor } from '@/scenes/sceneLines.js';
import { splitScriptName } from '@/utils/scriptName.js';

// "Masuk ke dunianya" (Dekito, 29 Dec 2026): a door from the home page into each perfume that has a page
// of its own design. One still from that page's own rendered film, chosen by eye, at the size the film
// already ships (540 px wide portrait webp, loaded lazily) — nothing new to download until it scrolls in.
// A perfume is listed only when its page really opens with the designed scene in this shop's language,
// the same test the product page uses, so a door never leads to the ordinary page.
export const WORLD_FRAMES = {
  maskumambang: 100,
  'ayang-ayang': 60,
  'lintang-asmoro': 60,
  sudra: 180,
  'jata-bhumi': 20,
  pantura: 100,
  wongka: 60,
  'chypre-oud': 100,
  'la-rose': 60,
  'patchouli-so-sexy': 60,
  'j-adore-la-vetiver': 20,
  'j-adore-la-vanille': 60,
  'vanille-planifolia': 20,
  'ambar-segara': 140,
  'aquilaria-tuberosa': 140,
  'la-tulipe': 140,
  'l-iris': 120,
  'animal-farm': 150,
  'jason-voorhees': 150,
  'bloody-luwak': 150,
  'everyone-like-dark-fragrance': 40,
  'samhain': 40,
  'wayback': 116,
  'hug-n-1': 100,
};

// True when this perfume's page opens with its designed scene in this shop's language — the product page's
// own test. The home doors and the catalogue mark both ask it, so neither points at an ordinary page.
export const hasWorld = (product, region) => (
  WORLD_FRAMES[product?.slug] !== undefined && Boolean(sceneLinesFor(product.slug, productCopyFor(product, region).description))
);

export const worldFrameSrc = (slug) => `/brand/scenes/${slug}/j/${String(WORLD_FRAMES[slug]).padStart(3, '0')}.webp`;

const PerfumeWorlds = ({ products = [] }) => {
  const { t, region } = useTranslate();
  const worlds = products.filter((product) => hasWorld(product, region));
  if (!worlds.length) return null;

  return (
    <section className="ng-section" aria-labelledby="home-worlds-title" data-reveal>
      <div className="ng-container flex flex-col gap-8 md:gap-12">
        <div className="flex flex-col gap-3.5">
          <p className="ng-mono m-0 text-ng-ash">{t('home.worldsEyebrow')}</p>
          <h2 id="home-worlds-title" className="ng-display ng-h2">{t('home.worldsTitle')}</h2>
          <p className="ng-lead m-0 max-w-[620px]">{t('home.worldsLead')}</p>
        </div>
        <ul className="ng-worlds" aria-label={t('home.worldsTitle')}>
          {worlds.map((product) => (
            <li key={product.slug}>
              <Link to={`/catalog/${product.slug}`} className="ng-world">
                <img src={worldFrameSrc(product.slug)} alt="" width="540" height="1172" loading="lazy" decoding="async" className="ng-world__image" />
                {/* The Latin name only: Ayang-ayang's Javanese script line belongs to its own page. */}
                <span className="ng-world__name font-ng-display">{splitScriptName(product.name).name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default PerfumeWorlds;
