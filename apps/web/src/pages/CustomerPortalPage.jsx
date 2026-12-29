import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ClipboardPaste, CreditCard, ExternalLink, FileCheck2, FileText, History, KeyRound, Loader2, PackageCheck, RefreshCw, Search, ShieldCheck, ShoppingBag, Sparkles, Truck, Upload, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSignOut } from '@/hooks/useSignOut.js';
import { useTierPrices } from '@/hooks/useStorefrontProducts.js';
import StateBlock from '@/components/ui/state-block.jsx';
import { paymentStatusLabels } from '@/utils/orderWorkflow.js';
import { PORTAL_STEP_KEYS, orderHasShipped, portalActiveStepIndex } from '@/utils/trackingLead.js';
import StatusChip, { getOrderStatusTone, getPaymentStatusTone, getShipmentStatusTone } from '@/components/ui/status-chip.jsx';
import PublicHeader from '@/components/storefront/PublicHeader.jsx';
import StorefrontFooter from '@/components/storefront/StorefrontFooter.jsx';
import {
  claimCustomerCode,
  getCustomerAccount,
  getCustomerPortalByCode,
  saveCustomerAccount,
  setCustomerPortalSecurity,
  verifyCustomerPortalSecurity,
} from '@/services/customerService.js';
import {
  getBespokeItem,
  BESPOKE_PRODUCTION_STEPS,
  getBespokeProductionStatusLabels,
  getOrderStatusLabels,
  getShipmentStatusLabels,
  isBespokeOrder,
  isOrderClosedForPayment,
} from '@/services/orderService.js';
import { buildCourierTrackingSearchUrl, buildPublicTrackingUrl } from '@/services/publicTrackingService.js';
import { createDokuCheckout, refreshDokuPaymentStatus } from '@/services/dokuCheckoutService.js';
import { addCartItem, isManualTransferPayment, MANUAL_TRANSFER_PAYMENT } from '@/services/cartService.js';
import { FREE_VIAL_PRICE_LABEL, isFreeVialLine, splitFreeVialLines } from '@/utils/freeVial.js';
import { setAppliedVoucherCode } from '@/services/voucherService.js';
import { seedCheckoutDraft } from '@/hooks/useCheckoutFlow.js';
import {
  getOrderProductItems,
  getReorderableItems,
  getOrderProductsSubtotal,
  getOrderShippingFee,
  getOrderSubtotalAfterVoucher,
  getOrderVoucherSnapshot,
} from '@/utils/orderTotals.js';
import { getDiscountedVoucherCartLines } from '@/utils/cartVoucherPricing.js';
import { copyTextToClipboard } from '@/utils/clipboard.js';
import { publicErrorMessage } from '@/utils/publicErrorMessage.js';
import { shopPrefixForRegion } from '@/utils/storefrontRegion.js';
import MemberCodePanel from '@/components/storefront/MemberCodePanel.jsx';
import MyReviewsPanel from '@/components/storefront/MyReviewsPanel.jsx';
import useTranslate from '@/hooks/useTranslate.js';
import { asCustomerCode } from '@/utils/customerCode.js';

