import { useTranslate } from '@/hooks/useTranslate.js';
import { describeOrderKey, orderProgressStepCount } from '@/utils/trackingLead.js';
import { invitesWhatsApp } from '@/utils/contactPrompt.js';
import AskAtelierButton from '@/components/storefront/AskAtelierButton.jsx';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import { useScrollReveal } from '@/hooks/useScrollReveal.js';
import { buildCourierTrackingSearchUrl, getPublicTrackingOrder } from '@/services/publicTrackingService.js';
import { formatDate } from '@/utils/formatting.js';
import { publicErrorMessage } from '@/utils/publicErrorMessage.js';

// Keys, not sentences. These are module-level constants — evaluated once, before any component exists —
// so they cannot call t(). Holding keys here and translating at render time is what lets the same order
// status read in whichever shop the buyer chose.
const steps = [
  { key: 'pending_payment', labelKey: 'track.stepReceived' },
  { key: 'paid', labelKey: 'track.stepPaid' },
  { key: 'processing', labelKey: 'track.stepPreparing' },
  { key: 'packing', labelKey: 'track.stepPacked' },
  { key: 'shipped', labelKey: 'track.stepShipped' },
  { key: 'delivered', labelKey: 'track.stepDelivered' },
];

// Three separate vocabularies land in this map: the ORDER status, the PAYMENT status and the SHIPMENT
// status, each of them a Studio <select> the owner can set with one click. Anything missing here is
// printed raw — `String(value).replace(/_/g, ' ')` — so the page the parcel's QR code points at answered
// "completed" in English for the normal end state of every fulfilled order, and "expired", "failed",
// "refunded" and "not ready" for the rest. publicTrackingVocabulary.selfcheck.mjs checks this map
// against those three label maps so a status added to any of them cannot slip through again.
const statusKeys = {
  draft: 'track.draft',
  pending: 'track.stepQueued',
  pending_payment: 'track.awaitingPayment',
  paid: 'track.paid',
  processing: 'track.stepPreparing',
  packing: 'track.stepPacked',
  shipped: 'track.stepShipped',
  delivered: 'track.stepDelivered',
  completed: 'track.completed',
  cancelled: 'track.cancelled',
  unpaid: 'track.unpaid',
  failed: 'track.failed',
  expired: 'track.expired',
  refunded: 'track.refunded',
  not_ready: 'track.notReady',
  awaiting_payment: 'track.awaitingPayment',
  confirmed: 'track.confirmed',
};

const formatStatus = (value, t, fallback = '-') => {
  if (!value) return fallback;
  return statusKeys[value] ? t(statusKeys[value]) : String(value).replace(/_/g, ' ');
};

