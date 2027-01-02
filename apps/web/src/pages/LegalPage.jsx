import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import AskAtelierButton from '@/components/storefront/AskAtelierButton.jsx';
import { useTranslate } from '@/hooks/useTranslate.js';
import { useSiteFacts } from '@/hooks/useSiteFacts.js';
import { checkoutCourierOptions } from '@/hooks/useCheckoutFlow.js';
import { checkoutPaymentMethods } from '@/services/cartService.js';
import { PAYMENT_RESERVATION_TTL_HOURS } from '@/services/orderService.js';
import { shopCanonicalUrl } from '@/utils/seo.js';
import { LEGAL_COPY, LEGAL_ROUTES, legalSections } from '@/data/legalPages.js';
import { useExportShippingPolicy } from '@/hooks/useInternationalQuote.js';
import { shippingRangeUsd } from '@/utils/internationalShippingPrice.js';

// /terms and /privacy, in both shops (Dekito, 26 Dec 2026: a friend abroad warned that small shops without
// them get chased). One component, two documents; what each says is listed in data/legalPages.js.
const LegalPage = ({ doc }) => {
  const { t, region, isInternational } = useTranslate();
  const facts = useSiteFacts();
  const { fromUsd, toUsd } = shippingRangeUsd(useExportShippingPolicy());
  const sections = legalSections(doc, {
    isInternational,
    // DOKU is the Indonesian till; the English shop never pays through it.
    hasDoku: !isInternational && checkoutPaymentMethods.some((method) => method.provider === 'doku'),
    hasProblemWindow: facts.problemReportDays > 0,
  });
  const values = {
    hours: PAYMENT_RESERVATION_TTL_HOURS,
    couriers: checkoutCourierOptions.map((courier) => courier.label).join(', '),
    city: facts.brandCity,
    days: facts.problemReportDays,
    from: fromUsd,
    to: toUsd,
  };
  const copy = LEGAL_COPY[doc];
  const other = doc === 'terms' ? 'privacy' : 'terms';

  return (
    <>
      <Helmet>
        <title>{t(copy.tab)}</title>
        <meta name="description" content={t(copy.meta)} />
        <link rel="canonical" href={shopCanonicalUrl(LEGAL_ROUTES[doc], region)} />
      </Helmet>
      <div className="solivagant-editorial-home">
        <PublicHeader />
        <main id="main-content">
          <section className="tracking-content !pt-16">
            <div className="tracking-card">
              <p className="ng-eyebrow ng-mono m-0">{t('legal.updated')}</p>
              <h1 className="ng-display mt-5 text-4xl text-ng-bone sm:text-6xl">{t(copy.title)}</h1>
              <p className="mt-5 text-base leading-7 text-ng-dust sm:text-lg">{t(copy.lead)}</p>
              <div className="mt-8 grid gap-8">
                {sections.map(({ id, title, lines }) => (
                  <section key={id} aria-labelledby={`legal-${id}`} className="border-t border-ng-bone/12 pt-6">
                    <h2 id={`legal-${id}`} className="ng-display m-0 text-2xl text-ng-bone sm:text-3xl">{t(title)}</h2>
                    <div className="mt-3 grid gap-3 text-base leading-7 text-ng-dust">
                      {lines.map((line) => <p key={line} className="m-0">{t(line, values)}</p>)}
                    </div>
                  </section>
                ))}
                <section aria-labelledby="legal-contact" className="border-t border-ng-bone/12 pt-6">
                  <h2 id="legal-contact" className="ng-display m-0 text-2xl text-ng-bone sm:text-3xl">{t('help.contactTitle')}</h2>
                  <div className="mt-3 grid gap-3 text-base leading-7 text-ng-dust">
                    <p className="m-0">{t(copy.contact)}</p>
                    <AskAtelierButton className="justify-self-start" labelKey="help.contactCta" />
                    {facts.contactEmail ? (
                      <p className="m-0">
                        {t('help.email')}{' '}
                        <a href={`mailto:${facts.contactEmail}`} className="underline underline-offset-4">{facts.contactEmail}</a>
                      </p>
                    ) : null}
                    <p className="m-0">
                      <Link to={LEGAL_ROUTES[other]} className="inline-flex min-h-11 items-center underline underline-offset-4">{t(LEGAL_COPY[other].nav)} →</Link>
                    </p>
                  </div>
                </section>
              </div>
            </div>
          </section>
        </main>
        <StorefrontFooter />
      </div>
    </>
  );
};

export default LegalPage;