const formatTotal = (value) => `Rp ${new Intl.NumberFormat('id-ID').format(Number(value || 0))}`;
const formatDate = (value, t) => (value
  ? new Intl.DateTimeFormat(t('fmt.dateLocale'), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '-');

// The service label maps are shared with Studio, which stays Indonesian. The storefront reads its own
// key maps instead, and falls back to the service label for a status nobody has translated yet.
const statusLabels = getOrderStatusLabels();
const shipmentStatusLabels = getShipmentStatusLabels();
const bespokeProductionStatusLabels = getBespokeProductionStatusLabels();
const orderStatusKeys = {
  draft: 'cust.st.draft',
  pending_payment: 'cust.st.pending_payment',
  paid: 'cust.st.paid',
  processing: 'cust.st.processing',
  shipped: 'cust.st.shipped',
  completed: 'cust.st.completed',
  cancelled: 'cust.st.cancelled',
};
const shipmentStatusKeys = {
  not_ready: 'cust.sh.not_ready',
  packing: 'cust.sh.packing',
  shipped: 'cust.sh.shipped',
  delivered: 'cust.sh.delivered',
};
const bespokeProductionKeys = {
  review_brief: 'cust.bp.review_brief',
  formula: 'cust.bp.formula',
  sample: 'cust.bp.sample',
  approval: 'cust.bp.approval',
  production: 'cust.bp.production',
  ready: 'cust.bp.ready',
};
const paymentStatusKeys = {
  unpaid: 'cust.ps.unpaid',
  pending: 'cust.ps.pending',
  paid: 'cust.ps.paid',
  failed: 'cust.ps.failed',
  expired: 'cust.ps.expired',
  refunded: 'cust.ps.refunded',
};
const paymentProofStatusKeys = {
  missing: 'cust.proofNotUploaded',
  submitted: 'cust.proofSent',
  approved: 'cust.proofApproved',
  rejected: 'cust.proofRejected',
};
const stepGridColumns = { 4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6', 7: 'grid-cols-7' };
const bespokeStepColumns = stepGridColumns[BESPOKE_PRODUCTION_STEPS.length] || 'grid-cols-6';

const labelFrom = (keys, fallbacks, status, t) => (
  keys[status] ? t(keys[status]) : (fallbacks[status] || status || '')
);
const paymentProofToneByStatus = {
  missing: 'warning',
  submitted: 'info',
  approved: 'success',
  rejected: 'danger',
};

// The ORDER and the COUNT come from PORTAL_STEP_KEYS, the list portalActiveStepIndex is bounded by; only
// the wording is this screen's. Both Studio order screens already read the shared list directly
// (`const statusSteps = STUDIO_STEP_KEYS`); this one held a second copy that agreed with it only because
// a guard parsed this file's source and compared the two key by key. That rule worked, and it was the
// fragile kind -- a regex over `const progressSteps = [` that any reformat would have broken. Derived
// here instead, the two cannot differ, and what the guard now checks is the part that can still go
// wrong: every key having a caption, in both shops.
const progressStepLabelKeys = {
  created: 'cust.orderCreated',
  pending_payment: 'cust.awaitingPayment',
  paid: 'cust.paid',
  processing: 'cust.processing',
  shipped: 'cust.shipped',
  completed: 'cust.done',
};
const progressSteps = PORTAL_STEP_KEYS.map((key) => ({ key, labelKey: progressStepLabelKeys[key] }));

const buildPaymentPath = ({ order }) => `/payment?order=${encodeURIComponent(order.orderNumber)}&payment=${isManualTransferPayment(order.paymentProvider) ? 'manual' : 'doku'}`;
const CUSTOMER_CODE_LAST_STORAGE_KEY = 'dekito.storefront.customerCode.last.v1';
const DOKU_PAYMENT_TTL_MINUTES = 60;
const isDokuPayment = (order) => order?.paymentProvider === 'doku';
// A closed order is not payable however alive its payment_status still reads. The reservation sweep
// pairs status:'cancelled' with payment_status:'expired' and Studio's cancel does the same, so the
// status alone would usually be enough — but "usually" is what left this screen contradicting the
// payment page. isOrderClosedForPayment is the one the payment page and the admin proof review already
// ask; the portal asks it too now.
const isPayableOrder = (order) => (
  ['unpaid', 'pending'].includes(order?.paymentStatus) && !isOrderClosedForPayment(order)
);
const getDokuExpiryDate = (order) => {
  const explicitExpiry = order?.paymentExpiresAt ? new Date(order.paymentExpiresAt) : null;
  if (explicitExpiry && Number.isFinite(explicitExpiry.getTime())) return explicitExpiry;

  const createdAt = order?.createdAt ? new Date(order.createdAt) : null;
  if (createdAt && Number.isFinite(createdAt.getTime())) {
    return new Date(createdAt.getTime() + (DOKU_PAYMENT_TTL_MINUTES * 60 * 1000));
  }

  return null;
};
const isDokuPaymentExpired = (order, now = new Date()) => {
  if (!isDokuPayment(order) || !isPayableOrder(order)) return false;
  const expiresAt = getDokuExpiryDate(order);
  return Boolean(expiresAt && expiresAt.getTime() <= now.getTime());
};
const canOpenPayment = (order) => Boolean(
  isPayableOrder(order)
  && (order?.paymentUrl || isManualTransferPayment(order?.paymentProvider))
  && !isDokuPaymentExpired(order)
);
// This read `paymentStatus !== 'paid'`, which is true of an expired one — so an order the nightly sweep
// had already cancelled kept offering "Upload bukti transfer" as the portal's primary black button. The
// payment page it links to refuses the same order outright. One of the two screens had to be wrong.
const canUploadPaymentProof = (order) => Boolean(
  isManualTransferPayment(order?.paymentProvider)
  && !isOrderClosedForPayment(order)
  && order?.paymentStatus !== 'paid'
  && !['submitted', 'approved'].includes(order?.paymentProofStatus || 'missing')
);
const canTrackShipment = (order) => Boolean(order?.trackingUrl && order?.trackingNumber);
const readLastCustomerCode = () => {
  if (typeof window === 'undefined') return '';

  try {
    return String(window.localStorage.getItem(CUSTOMER_CODE_LAST_STORAGE_KEY) || '').toUpperCase();
  } catch {
    return '';
  }
};
const writeLastCustomerCode = (code) => {
  if (typeof window === 'undefined' || !code) return;

  try {
    window.localStorage.setItem(CUSTOMER_CODE_LAST_STORAGE_KEY, String(code).toUpperCase());
  } catch {
    // Storage can be blocked in private browsing; the portal still works normally.
  }
};

const getBespokeProductionStep = (status) => {
  const index = BESPOKE_PRODUCTION_STEPS.indexOf(status || 'review_brief');
  return index >= 0 ? index : 0;
};

const bespokeDetailRows = (item, t) => [
  [t('cust.scent'), item?.preferredNotes || item?.notes],
  [t('cust.occasion'), item?.occasion],
  [t('cust.size'), item?.size],
  [t('cust.bottle'), item?.bottleType],
  [t('cust.cap'), item?.capDesign],
  [t('cust.label'), item?.labelDesign],
  [t('cust.material'), item?.exoticMaterial],
].filter(([, value]) => value);

const StatusBadge = ({ status }) => {
  const { t } = useTranslate();
  return (
    <StatusChip tone={getOrderStatusTone(status)}>
      {labelFrom(orderStatusKeys, statusLabels, status, t)}
    </StatusChip>
  );
};

const PaymentBadge = ({ status }) => {
  const { t } = useTranslate();
  return (
    <StatusChip icon={CreditCard} tone={getPaymentStatusTone(status)}>
      {labelFrom(paymentStatusKeys, paymentStatusLabels, status, t)}
    </StatusChip>
  );
};

const ShipmentBadge = ({ status }) => {
  const { t } = useTranslate();
  return (
    <StatusChip icon={Truck} tone={getShipmentStatusTone(status)}>
      {labelFrom(shipmentStatusKeys, shipmentStatusLabels, status, t) || t('cust.notShipped')}
    </StatusChip>
  );
};

const PaymentProofBadge = ({ status }) => {
  const { t } = useTranslate();
  return (
    <StatusChip icon={status === 'missing' ? Upload : FileCheck2} tone={paymentProofToneByStatus[status] || 'warning'}>
      {t(paymentProofStatusKeys[status] || paymentProofStatusKeys.missing)}
    </StatusChip>
  );
};

const getPaymentExperienceState = (order, t) => {
  if (!order) return null;
  if (order.status === 'cancelled') {
    return {
      label: t('cust.autoCancelled'),
      title: t('cust.orderCancelled'),
      description: t('cust.cancelledBody'),
      className: 'border-ng-bone/20 bg-ng-deep text-ng-dust',
      iconClassName: 'bg-transparent text-ng-dust',
      action: t('cust.orderAgain'),
    };
  }
  if (order.paymentStatus === 'paid') {
    return {
      label: t('cust.paid'),
      title: t('cust.paymentReceived'),
      description: t('cust.paymentReceivedBody'),
      className: 'border-[#8fd0a4]/40 bg-[#14231a] text-[#9fdcb2]',
      iconClassName: 'bg-transparent text-[#9fdcb2]',
      action: '',
    };
  }
  if (isManualTransferPayment(order.paymentProvider)) {
    const proofStatus = order.paymentProofStatus || 'missing';
    if (['submitted', 'approved'].includes(proofStatus)) {
      return {
        label: t('cust.awaitingCheck'),
        title: t('cust.proofSentTitle'),
        description: t('cust.proofSentBody'),
        className: 'border-ng-bone/20 bg-ng-card text-ng-sand',
        iconClassName: 'bg-transparent text-ng-bone',
        action: t('cust.viewProof'),
      };
    }
    return {
      label: t('cust.manualUnpaid'),
      title: t('cust.uploadProof'),
      description: t('cust.manualUnpaidBody'),
      className: 'border-ng-ember/40 bg-transparent text-ng-sand',
      iconClassName: 'bg-transparent text-ng-ember',
      action: t('cust.uploadProofShort'),
    };
  }
  if (isDokuPaymentExpired(order) || order.paymentStatus === 'expired') {
    return {
      label: t('cust.dokuExpired'),
      title: t('cust.linkExpired'),
      description: t('cust.dokuHour'),
      className: 'border-[#f0a090]/40 bg-[#3a1814] text-[#f0a090]',
      iconClassName: 'bg-transparent text-[#f0a090]',
      action: t('cust.newDokuLink'),
    };
  }
  return {
    label: t('cust.unpaid'),
    title: t('cust.awaitingPaymentTitle'),
    description: t('cust.awaitingPaymentBody'),
    className: 'border-ng-ember/40 bg-transparent text-ng-sand',
    iconClassName: 'bg-transparent text-ng-ember',
    action: t('cust.payNow'),
  };
};

const PaymentExperiencePanel = ({ order }) => {
  const { t } = useTranslate();
  const state = getPaymentExperienceState(order, t);
  if (!state) return null;

  return (
    <div className={`mt-4 p-4 rounded-none border ${state.className}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-none ${state.iconClassName}`}>
          <CreditCard className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-none border border-ng-bone/15 bg-transparent px-2.5 py-1 ng-mono">{state.label}</span>
            {state.action ? <span className="ng-mono opacity-75">{state.action}</span> : null}
          </div>
          <h4 className={`text-base mt-2 font-bold text-ng-bone`}>{state.title}</h4>
          <p className="mt-1 text-xs font-semibold leading-relaxed opacity-85">{state.description}</p>
        </div>
      </div>
    </div>
  );
};

const PaymentProofPanel = ({ order }) => {
  const { t } = useTranslate();
  if (!isManualTransferPayment(order.paymentProvider)) return null;

  const status = order.paymentProofStatus || 'missing';
  const submitted = Boolean(order.paymentProofUrl) && ['submitted', 'approved'].includes(status);
  const rejected = status === 'rejected';
  const message = rejected
    ? t('cust.proofRejectedBody')
    : submitted
      ? t('cust.proofUnderReview')
      : t('cust.proofMissing');

  return (
    <div className={`mt-3 rounded-none border ${rejected || !submitted ? 'border-ng-ember/40 bg-transparent text-ng-ember' : 'border-[#8fd0a4]/40 bg-[#14231a] text-[#9fdcb2]'} p-4`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-none ${submitted ? 'bg-[#14231a] text-[#9fdcb2]' : 'bg-transparent text-ng-ember'}`}>
          {submitted ? <FileCheck2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="ng-mono">{t('cust.proof')}</div>
            <PaymentProofBadge status={status} />
          </div>
          <p className="mt-1 text-xs font-semibold leading-relaxed">{message}</p>
          {order.paymentProofFileName ? (
            <div className="mt-2 truncate rounded-none bg-transparent px-3 py-2 text-xs font-bold">
              {order.paymentProofFileName}
            </div>
          ) : null}
          {order.paymentProofUploadedAt ? (
            <div className="mt-1 text-[11px] font-semibold opacity-80">
              {t('cust.sentOn', { date: formatDate(order.paymentProofUploadedAt, t) })}
            </div>
          ) : null}
          {order.paymentProofNotes ? (
            <div className="mt-2 rounded-none bg-transparent px-3 py-2 text-xs font-semibold">
              {t('cust.adminNote', { note: order.paymentProofNotes })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

const PaymentTaskPanel = ({
  onRenewDokuPayment,
  order,
  renewing = false,
}) => {
  const { t } = useTranslate();
  if (!order || !isPayableOrder(order)) return null;

  const paymentPath = buildPaymentPath({ order });
  const manualPayment = isManualTransferPayment(order.paymentProvider);
  const dokuPayment = isDokuPayment(order);
  const dokuExpired = isDokuPaymentExpired(order);
  const expiresAt = getDokuExpiryDate(order);
  const transfer = {
    // No paymentResponse on a portal order: storefront_customer_portal selects a narrowed column list and
    // has never sent doku_response/payment_response, so these three always came from the constant below.
    bankName: MANUAL_TRANSFER_PAYMENT.bankName,
    accountNumber: MANUAL_TRANSFER_PAYMENT.accountNumber,
    accountName: MANUAL_TRANSFER_PAYMENT.accountName,
  };

  const title = manualPayment
    ? t('cust.manualIncomplete')
    : dokuExpired
      ? t('cust.dokuPastHour')
      : t('cust.dokuWaiting');
  const description = manualPayment
    ? t('cust.transferThenUpload')
    : dokuExpired
      ? t('cust.makeNewDoku')
      : t('cust.openPayLink');

  return (
    <div className={`mt-4 p-4 rounded-none border border-ng-ember/40 bg-transparent text-ng-sand`}>
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-none bg-transparent text-ng-ember">
          <CreditCard className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="ng-mono text-ng-ember">{t('cust.payActions')}</div>
          <h4 className={`text-base mt-1 font-bold text-ng-bone`}>{title}</h4>
          <p className="mt-1 text-xs font-semibold leading-relaxed text-ng-ember">{description}</p>

          <div className={`grid gap-3 sm:grid-cols-3 mt-3`}>
            <div className="rounded-none bg-transparent px-3 py-2">
              <div className="ng-mono text-ng-ember">{t('cust.order')}</div>
              <div className="mt-1 truncate text-xs font-bold text-ng-bone">{order.orderNumber}</div>
            </div>
            <div className="rounded-none bg-transparent px-3 py-2">
              <div className="ng-mono text-ng-ember">{t('cust.totalDue')}</div>
              <div className="mt-1 text-sm font-bold text-ng-bone">{formatTotal(order.subtotal)}</div>
            </div>
            {dokuPayment ? (
              <div className="rounded-none bg-transparent px-3 py-2">
                <div className="ng-mono text-ng-ember">{t('cust.linkDeadline')}</div>
                <div className="mt-1 truncate text-xs font-bold text-ng-bone">{expiresAt ? formatDate(expiresAt, t) : t('cust.aboutAnHour')}</div>
              </div>
            ) : (
              <div className="rounded-none bg-transparent px-3 py-2">
                <div className="ng-mono text-ng-ember">{t('cust.account')}</div>
                <div className="mt-1 truncate text-xs font-bold text-ng-bone">{transfer.bankName} {transfer.accountNumber}</div>
                <div className="mt-0.5 truncate text-[11px] font-semibold text-ng-dust">{t('cust.accountHolder', { name: transfer.accountName })}</div>
              </div>
            )}
          </div>

          <div className={`flex flex-wrap gap-2 mt-3`}>
            {manualPayment ? (
              <Link to={paymentPath} className="ng-btn">
                <Upload className="h-4 w-4" />
                {t('cust.uploadProof')}
              </Link>
            ) : dokuExpired ? (
              <button type="button" onClick={() => onRenewDokuPayment(order)} disabled={renewing} className="ng-btn">
                {renewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {t('cust.newDokuLink')}
              </button>
            ) : (
              <Link to={paymentPath} className="ng-btn">
                <CreditCard className="h-4 w-4" />
                {t('cust.payNow')}
              </Link>
            )}
            {dokuPayment && order.paymentUrl && !dokuExpired ? (
              <button type="button" onClick={() => onRenewDokuPayment(order)} disabled={renewing} className="ng-btn ng-btn--ghost">
                {renewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {t('cust.renewLink')}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

const OrderTimeline = ({ order }) => {
  const { t } = useTranslate();
  const activeStep = portalActiveStepIndex(order);
  const timeline = progressSteps.map((step, index) => {
    const done = activeStep >= index;
    const current = activeStep === index;
    let detail = done ? t('cust.recorded') : t('cust.waitingPrevious');
    if (step.key === 'created') detail = formatDate(order.createdAt, t);
    if (step.key === 'pending_payment') detail = order.paymentStatus === 'paid' ? t('cust.paymentDone') : t('cust.waitingPayment');
    if (step.key === 'paid') detail = labelFrom(paymentStatusKeys, paymentStatusLabels, order.paymentStatus, t) || '-';
    if (step.key === 'processing') detail = labelFrom(shipmentStatusKeys, shipmentStatusLabels, order.shipmentStatus, t) || labelFrom(orderStatusKeys, statusLabels, order.status, t) || '-';
    // "akan muncul" is a promise about the future. Printed under a step already marked Dikirim it is a
    // sentence about something that has already happened — and that is every shipped order in this shop,
    // because none of them carries a number.
    if (step.key === 'shipped') {
      detail = order.trackingNumber
        ? `${order.courierName || t('cust.courier')} / ${order.trackingNumber}`
        : t(orderHasShipped(order) ? 'cust.waybillMissing' : 'cust.waybillLater');
    }
    // A TICKED final step captioned "menunggu pengiriman" is the same contradiction one line up, in the
    // other direction: Studio can set status 'completed' without ever filling delivered_at, and 3 of the
    // 8 completed orders on production have no date. The caption then argued with the tick above it.
    if (step.key === 'completed') {
      detail = order.deliveredAt
        ? formatDate(order.deliveredAt, t)
        : t(done ? 'cust.recorded' : 'cust.waitingDelivery');
    }

    return { ...step, done, current, detail };
  });

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {timeline.map((step, index) => (
        <div key={step.key} className={`rounded-none border px-3 py-3 ${step.done ? 'border-ng-bone/20 bg-transparent' : 'border-ng-bone/10 bg-transparent'} ${step.current ? 'ring-1 ring-ng-bone/40' : ''}`}>
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-none text-xs font-bold ${step.done ? 'bg-ng-bone text-ng-ink' : 'bg-ng-card text-ng-ash'}`}>
              {index + 1}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-ng-bone">{t(step.labelKey)}</div>
              <p className="mt-1 text-[11px] font-semibold leading-relaxed text-ng-dust">{step.detail}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Named VoucherSummary, gated on `voucherSnapshot`, and returning null without one — while the freight
// line lived inside it. So the only orders whose total could be taken apart were the ones that happened
// to carry a voucher code. Measured with the real helpers on an ordinary order: items Rp 279.000 beside
// a Rp 289.000 total, and the Rp 10.000 between them never named anywhere on the screen.
//
// Studio had the identical bug and it was fixed there (totalIsExplained.selfcheck.mjs). That guard left
// the buyer's screens alone on the reasoning that a buyer sees shipping at checkout and on the invoice —
// true of both, and the portal is neither.
//
// The panel is now named for the question it answers, and it appears whenever there is something to
// explain: a voucher, freight, or both. An order read through a lookup that returns no items has no
// freight to name (getOrderShippingFee refuses to call the whole total freight), so it still shows
// nothing rather than inventing a breakdown.
const OrderTotals = ({ order }) => {
  const { t } = useTranslate();
  const voucherSnapshot = getOrderVoucherSnapshot(order);
  const shippingFee = getOrderShippingFee(order);
  if (!voucherSnapshot && !shippingFee) return null;

  return (
    <div className={`mt-3 rounded-none border border-ng-bone/10 bg-ng-ink p-4 text-sm font-bold text-ng-bone`}>
      <div className="flex justify-between gap-3">
        <span>{t('cust.subtotalProducts')}</span>
        <span>{formatTotal(getOrderProductsSubtotal(order))}</span>
      </div>
      {voucherSnapshot ? (
        <>
          <div className="mt-2 flex justify-between gap-3">
            <span>{t('cust.voucherCode', { code: voucherSnapshot.code })}</span>
            <span>-{formatTotal(voucherSnapshot.discountAmount)}</span>
          </div>
          <div className="mt-2 flex justify-between gap-3 text-ng-dust">
            <span>{t('cust.subtotalAfterVoucher')}</span>
            <span>{formatTotal(getOrderSubtotalAfterVoucher(order))}</span>
          </div>
        </>
      ) : null}
      {shippingFee ? (
        <div className="mt-2 flex justify-between gap-3 text-ng-dust">
          <span>{t('cust.shipping')}</span>
          <span>{formatTotal(shippingFee)}</span>
        </div>
      ) : null}
    </div>
  );
};

const OrderItems = ({ order }) => {
  const { t } = useTranslate();
  const voucherSnapshot = getOrderVoucherSnapshot(order);
  const discountedLines = getDiscountedVoucherCartLines(
    getOrderProductItems(order),
    voucherSnapshot || {}
  );

  return (
    <div className="grid gap-2">
      {discountedLines.map((line) => {
        const item = line.item;
        const hasDiscount = line.discount > 0;

        return (
          <div key={`${order.orderNumber}-${item.slug || item.name}`} className={`rounded-none bg-transparent font-semibold px-3 py-2 text-sm`}>
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 truncate">{item.name} x{item.quantity}</span>
              <span className="shrink-0 text-right text-ng-ember">
                {hasDiscount ? (
                  <>
                    <span className="block text-[11px] text-ng-dust line-through">{formatTotal(line.originalTotal)}</span>
                    <span className="block">{formatTotal(line.discountedTotal)}</span>
                  </>
                ) : isFreeVialLine(item) ? FREE_VIAL_PRICE_LABEL : item.price || formatTotal(line.originalTotal)}
              </span>
            </div>
            {hasDiscount ? (
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-bold text-ng-bone">
                <span>{t('cust.afterVoucherUnit', { price: formatTotal(line.discountedUnitPrice) })}</span>
                <span>-{formatTotal(line.discount)}</span>
              </div>
            ) : null}
          </div>
        );
      })}
      <OrderTotals order={order} />
    </div>
  );
};

const BespokeDetailPanel = ({ item }) => {
  const { t } = useTranslate();
  const rows = bespokeDetailRows(item, t);
  if (!rows.length) return null;

  return (
    <div className={`mt-4 p-4 rounded-none bg-ng-ink`}>
      <div className="flex items-center gap-2 ng-mono text-ng-bone">
        <Sparkles className="h-3.5 w-3.5" />
        {t('cust.bespokeDetail')}
      </div>
      <div className={`mt-3 grid gap-2 sm:grid-cols-2`}>
        {rows.map(([label, value]) => (
          <div key={label} className={`rounded-none bg-transparent px-3 py-2 text-sm font-semibold`}>
            <span className={`block ng-mono text-ng-dust`}>{label}</span>
            <span className={`mt-1 block text-ng-bone`}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const BespokeProductionPanel = ({ order }) => {
  const { t } = useTranslate();
  if (!isBespokeOrder(order)) return null;
  const currentStatus = order.bespokeProductionStatus || 'review_brief';
  const activeStep = getBespokeProductionStep(currentStatus);

  return (
    <div className={`mt-4 p-4 rounded-none border border-ng-bone/10 bg-ng-deep`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 ng-mono text-ng-bone">
          <Sparkles className="h-3.5 w-3.5" />
          {t('cust.bespokeProduction')}
        </div>
        <span className="rounded-none border border-ng-bone/15 bg-ng-ink px-2.5 py-1 ng-mono text-ng-bone">
          {labelFrom(bespokeProductionKeys, bespokeProductionStatusLabels, currentStatus, t)}
        </span>
      </div>
      {/* The column count follows the workflow instead of being typed as a 6. Tailwind cannot take a
          computed class name, so this is the same lookup-with-a-fallback MobileCommerceLayout already uses
          for its bottom nav. */}
      <div className={`mt-3 grid ${bespokeStepColumns} gap-2`}>
        {BESPOKE_PRODUCTION_STEPS.map((step, index) => {
          const done = activeStep >= index;
          return (
            <div key={step} className="min-w-0">
              <div className={`h-2 ${done ? 'bg-ng-bone' : 'bg-ng-bone/15'}`} />
              <div className={`mt-1 truncate ng-mono ${done ? 'text-ng-bone' : 'text-ng-dust'}`}>
                {labelFrom(bespokeProductionKeys, bespokeProductionStatusLabels, step, t)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ShipmentPanel = ({ order }) => {
  const { t, region } = useTranslate();
  if (!order || order.shipmentStatus === 'not_ready') return null;
  const courierSearchUrl = buildCourierTrackingSearchUrl({
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
  });

  return (
    <div className={`mt-4 p-4 rounded-none border border-ng-bone/10 bg-transparent`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 ng-mono text-ng-bone">
          <Truck className="h-3.5 w-3.5" />
          {t('cust.delivery')}
        </div>
        <ShipmentBadge status={order.shipmentStatus} />
      </div>
      <div className={`mt-3 grid gap-2 sm:grid-cols-2`}>
        {order.courierName ? (
          <div className="rounded-none bg-[#f8f7f4] px-3 py-2 text-sm font-semibold">
            <div className="ng-mono text-ng-dust">{t('cust.courier')}</div>
            <div className="mt-1 text-ng-bone">{order.courierName}</div>
          </div>
        ) : null}
        {order.trackingNumber ? (
          <div className="rounded-none bg-[#f8f7f4] px-3 py-2 text-sm font-semibold">
            <div className="ng-mono text-ng-dust">{t('cust.waybill')}</div>
            <div className="mt-1 text-ng-bone">{order.trackingNumber}</div>
          </div>
        ) : null}
        {order.shippedAt ? (
          <div className="rounded-none bg-[#f8f7f4] px-3 py-2 text-sm font-semibold">
            <div className="ng-mono text-ng-dust">{t('cust.shipDate')}</div>
            <div className="mt-1 text-ng-bone">{formatDate(order.shippedAt, t)}</div>
          </div>
        ) : null}
        {order.deliveredAt ? (
          <div className="rounded-none bg-[#f8f7f4] px-3 py-2 text-sm font-semibold">
            <div className="ng-mono text-ng-dust">{t('cust.delivered')}</div>
            <div className="mt-1 text-ng-bone">{formatDate(order.deliveredAt, t)}</div>
          </div>
        ) : null}
      </div>
      {order.trackingUrl ? (
        <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="ng-btn mt-3">
          <ExternalLink className="h-4 w-4" />
          {t('cust.trackWaybill')}
        </a>
      ) : null}
      {/* Only once the parcel has left: before that the courier's site has nothing to find, and the shop
          keeps no waybill to search with (30 Dec 2026). */}
      {!order.trackingUrl && courierSearchUrl && (order.shippedAt || ['shipped', 'delivered'].includes(order.shipmentStatus)) ? (
        <a href={courierSearchUrl} target="_blank" rel="noreferrer" className="ng-btn mt-3">
          <ExternalLink className="h-4 w-4" />
          {t('cust.searchWaybill')}
        </a>
      ) : null}
      <a href={buildPublicTrackingUrl(order.orderNumber, { basename: shopPrefixForRegion(region) })} target="_blank" rel="noreferrer" className="ng-btn ng-btn--ghost mt-2">
        <ExternalLink className="h-4 w-4" />
        {t('cust.publicTracking')}
      </a>
    </div>
  );
};

const SelfServiceActions = ({
  invoicePath,
  onReorder,
  onRefreshPayment,
  order,
  refreshing = false,
}) => {
  const { t, region } = useTranslate();
  const paymentPath = buildPaymentPath({ order });
  // Reorder fills the cart and sends the buyer to it. It was hidden in the English shop until
  // 2026-10-06, when that shop had no cart to fill; Dekito opened it with the cart. What had to change
  // with it is where it LANDS — see handleReorder: the English basket is finished in the cart and sent
  // to WhatsApp, and /checkout is still domestic-only, so sending an English customer there would stock
  // a basket and then bounce them to the catalogue.
  //
  // The same list the reorder actually uses, or the button offers itself and then fails. A bespoke
  // brief is priced and displayed like a product but cannot be put in a cart — it is re-ordered by
  // writing a new brief.
  const canReorder = getReorderableItems(order).length > 0;
  const showOpenPayment = canOpenPayment(order) && !(isManualTransferPayment(order.paymentProvider) && canUploadPaymentProof(order));
  // The shop's own button, as on every other page (they were Inter bold, 2026-11-07).
  const outlineClass = 'ng-btn ng-btn--ghost';
  const primaryClass = 'ng-btn';
  const courierSearchUrl = buildCourierTrackingSearchUrl({
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
  });

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {canUploadPaymentProof(order) && !isPayableOrder(order) ? (
        <Link to={paymentPath} className={primaryClass}>
          <Upload className="h-4 w-4" />
          {t('cust.uploadProofShort')}
        </Link>
      ) : null}
      {showOpenPayment && !isPayableOrder(order) ? (
        <Link to={paymentPath} className={primaryClass}>
          <CreditCard className="h-4 w-4" />
          {t('cust.continuePay')}
        </Link>
      ) : null}
      <Link to={invoicePath(order.orderNumber)} className={outlineClass}>
        <FileText className="h-4 w-4" />
        {t('cust.downloadInvoice')}
      </Link>
      {/* Tracking lives in the delivery panel above; it was here a second time (30 Dec 2026). */}
      <button type="button" onClick={() => onReorder(order)} disabled={!canReorder} className={`${outlineClass} disabled:opacity-50`}>
        <ShoppingBag className="h-4 w-4" />
        {t('cust.orderAgain')}
      </button>
      {order.paymentProvider === 'doku' && ['unpaid', 'pending'].includes(order.paymentStatus) ? (
        <button type="button" onClick={() => onRefreshPayment(order)} disabled={refreshing} className={`${outlineClass} disabled:opacity-60`}>
          {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {t('cust.checkPayment')}
        </button>
      ) : null}
    </div>
  );
};

const CustomerPortalPage = () => {
  const { t, isInternational, region } = useTranslate();
  const navigate = useNavigate();
  const { currentUser, loginWithGoogle, rememberCustomerCode } = useAuth();
  // Stays on the page: a buyer signing out mid-checkout keeps their place, and a refused sign-out says so.
  const { signOut } = useSignOut(null);
  const { tier: priceTier } = useTierPrices();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [customerCode, setCustomerCode] = useState(initialCode.toUpperCase());
  const [portal, setPortal] = useState(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [newSecurityAnswer, setNewSecurityAnswer] = useState('');
  const [currentSecurityAnswer, setCurrentSecurityAnswer] = useState('');
  // Required to protect a code for the FIRST time: proof the setter is the customer, not a code-guesser.
  // Unused when re-setting an existing answer (the current answer proves ownership then).
  const [securityContact, setSecurityContact] = useState('');
  // A code alone opens nothing since 2026-11-07: the number the buyer checked out with proves the code is theirs.
  const [identityContact, setIdentityContact] = useState('');
  const [identityLoading, setIdentityLoading] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [refreshingPaymentOrder, setRefreshingPaymentOrder] = useState('');
  const [securityFormOpen, setSecurityFormOpen] = useState(false);
  const [accountPanelOpen, setAccountPanelOpen] = useState(false);
  const [lastCustomerCode, setLastCustomerCode] = useState(() => readLastCustomerCode());

  const latestOrder = portal?.orders?.[0];
  // One portal address since the phone storefront retired (2026-10-31); /mobile/customer redirects here.
  const invoicePath = (orderNumber) => `/customer/invoice/${orderNumber}?code=${encodeURIComponent(portal?.customer?.customerCode || customerCode)}`;
  const activeOrders = useMemo(() => (
    portal?.orders?.filter((order) => !['completed', 'cancelled'].includes(order.status)) || []
  ), [portal]);

  const lastLoadedCodeRef = useRef('');

  const loadPortalForCode = useCallback(async (code, { silent = false } = {}) => {
    if (!code.trim()) {
      if (!silent) toast.error(t('cust.codeRequired'));
      return;
    }

    setLoading(true);
    setSearched(true);
    let result = null;
    try {
      result = await getCustomerPortalByCode(code);
    } catch (error) {
      // A lookup that never reached the server is not a code that does not exist. Saying
      // "kode tidak ditemukan" here sends the buyer hunting for a typo in a code they copied
      // off their own order — and the portal is the door to every order they have.
      console.warn('Portal lookup failed:', error?.message || error);
      if (!silent) toast.error(t('cust.codeLookupFailed'));
      return;
    } finally {
      // Before this, setLoading(false) sat after the await: a throw left the spinner on forever.
      setLoading(false);
    }

    if (!result) {
      setPortal(null);
      if (!silent) toast.error(t('cust.codeNotFound'));
      return;
    }

    // Remember the resolved code so the setSearchParams() below (which updates the URL
    // and re-triggers the effect) doesn't cause a duplicate fetch + duplicate toast.
    lastLoadedCodeRef.current = result.customer.customerCode;
    setPortal(result);
    setSecurityAnswer('');
    setSecurityQuestion(result.customer.securityQuestion || '');
    setSecurityFormOpen(false);
    setCustomerCode(result.customer.customerCode);
    setLastCustomerCode(result.customer.customerCode);
    writeLastCustomerCode(result.customer.customerCode);
    setSearchParams({ code: result.customer.customerCode });
    if (!silent && !result.requiresIdentity) toast.success(t('cust.codeLoaded', { code: result.customer.customerCode }));
  }, [setSearchParams, t]);

  useEffect(() => {
    if (initialCode && lastLoadedCodeRef.current !== initialCode) {
      lastLoadedCodeRef.current = initialCode;
      loadPortalForCode(initialCode);
    }
  }, [initialCode, loadPortalForCode]);

  // Logged-in customer: open the portal by their linked account (no code needed);
  // fall back to a code saved on their profile for legacy sessions.
  useEffect(() => {
    if (!currentUser || initialCode) return undefined;
    let cancelled = false;
    (async () => {
      const account = await getCustomerAccount();
      if (cancelled) return;
      if (account?.customer?.customerCode) {
        lastLoadedCodeRef.current = account.customer.customerCode;
        setPortal(account);
        setSearched(true);
        setCustomerCode(account.customer.customerCode);
        setSecurityQuestion(account.customer.securityQuestion || '');
        return;
      }
      const savedCode = currentUser?.user_metadata?.customer_code;
      if (savedCode && lastLoadedCodeRef.current !== savedCode) {
        lastLoadedCodeRef.current = savedCode;
        setCustomerCode(savedCode);
        loadPortalForCode(savedCode, { silent: true });
      }
    })();
    return () => { cancelled = true; };
  }, [currentUser, initialCode, loadPortalForCode]);

  // Once a logged-in customer resolves a code, remember it on their profile so they
  // never have to type it again. user_metadata is user-editable, so this is the same
  // trust level as the existing code + security-question gate — not stronger.
  useEffect(() => {
    const code = portal?.customer?.customerCode;
    if (code && currentUser && currentUser.user_metadata?.customer_code !== code) {
      rememberCustomerCode(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portal, currentUser]);

  const signInGoogle = async () => {
    try {
      // With the shop prefix, or an English visitor comes back to the Indonesian address.
      await loginWithGoogle(
        `${window.location.origin}${shopPrefixForRegion(region)}/customer`,
      );
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.googleFail')));
    }
  };

  const [profileName, setProfileName] = useState('');
  const [profileContact, setProfileContact] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [claimCodeValue, setClaimCodeValue] = useState('');
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);

  // Keep the account/address form in sync with the loaded customer.
  useEffect(() => {
    const customer = portal?.customer;
    setProfileName(customer?.customerName && customer.customerName !== 'Customer' ? customer.customerName : '');
    setProfileContact(customer?.contact && customer.contact !== '-' ? customer.contact : '');
    setProfileAddress(customer?.deliveryAddress || '');
  }, [portal]);

  const submitProfile = async (event) => {
    event.preventDefault();
    if (!profileName.trim() || !profileContact.trim()) {
      toast.error(t('cust.nameContactRequired'));
      return;
    }
    setProfileLoading(true);
    try {
      const result = await saveCustomerAccount({
        customerName: profileName,
        contact: profileContact,
        deliveryAddress: profileAddress,
      });
      lastLoadedCodeRef.current = result.customer.customerCode;
      setPortal(result);
      setSearched(true);
      setCustomerCode(result.customer.customerCode);
      toast.success(t('cust.profileSaved'));
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.profileSaveFailed')));
    } finally {
      setProfileLoading(false);
    }
  };

  const submitClaim = async (event) => {
    event.preventDefault();
    if (!claimCodeValue.trim()) {
      toast.error(t('cust.codeFieldRequired'));
      return;
    }
    setClaimLoading(true);
    try {
      const result = await claimCustomerCode(claimCodeValue, claimAnswer);
      lastLoadedCodeRef.current = result.customer.customerCode;
      setPortal(result);
      setSearched(true);
      setCustomerCode(result.customer.customerCode);
      setClaimCodeValue('');
      setClaimAnswer('');
      toast.success(t('cust.codeLinked', { code: result.customer.customerCode }));
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.linkFailed')));
    } finally {
      setClaimLoading(false);
    }
  };

  // Account + address book panel, shown to logged-in customers on both layouts.
  const renderAccountPanel = () => {
    if (!currentUser) return null;
    // "Harga member aktif" is a claim, so it comes from the server-resolved tier, never from being signed
    // in — a signed-in account whose tier row has not resolved yet is not told it has a price it may not.
    const memberActive = priceTier === 'member' || priceTier === 'reseller';
    const inputClass = 'h-11 w-full rounded-none border border-[#e5e7eb] px-3 text-sm font-semibold outline-none focus:border-ng-bone/30';
    return (
      <section className="mobile-card rounded-none border bg-transparent p-4">
        <button type="button" onClick={() => setAccountPanelOpen((open) => !open)} className="flex w-full items-center justify-between gap-3 text-left">
          <span className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-none bg-ng-ink text-ng-bone">
              <UserRound className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block ng-mono text-ng-bone">
                {t('cust.accountAddress')}
                {memberActive ? <span className="ml-2 rounded-none border border-ng-bone/15 bg-transparent px-2 py-0.5 ng-mono text-ng-ember">{t('cust.memberActive')}</span> : null}
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-semibold text-ng-dust">{currentUser.email}</span>
            </span>
          </span>
          <span className="shrink-0 rounded-none border border-ng-bone/15 bg-ng-card px-3 py-1 ng-mono text-ng-bone">
            {accountPanelOpen ? t('cust.close') : t('cust.edit')}
          </span>
        </button>
        {!accountPanelOpen ? null : (
        <div className="mt-3 border-t border-[#e5e7eb] pt-3">
        <form onSubmit={submitProfile} className="grid gap-2">
          <input value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder={t('cust.recipientName')} className={inputClass} />
          <input value={profileContact} onChange={(e) => setProfileContact(e.target.value)} placeholder={t('cust.phone')} className={inputClass} />
          <textarea value={profileAddress} onChange={(e) => setProfileAddress(e.target.value)} rows="2" placeholder={t('cust.fullAddress')} className={`${inputClass} h-auto py-2`} />
          <button type="submit" disabled={profileLoading} className="ng-btn">
            {profileLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
            {t('cust.saveAddress')}
          </button>
        </form>

        <form onSubmit={submitClaim} className="mt-4 grid gap-2 border-t border-[#e5e7eb] pt-3">
          <div className="ng-mono text-ng-dust">{t('cust.haveOldCode')}</div>
          <input value={claimCodeValue} onChange={(e) => setClaimCodeValue(e.target.value.toUpperCase())} aria-label={t('cust.customerCode')} placeholder="SOLI•••••" autoCapitalize="characters" spellCheck={false} className={`${inputClass} uppercase tracking-[0.08em]`} />
          <input value={claimAnswer} onChange={(e) => setClaimAnswer(e.target.value)} placeholder={t('cust.answerIfAny')} className={inputClass} />
          <button type="submit" disabled={claimLoading} className="ng-btn ng-btn--ghost">
            {claimLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {t('cust.linkCode')}
          </button>
        </form>
        </div>
        )}
      </section>
    );
  };

  const loadPortal = async (event) => {
    event?.preventDefault();
    // A community member code typed here read "Kode customer tidak ditemukan. Cek lagi kode SOLI…" — the
    // buyer had the right code in the wrong box (visitor audit, 13 Nov 2026). Not SOLI-shaped: say where it goes.
    if (customerCode.trim() && !asCustomerCode(customerCode)) {
      toast.error(t('cust.notSoliCode'));
      return;
    }
    await loadPortalForCode(customerCode);
  };

  const pasteCustomerCode = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      toast.error(t('cust.pasteBlocked'));
      return;
    }

    try {
      const pastedCode = (await navigator.clipboard.readText()).trim().toUpperCase();
      if (!pastedCode) {
        toast.warning(t('cust.clipboardEmpty'));
        return;
      }
      setCustomerCode(pastedCode);
      toast.success(t('cust.codePasted'));
    } catch {
      toast.error(t('cust.pasteFailed'));
    }
  };

  const checkLastCustomerCode = async () => {
    const code = lastCustomerCode || readLastCustomerCode();
    if (!code) {
      toast.warning(t('cust.noLastCode'));
      return;
    }
    setCustomerCode(code);
    await loadPortalForCode(code);
  };

  const copyCode = async () => {
    if (!portal?.customer?.customerCode) return;
    const copied = await copyTextToClipboard(portal.customer.customerCode);
    copied ? toast.success(t('cust.codeCopied', { code: portal.customer.customerCode })) : toast.error(t('cust.copyFailed'));
  };

  const confirmIdentity = async (event) => {
    event.preventDefault();
    if (!identityContact.trim()) {
      toast.error(t('cust.contactRequired'));
      return;
    }

    setIdentityLoading(true);
    let result;
    try {
      result = await getCustomerPortalByCode(portal.customer.customerCode, identityContact);
    } catch {
      toast.error(t('cust.codeLookupFailed'));
      return;
    } finally {
      setIdentityLoading(false);
    }

    // The server asks again when the number is not the one on this code — the same answer as no number.
    if (!result || result.requiresIdentity) {
      toast.error(t('cust.contactMismatch'));
      return;
    }

    setPortal(result);
    setIdentityContact('');
    toast.success(t('cust.dashOpened'));
  };

  const unlockPortal = async (event) => {
    event.preventDefault();
    if (!securityAnswer.trim()) {
      toast.error(t('cust.securityAnswerRequired'));
      return;
    }

    setSecurityLoading(true);
    // A check that could not run is not a wrong answer — see the catch in verifyCustomerPortalSecurity.
    let result;
    try {
      result = await verifyCustomerPortalSecurity(customerCode, securityAnswer);
    } catch {
      setSecurityLoading(false);
      toast.error(t('cust.securityCheckFailed'));
      return;
    }
    setSecurityLoading(false);

    if (!result) {
      toast.error(t('cust.securityAnswerWrong'));
      return;
    }

    setPortal(result);
    setSecurityQuestion(result.customer.securityQuestion || '');
    setSecurityAnswer('');
    toast.success(t('cust.dashOpened'));
  };

  const saveSecurity = async (event) => {
    event.preventDefault();
    if (!portal?.customer?.customerCode) return;

    setSavingSecurity(true);
    try {
      await setCustomerPortalSecurity({
        customerCode: portal.customer.customerCode,
        securityQuestion,
        securityAnswer: newSecurityAnswer,
        currentAnswer: currentSecurityAnswer,
        contact: securityContact,
      });
      setPortal((current) => ({
        ...current,
        customer: {
          ...current.customer,
          securityQuestion,
          securityEnabledAt: new Date().toISOString(),
        },
      }));
      setNewSecurityAnswer('');
      setCurrentSecurityAnswer('');
      setSecurityContact('');
      setSecurityFormOpen(false);
      toast.success(t('cust.securitySaved'));
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.securitySaveFailed')));
    } finally {
      setSavingSecurity(false);
    }
  };

  const refreshPaymentStatus = async (order) => {
    if (!order?.orderNumber) return;

    setRefreshingPaymentOrder(order.orderNumber);
    try {
      const result = await refreshDokuPaymentStatus(order.orderNumber);
      await loadPortalForCode(portal?.customer?.customerCode || customerCode, { silent: true });
      const statusLabel = labelFrom(paymentStatusKeys, paymentStatusLabels, result.paymentStatus, t) || t('cust.paymentChecking');
      if (result.syncApplied) {
        toast.success(t('cust.paymentIs', { status: statusLabel }));
      } else {
        toast.warning(t('cust.paymentChecked'));
      }
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.refreshFailed')));
    } finally {
      setRefreshingPaymentOrder('');
    }
  };

  const renewDokuPayment = async (order) => {
    if (!order?.orderNumber) return;

    setRefreshingPaymentOrder(order.orderNumber);
    try {
      // The endpoint mints the DOKU session AND persists it to the order with the service role, so the
      // return value is not needed here — reloading the portal picks up the new payment_url. The browser
      // copy of that write was filtered by RLS for every buyer and now throws (audit round 9).
      await createDokuCheckout({
        order,
        amount: order.subtotal,
        // Not sent: the portal order carries neither, and the masked name would be worse than nothing.
        // api/doku/checkout.js reads the real ones off the order row with the service role.
        items: order.items || [],
        callbackPath: '/payment',
      });
      await loadPortalForCode(portal?.customer?.customerCode || customerCode, { silent: true });
      toast.success(t('cust.dokuReady'));
      navigate(buildPaymentPath({ order: { ...order, paymentProvider: 'doku' } }));
    } catch (error) {
      toast.error(publicErrorMessage(error, t('cust.dokuFailed')));
    } finally {
      setRefreshingPaymentOrder('');
    }
  };

  // "Pesan lagi" fills the cart and hands the buyer to the normal checkout, instead of the second
  // checkout implementation that used to live here. That one priced the order in the browser and called
  // createOrder() directly, which is the third path around /api/orders/create and the reason anon INSERT
  // on storefront_orders could not be revoked (audit round 9). Going through the cart means the reorder
  // gets the same server-recomputed prices, live shipping quote, and stock/voucher validation as any
  // other order. reconcileCartLines reprices every line against the live catalog on read, so nothing
  // here needs to carry a price.
  const handleReorder = (order) => {
    // Without the split, the old order's free vial came back as a cart line the cart no longer recognised
    // as a gift: reconcileCartLines re-derives price, stock and category from the live catalog, but never
    // tags, so the copy arrived untagged. The picker then offered a SECOND vial, and the endpoint refuses
    // an order carrying two — the buyer could not check out at all, out of a cart the shop built for her.
    // The gift is a per-order promotion anyway: she picks a fresh one, against stock that is live today.
    const productItems = splitFreeVialLines(getReorderableItems(order)).lines;
    if (!productItems.length) {
      toast.error(t('cust.noItemsToReorder'));
      return;
    }

    productItems.forEach((item) => {
      const quantity = Math.max(Number(item.quantity || 1), 1);
      addCartItem({
        id: item.productId || item.id || item.slug || item.name,
        slug: item.productSlug || item.slug,
        cartSlug: item.slug || item.productSlug || item.productId || item.name,
        productSlug: item.productSlug || item.slug,
        variantId: item.variantId || '',
        name: item.name,
        price: item.price,
        priceNumber: Number(item.priceNumber || 0),
        size: item.size || '',
        category: item.category || '',
        notes: item.notes || '',
      }, quantity);
    });

    // Hand the saved details to checkout — the DOMESTIC one. An English customer never reaches it: their
    // basket is finished in the cart and sent to WhatsApp, so seeding a form they will not open would
    // only leave a stale address behind, and carrying the old voucher over would arm a domestic discount
    // that fires the day they switch shops.
    const customer = isInternational ? null : (portal?.customer || {});
    if (customer) seedCheckoutDraft({
      customerCode: customer.customerCode || customerCode,
      // The portal customer is the only source for these: the RPC sends the name and contact ONCE, on the
      // customer object, and never repeats them per order. `order.customerName` was undefined every time.
      customerName: customer.customerName && customer.customerName !== 'Customer' ? customer.customerName : '',
      contact: customer.contact && customer.contact !== '-' ? customer.contact : '',
      deliveryAddress: customer.deliveryAddress,
      deliveryArea: customer.deliveryArea,
      destinationSearch: customer.deliveryArea,
    });

    // Carry the old voucher code over as an intent only — checkout revalidates it against the DB and
    // drops it with a message if it no longer applies.
    const previousVoucher = customer ? getOrderVoucherSnapshot(order) : null;
    if (previousVoucher?.code) {
      setAppliedVoucherCode(previousVoucher.code);
    }

    toast.success(t('cust.itemsToCart', { order: order.orderNumber }));
    // The English basket is finished in the CART — destination, shipping, then WhatsApp — and /checkout
    // is domestic-only, so sending an English customer there would bounce them to the catalogue with a
    // full basket and no explanation.
    if (isInternational) navigate('/cart');
    else navigate('/checkout');
  };


  return (
    <>
      <Helmet>
        <title>{t('cust.tab')}</title>
        <meta name="description" content={t('cust.meta')} />
      </Helmet>
      <div className="ng-scope min-h-screen bg-ng-ink text-ng-bone">
        {/* The shop's own header and footer since 2026-11-07: the portal kept a back-link bar of its own and
            no footer, so a member signed in from the shop lost the cart, the language switch and the way back. */}
        <PublicHeader />

        {/* Only the page content is the main landmark (fresh buyer audit, 15 Nov 2026). */}
        <main id="main-content">
        <section className="ng-section !border-b-0 !pt-10 md:!pt-16">
        <div className="ng-container grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
          <div className="space-y-5">
            <div className="rounded-none border border-ng-bone/10 bg-transparent p-6">
              <p className="ng-eyebrow ng-mono m-0">{t('cust.eyebrow')}</p>
              <h1 className="ng-display mt-5 text-[clamp(2.75rem,5vw,4rem)]">{t('cust.heroTitle')}</h1>
              <p className="mt-4 text-base font-medium leading-relaxed text-ng-dust">
                {t('cust.heroBody')}
              </p>
              {/* Since 10 Nov 2026 (#587) the English cart takes the order itself, so a reader abroad is sent
                  to the catalogue, not to WhatsApp. */}
              {isInternational ? (
                <Link to="/catalog" className="ng-btn ng-btn--ghost mt-4 w-full sm:w-auto">{t('mcheckout.openCatalog')}</Link>
              ) : null}
            </div>

            {/* Google first, the old code folded away (fresh buyer audit, 15 Nov 2026): a new buyer met a code
                field they do not have, with three buttons, before the way in that is actually theirs. */}
            <div className="rounded-none border bg-transparent p-4">
              {currentUser ? (
                <div className="flex items-center justify-between gap-2 rounded-none bg-ng-ink px-4 py-2 text-xs font-semibold text-ng-bone">
                  <span className="min-w-0 truncate">{t('cust.signedInAs', { email: currentUser.email })}</span>
                  <button type="button" onClick={signOut} className="shrink-0 font-bold underline underline-offset-4">{t('cust.signOut')}</button>
                </div>
              ) : (
                <button type="button" className="ng-btn ng-btn--block" onClick={signInGoogle}>
                  <UserRound className="h-4 w-4" />
                  {t('cust.signInMember')}
                </button>
              )}
            </div>
            {/* Not abroad (Dekito, 18 Nov 2026): the customer code and member pricing are Indonesian-shop
                things, so the English shop does not mention them at all. */}
            {/* Signed in, the old code is LINKED in the account settings and old orders are claimed below them: this
                lookup was a second door to the same place (30 Dec 2026). */}
            {!isInternational && !currentUser ? (
            <details className="rounded-none border bg-transparent p-4" open={Boolean(customerCode || lastCustomerCode) || undefined}>
              <summary className="ng-mono flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-ng-dust">
                {t('cust.haveOldCode')}
                <span aria-hidden="true" className="text-ng-bone">+</span>
              </summary>
              <form onSubmit={loadPortal} className="mt-3">
                <label className="ng-mono text-ng-dust">{t('cust.customerCode')}</label>
                <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
                  <input
                    value={customerCode}
                    onChange={(event) => setCustomerCode(event.target.value.toUpperCase())}
                    aria-label={t('cust.customerCode')}
                    placeholder="SOLI•••••" autoCapitalize="characters" spellCheck={false}
                    className="h-12 min-w-0 rounded-none border px-4 text-sm font-bold uppercase tracking-[0.08em] outline-none focus:border-ng-bone/30"
                  />
                  <button type="submit" className="ng-btn ng-btn--tight" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    {t('cust.check')}
                  </button>
                </div>
                {/* Paste and "last code" came over from the phone portal when it retired (2026-10-31): on a phone
                    the code is usually sitting in a WhatsApp message, two taps away. */}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="ng-btn ng-btn--ghost ng-btn--tight" onClick={pasteCustomerCode}>
                    <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                    {t('cust.pasteCode')}
                  </button>
                  <button type="button" className="ng-btn ng-btn--ghost ng-btn--tight" onClick={checkLastCustomerCode} disabled={loading || !lastCustomerCode}>
                    <History className="h-4 w-4" aria-hidden="true" />
                    {t('cust.lastCheck')}
                  </button>
                </div>
                {lastCustomerCode ? (
                  <button type="button" onClick={checkLastCustomerCode} className="mt-2 min-h-[44px] text-left text-xs font-bold text-ng-bone underline underline-offset-4">
                    {t('cust.lastUsed', { code: lastCustomerCode })}
                  </button>
                ) : null}
                <p className="mt-3 text-xs font-semibold leading-relaxed text-ng-dust">
                  {t('cust.codeGivenKeep')}
                </p>
              </form>
            </details>
            ) : null}
            <MemberCodePanel />
            {renderAccountPanel()}
          </div>

          <div className="space-y-4">
            {/* Reviews need the account, not the code: the server matches the signed-in buyer to their own
                shipped orders — through a linked customer code, or the account they ordered with. So the
                panel stands outside the portal, and a portal opened by code alone shows none. */}
            {currentUser ? <MyReviewsPanel /> : null}
            {portal?.requiresIdentity ? (
              <section className="rounded-none border bg-transparent p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-none bg-ng-ink text-ng-bone">
                    <KeyRound className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="ng-mono text-ng-bone">{t('cust.securityCheck')}</div>
                    <h2 className="ng-display mt-1 text-[2rem]">{t('cust.identityTitle')}</h2>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-ng-dust">
                      {t('cust.identityBody')}
                    </p>
                  </div>
                </div>
                <form onSubmit={confirmIdentity} className="mt-5 grid gap-3">
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={identityContact}
                    onChange={(event) => setIdentityContact(event.target.value)}
                    aria-label={t('cust.identityLabel')}
                    placeholder={t('cust.identityPlaceholder')}
                    className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                  />
                  <button type="submit" className="ng-btn" disabled={identityLoading}>
                    {identityLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {t('cust.openDashboard')}
                  </button>
                </form>
              </section>
            ) : portal?.requiresSecurity ? (
              <section className="rounded-none border bg-transparent p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-none bg-ng-ink text-ng-bone">
                    <KeyRound className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="ng-mono text-ng-bone">{t('cust.securityCheck')}</div>
                    <h2 className="ng-display mt-1 text-[2rem]">{t('cust.protectedDash')}</h2>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-ng-dust">
                      {t('cust.securityOnBody')}
                    </p>
                  </div>
                </div>
                <form onSubmit={unlockPortal} className="mt-5 grid gap-3">
                  <div className="rounded-none bg-ng-card p-4">
                    <div className="ng-mono text-ng-dust">{t('cust.question')}</div>
                    <div className="mt-1 text-base font-bold">{portal.customer.securityQuestion}</div>
                  </div>
                  <input
                    type="password"
                    autoComplete="off"
                    value={securityAnswer}
                    onChange={(event) => setSecurityAnswer(event.target.value)}
                    placeholder={t('cust.answer')}
                    className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                  />
                  <button type="submit" className="ng-btn" disabled={securityLoading}>
                    {securityLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {t('cust.openDashboard')}
                  </button>
                </form>
              </section>
            ) : portal ? (
              <>
                <section className="rounded-none border bg-transparent p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="ng-mono text-ng-bone">{t('cust.welcomeBack')}</div>
                      <h2 className="ng-display mt-1 text-[2rem]">{portal.customer.customerName}</h2>
                      <p className="mt-1 text-sm font-semibold text-ng-dust">{portal.customer.masked ? t('cust.hiddenForSecurity') : portal.customer.contact}</p>
                      {portal.customer.masked ? (
                        <p className="mt-2 text-xs font-semibold leading-relaxed text-ng-ember">
                          {t('cust.forFullDetails')} <button type="button" onClick={signInGoogle} className="font-bold underline underline-offset-2">{t('cust.withGoogle')}</button> {t('cust.withGoogleAccount')}
                        </p>
                      ) : null}
                    </div>
                    <button type="button" onClick={copyCode} className="rounded-none bg-ng-bone px-5 py-4 text-center text-xl font-bold tracking-[0.16em] text-ng-ink">
                      {portal.customer.customerCode}
                    </button>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-none border border-ng-bone/10 bg-ng-card p-4">
                      <div className="ng-mono text-ng-dust">{t('cust.order')}</div>
                      <div className="mt-1 text-2xl font-bold">{portal.orders.length}</div>
                    </div>
                    <div className="rounded-none border border-ng-bone/10 bg-ng-ink p-4">
                      <div className="ng-mono text-ng-dust">{t('cust.active')}</div>
                      <div className="mt-1 text-2xl font-bold">{activeOrders.length}</div>
                    </div>
                    <div className="rounded-none border border-ng-ember/40 bg-transparent p-4">
                      <div className="ng-mono text-ng-dust">{t('cust.latest')}</div>
                      <div className="mt-1 text-sm font-bold">{latestOrder ? labelFrom(orderStatusKeys, statusLabels, latestOrder.status, t) : '-'}</div>
                    </div>
                  </div>
                </section>

                {/* A security question guards a customer CODE. A Google sign-in is its own guard, so the signed-in
                    buyer is not asked about "dashboard protection" (30 Dec 2026). */}
                {currentUser ? null : (
                <section className="rounded-none border bg-transparent p-4">
                  <button type="button" onClick={() => setSecurityFormOpen((open) => !open)} className="flex w-full items-center justify-between gap-4 text-left">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-none bg-ng-ink text-ng-bone">
                        <ShieldCheck className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block text-lg font-bold">{portal.customer.securityEnabledAt ? t('cust.protectedDash') : t('cust.dashProtection')}</span>
                        <span className="mt-0.5 block text-sm font-semibold text-ng-dust">{t('cust.addSecurityIf')}</span>
                      </span>
                    </span>
                    <span className="shrink-0 rounded-none border border-ng-bone/15 bg-ng-card px-4 py-2 ng-mono text-ng-bone">
                      {securityFormOpen ? t('cust.close') : t('cust.open')}
                    </span>
                  </button>
                  {securityFormOpen ? (
                    <form onSubmit={saveSecurity} className="mt-4 grid gap-3 border-t pt-4">
                      {portal.customer.securityEnabledAt ? (
                        <input
                          value={currentSecurityAnswer}
                          onChange={(event) => setCurrentSecurityAnswer(event.target.value)}
                          placeholder={t('cust.currentAnswer')}
                          className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                        />
                      ) : (
                        <>
                          <input
                            value={securityContact}
                            onChange={(event) => setSecurityContact(event.target.value)}
                            placeholder={t('cust.securityContactPlaceholder')}
                            className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                          />
                          <span className="text-xs font-semibold text-ng-dust">{t('cust.securityContactHint')}</span>
                        </>
                      )}
                      <input
                        value={securityQuestion}
                        onChange={(event) => setSecurityQuestion(event.target.value)}
                        placeholder={t('cust.securityPlaceholder')}
                        className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                      />
                      <input
                        value={newSecurityAnswer}
                        onChange={(event) => setNewSecurityAnswer(event.target.value)}
                        placeholder={t('cust.answer')}
                        className="h-12 rounded-none border px-4 text-sm font-semibold outline-none focus:border-ng-bone/30"
                      />
                      <button type="submit" className="ng-btn" disabled={savingSecurity}>
                        {savingSecurity ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        {t('cust.saveProtection')}
                      </button>
                    </form>
                  ) : null}
                </section>
                )}

                <section className="rounded-none border bg-transparent p-5">
                  <h2 className="ng-display text-[1.75rem]">{t('cust.orderProgress')}</h2>
                  <div className="mt-4 grid gap-4">
                    {portal.orders.map((order) => {
                      const bespoke = isBespokeOrder(order);
                      const bespokeItem = getBespokeItem(order);
                      return (
                        <article key={order.orderNumber} className="overflow-hidden rounded-none border bg-ng-deep">
                          <div className="border-b bg-transparent px-4 py-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-bold">{order.orderNumber}</h3>
                                <StatusBadge status={order.status} />
                                <PaymentBadge status={order.paymentStatus} />
                                {isManualTransferPayment(order.paymentProvider) && !(order.paymentStatus === 'paid' && [undefined, '', 'missing'].includes(order.paymentProofStatus)) ? <PaymentProofBadge status={order.paymentProofStatus || 'missing'} /> : null}
                                {order.shipmentStatus && order.shipmentStatus !== 'not_ready' ? <ShipmentBadge status={order.shipmentStatus} /> : null}
                              </div>
                              <p className="mt-1 text-sm font-semibold text-ng-dust">{formatDate(order.createdAt, t)}</p>
                            </div>
                            <div className="text-right">
                              <div className="ng-mono text-ng-dust">{t('cust.itemCount', { count: order.quantity })}</div>
                              <div className="text-lg font-bold">{formatTotal(order.subtotal)}</div>
                            </div>
                            </div>
                          </div>

                          <div className="p-4">
                            <OrderItems order={order} />
                            {bespoke ? <BespokeDetailPanel item={bespokeItem} /> : null}
                            <BespokeProductionPanel order={order} />
                            {/* While the order can be paid, the task panel below is the one call to action: the
                                summary, the proof box and the action row said the same thing again (30 Dec 2026). */}
                            {isPayableOrder(order) ? null : <PaymentExperiencePanel order={order} />}
                            <PaymentTaskPanel
                              onRenewDokuPayment={renewDokuPayment}
                              order={order}
                              renewing={refreshingPaymentOrder === order.orderNumber}
                            />
                            {/* Only a proof there is something to say about: a missing one is asked for by the task panel while
                                the order can be paid, and means nothing once Dekito has marked it paid. */}
                            {['submitted', 'approved', 'rejected'].includes(order.paymentProofStatus) ? <PaymentProofPanel order={order} /> : null}
                            <ShipmentPanel order={order} />
                            <div className="mt-4 rounded-none border border-ng-bone/10 bg-ng-card p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="ng-mono text-ng-bone">{t('cust.selfService')}</div>
                                  <p className="mt-1 text-sm font-semibold text-ng-dust">{t('cust.manageHere')}</p>
                                </div>
                              </div>
                              <SelfServiceActions
                                invoicePath={invoicePath}
                                onRefreshPayment={refreshPaymentStatus}
                                onReorder={handleReorder}
                                order={order}
                                refreshing={refreshingPaymentOrder === order.orderNumber}
                              />
                            </div>
                            <div className="mt-5">
                              <OrderTimeline order={order} />
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    {!portal.orders.length ? (
                      <StateBlock
                        className="bg-ng-deep"
                        icon={PackageCheck}
                        title={t('cust.noOrders')}
                        description={t('cust.noOrdersBody')}
                      />
                    ) : null}
                  </div>
                </section>
              </>
            ) : currentUser && !searched ? (
              // Signed in, nothing on the account yet: the sign-in pitch and its "1 · Masuk dengan Google" step
              // read as if the buyer were signed out ("Not signed in yet" in English). 30 Dec 2026.
              <StateBlock className="bg-ng-deep" icon={PackageCheck} title={t('cust.noOrders')} description={t('cust.noOrdersBody')} />
            ) : (
              <section className="overflow-hidden rounded-none border border-ng-bone/10 bg-transparent">
                <div className="grid grid-cols-[minmax(0,1fr)] gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                  <div className="grid min-h-[236px] place-items-center border-b border-ng-bone/10 bg-ng-deep px-6 py-8 text-center lg:border-b-0 lg:border-r">
                    <StateBlock
                      className="border-0 bg-transparent p-0 shadow-none"
                      icon={searched ? Search : ShoppingBag}
                      // A member reading "Harga member menunggu" beside the panel that says it is on was told two
                      // opposite things on one screen; the tier the server resolved decides the headline.
                      title={searched ? t('cust.codeNotFound') : t(priceTier === 'member' || priceTier === 'reseller' ? 'cust.memberActive' : 'cust.memberWaiting')}
                      description={searched ? t('cust.checkSoliCodeYours') : t('cust.memberWaitingBody')}
                    />
                  </div>
                  <div className="grid content-center gap-3 bg-ng-ink p-5">
                    {[
                      ['1', 'cust.signInGoogle', 'cust.memberNow'],
                      ['2', 'cust.checkPayProd', 'cust.checkPayProdBody'],
                      ['3', 'cust.reorderFast', 'cust.reorderFastBody'],
                    ].map(([step, titleKey, descriptionKey]) => (
                      <div key={step} className="flex gap-3 rounded-none bg-transparent p-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-none bg-ng-bone text-xs font-bold text-ng-ink">{step}</span>
                        <span>
                          <span className="block text-sm font-bold text-ng-bone">{t(titleKey)}</span>
                          <span className="mt-1 block text-xs font-semibold leading-relaxed text-ng-dust">{t(descriptionKey)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
        </section>
        </main>
        <StorefrontFooter />
      </div>
    </>
  );
};

export default CustomerPortalPage;