const PublicTrackingPage = () => {
  const { t, isInternational } = useTranslate();
  const revealRef = useScrollReveal();
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [lookup, setLookup] = useState(code);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(Boolean(code));
  // Three states, not two, the same shape PaymentPage uses for orderFound: we have not looked, we
  // looked and there is nothing, or we could not look at all. Without the third, a lookup that FAILED
  // still printed "Order belum ditemukan" — a confident negative about a question that was never asked.
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState('');
  const isCancelled = order?.status === 'cancelled';
  // A cancelled order must not render as a normal in-progress timeline with a "(saat ini)" step.
  // orderProgressStepCount answers 0 for a cancelled order itself — one ladder, read once, rather than
  // this page subtracting a case the shared reading already knows about.
  const completeCount = useMemo(() => orderProgressStepCount(order), [order]);
  const courierUrl = order?.trackingUrl || buildCourierTrackingSearchUrl(order || {});

  // useCallback with [t]: loadOrder writes a translated error message, so it changes when the shop's
  // language does. Left as a plain function it became a missing effect dependency — the same
  // exhaustive-deps warning that hid a dead code path in #159.
  const loadOrder = useCallback(async (value) => {
    const normalized = String(value || '').trim();
    if (!normalized) return;
    setLoading(true);
    setError('');
    setFailed(false);
    setSearched(true);
    try {
      const result = await getPublicTrackingOrder(normalized);
      setOrder(result);
      // No setError here. "We looked and there is no such order" is not a failure — the empty card
      // below already says it, in the right place and in the right words: the eyebrow, the heading
      // "Order belum ditemukan", and the line "Pastikan nomor order atau resi sudah benar." Setting the
      // error on top printed those same two sentences AGAIN in red underneath, so a buyer who mistyped
      // one digit was told twice, and the red made the second telling read like a different, worse
      // problem. setError belongs to the catch below, where something actually broke.
    } catch (err) {
      setOrder(null);
      setFailed(true);
      setError(publicErrorMessage(err, t("track.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // We looked and there is nothing. Not "we could not look".
  const foundNothing = searched && !failed;

  useEffect(() => {
    if (code) {
      setLookup(code);
      loadOrder(code);
    }
  }, [code, loadOrder]);

  const submitLookup = (event) => {
    event.preventDefault();
    const normalized = lookup.trim();
    if (!normalized) return;
    // Stay on whichever tracking route the user is already on instead of always bouncing to /track-order.
    const base = location.pathname.startsWith('/track-order') ? '/track-order' : '/track';
    navigate(`${base}/${encodeURIComponent(normalized)}`);
    if (normalized === code) {
      loadOrder(normalized);
    }
  };

  return (
    <>
      <Helmet>
        <title>{t("track.tab")}</title>
        <meta name="description" content={t("track.meta")} />
        <meta name="robots" content="noindex,follow" />
      </Helmet>

      <div className="solivagant-editorial-home" ref={revealRef}>
        <PublicHeader />
        {/* Only the page content is the main landmark; header and footer sit beside it (fresh buyer audit, 15 Nov 2026). */}
        <main id="main-content">

          <section className="ng-section !border-b-0 !pb-10 !pt-16 md:!pt-24">
            <div className="mx-auto flex max-w-[720px] flex-col gap-5">
            <p className="ng-eyebrow ng-mono m-0">{t("track.eyebrow")}</p>
            <h1 className="ng-display ng-h1">{t("track.title")}</h1>
            <p className="ng-lead">{t(describeOrderKey(order))}</p>
            {/* The button appears because the SENTENCE asked for it, not because of a status picked by
                hand: whichever lead this page opens with, if it says to message us, the way to do it is
                right here rather than in the footer. */}
            {invitesWhatsApp(t(describeOrderKey(order))) ? (
              <AskAtelierButton orderNumber={order?.orderNumber} className="mt-4" />
            ) : null}
            </div>
          </section>

          <section className="tracking-content" data-reveal>
            {/* Search form */}
            <form className="tracking-search" onSubmit={submitLookup}>
              <input
                type="text"
                value={lookup}
                onChange={(event) => setLookup(event.target.value)}
                placeholder={t("track.placeholderLong")}
                aria-label={t("track.placeholderShort")}
                autoCapitalize="characters"
                spellCheck={false}
                autoComplete="off"
              />
              <button type="submit" disabled={loading || !lookup.trim()}>
                <Search className="h-4 w-4" />
                {loading ? t("track.searching") : t('track.submit')}
              </button>
            </form>

            {/* Timeline */}
            <div className="tracking-card">
              {order ? (
                <>
                  <div className="tracking-card__header">
                    <p className="editorial-eyebrow">{t("track.statusEyebrow")}</p>
                    <h2>{order.orderNumber}</h2>
                    <span className="tracking-card__customer">{order.customerName}</span>
                  </div>

                  {isCancelled ? (
                    <div
                      role="status"
                      style={{ margin: '4px 0 16px', padding: '12px 16px', borderRadius: 16, border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: 14, fontWeight: 500 }}
                    >
                      {t('track.cancelledNotice')}
                      {invitesWhatsApp(t('track.cancelledNotice')) ? (
                        <AskAtelierButton orderNumber={order.orderNumber} className="mt-3 w-full border-[#f0a090]/40 bg-transparent text-[#f0a090]" />
                      ) : null}
                    </div>
                  ) : null}

                  <ol className="tracking-timeline" aria-label={t("track.progress")} aria-hidden={isCancelled ? 'true' : undefined}>
                    {steps.map((item, index) => (
                      <li
                        key={item.key}
                        className={`tracking-step${index < completeCount ? ' is-complete' : ''}`}
                        aria-current={index === completeCount - 1 ? 'step' : undefined}
                      >
                        <span className="tracking-step__dot" aria-hidden="true" />
                        <span className="tracking-step__label">{t(item.labelKey)}{index === completeCount - 1 ? t('track.current') : ''}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="tracking-details">
                    <div className="tracking-detail-row">
                      <span>{t("track.statusTitle")}</span><strong>{formatStatus(order.status, t)}</strong>
                    </div>
                    <div className="tracking-detail-row">
                      <span>{t('track.payment')}</span><strong>{formatStatus(order.paymentStatus, t)}</strong>
                    </div>
                    <div className="tracking-detail-row">
                      <span>{t('track.shipment')}</span><strong>{formatStatus(order.shipmentStatus, t, t('track.notShipped'))}</strong>
                    </div>
                    <div className="tracking-detail-row">
                      <span>{t('track.itemCount')}</span><strong>{order.itemCount || '-'}</strong>
                    </div>
                    <div className="tracking-detail-row">
                      <span>{t('track.created')}</span><strong>{order.createdAt ? formatDate(order.createdAt, t('fmt.dateLocale')) : '-'}</strong>
                    </div>
                    <div className="tracking-detail-row">
                      <span>{t("track.lastUpdate")}</span><strong>{order.updatedAt ? formatDate(order.updatedAt, t('fmt.dateLocale')) : '-'}</strong>
                    </div>
                    {/* Only when filled: the shop keeps no waybill (Dekito, 10 Oct 2026), so "Nomor resi: Belum
                        tersedia" stood on every order as a promise that never came (29 Dec 2026). */}
                    {order.courierName ? (
                      <div className="tracking-detail-row">
                        <span>{t('track.courier')}</span><strong>{order.courierName}</strong>
                      </div>
                    ) : null}
                    {order.trackingNumber ? (
                      <div className="tracking-detail-row">
                        <span>{t("track.waybill")}</span><strong>{order.trackingNumber}</strong>
                      </div>
                    ) : null}
                  </div>

                  {courierUrl ? (
                    <a href={courierUrl} target="_blank" rel="noreferrer" className="tracking-courier-link">
                      {t('track.openCourier')} <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : null}
                </>
              ) : (
                <div className="tracking-card__empty">
                  {/* foundNothing, not searched: a failed lookup falls back to the neutral prompt and
                      lets the red line below carry what actually happened. */}
                  {/* Before a lookup the lead above already says "enter your order number"; the box said it again
                      under a heading of its own (audit loop, 31 Dec 2026). Only a miss gets a heading. */}
                  {foundNothing ? (
                    <>
                      <p className="editorial-eyebrow">{t("track.notFoundEyebrow")}</p>
                      <h2>{t("track.notFoundTitle")}</h2>
                    </>
                  ) : null}
                  <p>{foundNothing ? t("track.checkNumber") : t("track.whereNumber")}</p>
                  {/* A number that finds nothing is often a typo or a lost payment page: a person can look it up
                      (visitor audit, 13 Nov 2026 — the page offered no way to ask). */}
                  {/* The English shop orders on WhatsApp (since #663), so most of its buyers have no number to type:
                      the way to ask is right here, not only after a failed lookup (twelfth visitor audit). */}
                  {foundNothing || isInternational ? <AskAtelierButton orderNumber={lookup.trim()} className="mt-4" /> : null}
                </div>
              )}
              {error ? <p className="ng-notice ng-notice--error mt-4" role="alert">{error}</p> : null}
            </div>
          </section>

        </main>
        <StorefrontFooter />
      </div>
    </>
  );
};

export default PublicTrackingPage;
