import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ReviewItem } from '@/components/storefront/ProductReviews.jsx';
import { usePublicReviews } from '@/hooks/useReviews.js';
import { useTranslate } from '@/hooks/useTranslate.js';

// The newest three published buyer reviews on the home page (Dekito, 29 Dec 2026). Only real reviews he
// published in Studio → Ulasan, and nothing at all until there is one: an empty "reviews" block reads as
// "nobody bought". The words are the reviews page's own.
const HOME_REVIEW_LIMIT = 3;

const HomeReviews = () => {
  const { t, isInternational } = useTranslate();
  const reviews = usePublicReviews('', { all: true });
  if (!reviews?.length) return null;

  return (
    <section className="ng-section" aria-labelledby="home-reviews-title" data-reveal>
      <div className="ng-container flex flex-col gap-8 md:gap-12">
        <div className="flex flex-col gap-3.5">
          <p className="ng-mono m-0 text-ng-ash">{t('review.page.title')}</p>
          <h2 id="home-reviews-title" className="ng-display ng-h2">{t('review.page.heading')}</h2>
          {isInternational ? <p className="m-0 text-sm text-ng-ash">{t('review.inIndonesian')}</p> : null}
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-3">
          {reviews.slice(0, HOME_REVIEW_LIMIT).map((review) => <ReviewItem key={review.id} review={review} showProduct />)}
        </ul>
        <Link to="/reviews" className="ng-link ng-mono inline-flex min-h-[44px] items-center gap-3 self-start">
          {t('review.pdp.seeAll')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};

export default HomeReviews;
