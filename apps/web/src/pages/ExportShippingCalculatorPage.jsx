import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { AlertTriangle, ClipboardCopy, Globe2, Info, Plus, ReceiptText, Save, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout.jsx';
import MobileAuthenticatedLayout from '@/layouts/MobileAuthenticatedLayout.jsx';
import { Button } from '@/components/ui/button.jsx';
import LocalizedNumberInput from '@/components/LocalizedNumberInput.jsx';
import { listExportDestinations } from '@/data/exportZones.js';
import { EXPORT_ODA_FEE, EXPORT_RATE_EFFECTIVE } from '@/data/exportRates.js';
import { quoteExportShipping } from '@/utils/exportShipping.js';
import { quoteInternationalShippingPrice, formatShippingUsd } from '@/utils/internationalShippingPrice.js';
import {
  getExportShippingPolicy, refreshExportShippingPolicy, saveExportShippingPolicy,
} from '@/services/exportShippingPolicyService.js';
import { internationalPriceFor } from '@/utils/shippingRegion.js';
import { usdPriceFor, USD_PRICE_RATE, USD_PRICE_RATE_SET_ON } from '@/utils/usdPrice.js';
import {
  SHIPPING_RATE_BOTTLE_SIZE_ML, SHIPPING_RATES_EFFECTIVE_YEAR, EXPORT_BOX, exportParcelKg,
} from '@/data/internationalShippingRates.js';
import { filterDestinations, countMatches } from '@/utils/destinationSearch.js';
import { buildExportQuote } from '@/utils/exportQuote.js';
import { giftVialLine } from '@/utils/internationalGiftVials.js';
import { buildExportOrderData } from '@/utils/exportOrder.js';
import { browserRandomBytes, createPaymentToken } from '@/utils/paymentLinkToken.js';
import { buildCheckoutDraft, buildOrderNotes, INTERNATIONAL_TRANSFER_PAYMENT } from '@/services/cartService.js';
import { createOrder } from '@/services/orderService.js';
import { formatPrice } from '@/utils/pricingUtils.js';
import { useCatalogProducts } from '@/hooks/useCatalogProducts.js';
import { getTierPricesFor } from '@/services/tierPricingService.js';
import { resolveTierPrice, tierPricesForLine, OVERSEAS_TIER } from '@/utils/tierPrice.js';
import { copyTextToClipboard } from '@/utils/clipboard.js';
import { isProductVisibleInStorefront } from '@/services/productCatalogService.js';

// One component behind both the desktop and the mobile route. The two-copy habit in this repo is where
// five separate fixes went to one side and not the other; a page this small has no reason to repeat it.
// Read off the packing rule, not retyped from it. The weight line here used to recite the per-bottle
// gram table — right for a domestic parcel, wrong for this screen: an export parcel is billed by the BOX.
const BOX_RULE = `${EXPORT_BOX.bottles} botol per box, ${EXPORT_BOX.kg} kg per box`;
const COMPARE_QUANTITIES = [1, 3, 6, 12, 24];

const ExportShippingCalculatorPage = ({ mobile = false }) => {
  const destinations = useMemo(() => listExportDestinations(), []);
  const catalog = useCatalogProducts();
  // The policy the cart uses, loaded once and editable below: the one place these two numbers live.
  const [shippingPolicy, setShippingPolicy] = useState(getExportShippingPolicy);
  useEffect(() => { refreshExportShippingPolicy().then(setShippingPolicy).catch(() => {}); }, []);
  const [countryCode, setCountryCode] = useState('MY');
  const [countrySearch, setCountrySearch] = useState('');
  const [outsideDeliveryArea, setOutsideDeliveryArea] = useState(false);
  const [rows, setRows] = useState([{ key: 'line-1', slug: '', variantId: '', quantity: 6 }]);
  const [tierPrices, setTierPrices] = useState({ index: {}, schemaReady: true });
  // Writing the agreed order down. The English shop has no checkout, so this is where an international
  // sale becomes a row — with the overseas price, the shipping quoted above, and the shop it came from.
  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerNotes, setBuyerNotes] = useState('');
  const [manualShipping, setManualShipping] = useState('');
  // Europe, and anywhere else the price does not carry the freight: the order is written now and the
  // shipping figure follows. Dekito's decision, 2026-09-25 — turning the buyer away at that point loses
  // the sale, and guessing the freight loses money.
  const [quoteShippingLater, setQuoteShippingLater] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  // Overseas prices come from the same RPC the storefront uses; overseas is public by design, so this
  // needs no special admin read. A missing schema is loud HERE — quoting an overseas buyer the domestic
  // price is the exact mistake the overseas tier exists to prevent.
  useEffect(() => {
    let mounted = true;
    getTierPricesFor().then((result) => { if (mounted) setTierPrices(result); });
    return () => { mounted = false; };
  }, []);

  const products = useMemo(() => catalog.filter(isProductVisibleInStorefront), [catalog]);

  const lines = useMemo(() => rows.map((row) => {
    const product = products.find((item) => item.slug === row.slug);
    const variants = product?.variants || [];
    const variant = variants.find((item) => (item.id || item.size) === row.variantId) || variants[0] || null;
    const retailPrice = Number(variant?.priceNumber || product?.priceNumber || 0);
    const forLine = tierPricesForLine(tierPrices.index, row.slug, variant?.id || '');
    return {
      ...row,
      product,
      variant,
      retailPrice,
      overseasPriceSet: Number(forLine[OVERSEAS_TIER] || 0) > 0,
      // internationalPriceFor returns null when no overseas price is set for the line; falling back to
      // resolveTierPrice keeps the existing behaviour of charging the domestic price and flagging the row
      // rather than refusing to quote at all.
      unitPrice: internationalPriceFor({ tierPrices: forLine, linePrice: retailPrice })
        || resolveTierPrice({ retailPrice, tierPrices: forLine, overseas: true }),
      name: product?.name || '',
      size: variant?.size || product?.size || '',
    };
  }), [rows, products, tierPrices.index]);

  const visibleDestinations = filterDestinations(destinations, countrySearch, countryCode);
  const destinationMatches = countMatches(destinations, countrySearch);
  const destination = destinations.find((item) => item.code === countryCode);
  const bottles = lines.reduce((sum, line) => sum + Math.max(0, Math.round(Number(line.quantity) || 0)), 0);
  // From the box, not from a sum of grams. This screen added up 250 g a bottle and asked the carrier for
  // 1,5 kg while the card beside it charged the buyer for a 3 kg parcel — six bottles quoted at
  // Rp 1.733.000 against Rp 2.283.000, for the same shipment. The gram table is still right for a
  // domestic parcel; an export parcel is boxes.
  const parcelKg = exportParcelKg(bottles);
  const weightGram = parcelKg * 1000;
  // One carrier, DHL, off the sheet Dekito handed over. A country that is not on the zone sheet gets no
  // total at all — deliberate, and the manual field below is the answer to it.
  const quote = quoteExportShipping({ countryCode, weightGram, outsideDeliveryArea });
  // What the buyer is CHARGED: the region's fee, or nothing from the threshold (exportShippingPolicy.js). Written for 30 ml bottles, so a cart holding other sizes is counted
  // but flagged rather than quietly quoted at a price the rule never covered.
  // The perfume in dollars, the way the shop rounds it: the flat rule waives shipping from a threshold.
  const goodsUsd = lines.reduce((sum, line) => (
    line.product ? sum + usdPriceFor(line.unitPrice) * Math.max(0, Math.round(Number(line.quantity) || 0)) : sum
  ), 0);
  const priceCard = quoteInternationalShippingPrice({ countryCode, bottles, goodsUsd, policy: shippingPolicy });
  // The rate that DECIDES, not the one that estimates. This rupiah figure is not a caption: the "Pakai"
  // button below types it into the shipping field, and that field is what the order is billed. Converting
  // it with USD_PER_RUPIAH_RATE meant the freight left the card in dollars and arrived as a different
  // number of dollars the moment the two rates parted — and the indicative one is documented as free to
  // drift toward the market whenever it likes.
  const priceCardIdr = priceCard?.usd ? Math.round(priceCard.usd * USD_PRICE_RATE) : 0;
  const offCardSizes = [...new Set(lines
    .filter((line) => line.product && Number(line.quantity) > 0 && !String(line.size || '').startsWith(String(SHIPPING_RATE_BOTTLE_SIZE_ML)))
    .map((line) => line.size))];
  // One shipping figure for the whole page, and Dekito types it. The summary copied into WhatsApp and
  // the order created from it were once reading two different sources, so the message quoted the
  // carrier cost while the order billed the card price — Rp 180.000 against Rp 2.227.500 for the same six
  // bottles to Malaysia.
  //
  // Nothing is charged automatically, and nothing is free. Until 2026-09-25 this screen wrote Rp 0 for
  // the near-Asia countries a second carrier (RaySpeed) was then quoted from, because the shop promised
  // the freight was in the price — a promise measured on a full parcel that broke on a single bottle,
  // since that carrier billed a one-kilo MINIMUM. Then it billed the published card outright, which is a
  // price Dekito had not agreed to apply to every order. The second carrier is gone as of 6 Oct 2026.
  //
  // Dekito's decision: the international PRICE is fixed at 3.5x retail and the shipping is set by hand, here,
  // with both tables on this screen as the reference. So the typed figure is the charge; the card and the
  // carrier rate below only advise it, and "Pakai" fills the field from either.
  const typedShipping = Math.max(0, Math.round(Number(manualShipping) || 0));
  // A typed figure settles it: the quote has been made, so there is nothing left to follow by hand.
  const canQuoteLater = !typedShipping;
  const quoteLater = canQuoteLater && quoteShippingLater;
  const shippingCharged = quoteLater ? 0 : typedShipping;
  // An order may not be written on an undecided figure. Zero is a legitimate answer — Dekito can waive
  // the freight on any order, by choice — but it has to be typed, not left behind.
  const shippingSettled = quoteLater || manualShipping !== '';
  // The label travels INTO a message the buyer reads, so it is written in their language, not in the
  // Studio's. "dikutip menyusul" went out to a German customer verbatim until 2026-10-06.
  const shippingLabel = quoteLater ? 'to be confirmed — we will send it shortly' : 'confirmed below';
  const summary = buildExportQuote({
    // The gift vials, from the one band rule, so the quote and the cart cannot disagree about
    // how many ship with an order.
    giftVialLine,
    destinationName: destination?.name || '',
    lines,
    shipping: shippingCharged > 0 || quoteLater ? { total: shippingCharged, label: shippingLabel } : null,
    // The same rounding the storefront applies, so this quote cannot disagree with the page the buyer
    // was reading when they wrote.
    toUsd: usdPriceFor,
    // And the same arrival estimate the website promises for this destination.
    eta: priceCard?.transitDays ? `${priceCard.transitDays[0]}–${priceCard.transitDays[1]} working days after dispatch` : '',
    formatMoney: formatPrice,
  });

  const updateRow = (key, patch) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const addRow = () => setRows((current) => [...current, { key: `line-${Date.now()}`, slug: '', variantId: '', quantity: 1 }]);
  const removeRow = (key) => setRows((current) => (current.length > 1 ? current.filter((row) => row.key !== key) : current));

  const copySummary = async () => {
    if (!summary.message) {
      toast.error('Pilih produk dan jumlahnya dulu.');
      return;
    }
    const copied = await copyTextToClipboard(summary.message);
    copied ? toast.success('Ringkasan disalin') : toast.error('Belum bisa disalin. Blok teksnya lalu salin manual.');
  };

  // The tariff table when the country is served; a hand-typed number when it is not, which is the only
  // way an unlisted country could be ordered from at all.

  const draftOrder = buildExportOrderData({
      // Minted here, in the browser that writes the order, so /pay/<token> works the moment the
      // order exists.
      makeToken: () => createPaymentToken(browserRandomBytes),
    lines,
    shippingTotal: shippingCharged,
    shippingSettled,
    destinationName: destination?.name || '',
    customerName: buyerName,
    contact: buyerContact,
    deliveryAddress: buyerAddress,
    notes: buyerNotes,
    formatMoney: formatPrice,
  });

  const createExportOrder = async () => {
    if (!draftOrder.ok) {
      toast.error(draftOrder.reason);
      return;
    }
    setCreating(true);
    try {
      // Spread whole rather than picked apart: buildOrderPayload is an explicit whitelist, so the three
      // fields it does not know about (notesLines, shippingFee, productsSubtotal) reach nothing.
      const orderData = draftOrder.orderData;
      const { notesLines, shippingFee } = orderData;
      // The dollar figure is frozen onto the order, not recomputed when the buyer opens the link. They
      // pay into a USD account days later — sometimes a Wise transfer takes three — and the number they
      // were quoted has to be the number the payment page still asks for.
      const amountUsd = usdPriceFor(orderData.subtotal);
      const order = await createOrder({
        ...orderData,
        // The dollars AND where to send them, written onto the order together. A payment page that knows
        // the amount but hands out the BCA account is worse than one that knows neither.
        paymentResponse: amountUsd
          ? {
            ...(quoteLater ? { shippingQuotePending: true } : {}),
            amountUsd,
            currency: 'USD',
            amountIdr: orderData.subtotal,
            usdRate: USD_PRICE_RATE,
            bankName: INTERNATIONAL_TRANSFER_PAYMENT.bankName,
            swift: INTERNATIONAL_TRANSFER_PAYMENT.swift,
            accountNumber: INTERNATIONAL_TRANSFER_PAYMENT.accountNumber,
            accountName: INTERNATIONAL_TRANSFER_PAYMENT.accountName,
            // Frozen onto the order with the rest: a wire form asks for the bank's address, and an
            // order written today should not depend on the constant still saying the same thing in
            // March. BCA's head office since 11 Dec 2026 (data/wireBank.js).
            bankAddress: INTERNATIONAL_TRANSFER_PAYMENT.bankAddress,
          }
          : undefined,
        notes: buildOrderNotes({
          deliveryAddress: orderData.deliveryAddress,
          deliveryArea: orderData.deliveryArea,
          paymentMethod: 'Transfer manual (WhatsApp)',
          shippingSummary: `Ekspor ${orderData.deliveryArea} — ${formatPrice(shippingFee)}`,
          notes: notesLines.join(' · '),
        }),
        checkoutDraft: buildCheckoutDraft({
          customerName: orderData.customerName,
          contact: orderData.contact,
          deliveryAddress: orderData.deliveryAddress,
          deliveryArea: orderData.deliveryArea,
          paymentMethod: 'Transfer manual (WhatsApp)',
          shippingSummary: `Ekspor ${orderData.deliveryArea}`,
          shippingFee,
          notes: notesLines.join('\n'),
          items: orderData.items,
        }),
      });
      setCreatedOrder(order);
      toast.success(`Order ${order.orderNumber} dibuat`, {
        description: 'Ditandai sebagai toko EN, jadi semua kabar ke pembeli otomatis berbahasa Inggris.',
      });
    } catch (error) {
      toast.error(error?.message || 'Order belum bisa dibuat.');
    } finally {
      setCreating(false);
    }
  };

  const Layout = mobile ? MobileAuthenticatedLayout : AuthenticatedLayout;

  return (
    <Layout>
      <Helmet><title>Ongkir Ekspor - SOLIVAGANT Studio</title></Helmet>

      <main className={mobile ? 'mobile-page space-y-4 pb-10' : 'mx-auto max-w-3xl px-4 py-8 sm:px-6'}>
        <header className="space-y-1">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#6b7280]">
            <Globe2 className="h-4 w-4" /> Ongkir ekspor
          </p>
          <h1 className="text-2xl font-bold text-[#111827]">Hitung ongkir ke luar negeri</h1>
          <p className="text-sm font-medium text-[#6b7280]">
            {`Tarif DHL, berlaku ${EXPORT_RATE_EFFECTIVE}.`}
            {' '}Dipakai untuk menjawab pertanyaan pembeli sebelum ordernya dibuat.
          </p>
        </header>

        <section className="mt-5 grid gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
            Negara tujuan
            {/* The list is 200-odd names and a native <select> has no search, so reaching Malaysia meant
                scrolling past a hundred countries. Typing here narrows the list below; the country
                already chosen stays in it whether it matches or not, because a <select> whose value is
                missing from its options blanks itself in some browsers and silently jumps to the first
                option in others. */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9ca3af]" />
              <input
                type="search"
                value={countrySearch}
                onChange={(event) => setCountrySearch(event.target.value)}
                className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-white pl-9 pr-3 text-sm font-semibold normal-case text-[#111827] outline-none focus:border-amber-300"
                placeholder="Cari negara…"
                aria-label="Cari negara tujuan"
              />
            </div>
            <select
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value)}
              // While searching it opens into a short list, so the matches are visible without a second
              // click. An arbitrary Tailwind data- variant would have depended on how React stringifies
              // a false attribute, which is not a thing to bet a layout on.
              size={countrySearch.trim() ? Math.min(8, Math.max(2, visibleDestinations.length)) : undefined}
              className={`rounded-xl border border-[#e5e7eb] bg-white px-3 py-1 text-sm font-semibold text-[#111827] outline-none focus:border-amber-300${countrySearch.trim() ? '' : ' h-11'}`}
            >
              {visibleDestinations.map((item) => (
                <option key={item.code} value={item.code}>{item.name} — zona {item.zone}</option>
              ))}
            </select>
            {countrySearch.trim() ? (
              <span className="text-[11px] font-medium normal-case text-[#8b949e]">
                {destinationMatches
                  ? `${destinationMatches} negara cocok`
                  : `Tidak ada negara bernama “${countrySearch.trim()}” di daftar kurir`}
              </span>
            ) : null}
          </label>

          <div className="grid content-start gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
            Berat kiriman
            <p className="h-11 content-center rounded-xl border border-[#e5e7eb] bg-[#f9fafb] px-3 text-sm font-semibold normal-case text-[#111827]">
              {bottles} botol — {Math.ceil(bottles / EXPORT_BOX.bottles) || 1} box — {parcelKg} kg
            </p>
            <span className="text-[11px] font-medium normal-case text-[#8b949e]">
              {BOX_RULE}. Satu botol tetap satu box, jadi ongkirnya sama dengan dua botol.
            </span>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#374151] sm:col-span-2">
            <input
              type="checkbox"
              checked={outsideDeliveryArea}
              onChange={(event) => setOutsideDeliveryArea(event.target.checked)}
            />
            Alamat di luar jangkauan normal (ODA) — biaya DHL tambah {formatPrice(EXPORT_ODA_FEE)}, kami tanggung (tidak ditagih ke pembeli, 10 Des 2026)
          </label>
        </section>

        <section className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">Produk yang ditanyakan</h2>
              <p className="mt-0.5 text-xs font-medium text-[#6b7280]">
                Harga luar negeri dipakai kalau sudah diisi di produknya; kalau belum, yang terpakai harga
                domestik dan barisnya ditandai.
              </p>
            </div>
            <Button type="button" variant="outline" className="h-10 gap-1 rounded-2xl bg-white px-3 text-xs" onClick={addRow}>
              <Plus className="h-4 w-4" />Baris
            </Button>
          </div>

          {!tierPrices.schemaReady ? (
            <div role="alert" className="mt-3 flex gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-xs font-semibold text-amber-900">
                Tabel harga bertingkat belum ada — jalankan migrasi
                <code className="mx-1 rounded bg-white/70 px-1">20260913090000_customer_tiers_and_tier_prices.sql</code>
                dulu. Sampai itu jalan, semua baris di bawah memakai harga domestik.
              </p>
            </div>
          ) : null}

          <div className="mt-3 grid gap-2">
            {lines.map((line) => (
              <div key={line.key} className={`grid gap-2 rounded-2xl border bg-white p-3 ${mobile ? '' : 'sm:grid-cols-[1.6fr_1fr_0.6fr_auto]'}`}>
                <select
                  aria-label="Produk"
                  value={line.slug}
                  onChange={(event) => updateRow(line.key, { slug: event.target.value, variantId: '' })}
                  className="h-10 rounded-xl border border-[#e5e7eb] bg-white px-2 text-sm font-semibold outline-none focus:border-amber-300"
                >
                  <option value="">Pilih produk</option>
                  {products.map((product) => <option key={product.slug} value={product.slug}>{product.name}</option>)}
                </select>
                <select
                  aria-label="Ukuran"
                  value={line.variantId || line.variant?.id || ''}
                  onChange={(event) => updateRow(line.key, { variantId: event.target.value })}
                  disabled={!line.product}
                  className="h-10 rounded-xl border border-[#e5e7eb] bg-white px-2 text-sm font-semibold outline-none focus:border-amber-300 disabled:bg-[#f3f1ec]"
                >
                  {(line.product?.variants || []).map((variant) => (
                    <option key={variant.id || variant.size} value={variant.id || variant.size}>{variant.size}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  step="1"
                  aria-label="Jumlah"
                  value={line.quantity}
                  onChange={(event) => updateRow(line.key, { quantity: event.target.value })}
                  className="h-10 rounded-xl border border-[#e5e7eb] px-2 text-sm font-semibold outline-none focus:border-amber-300"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#111827]">
                    {line.product ? formatPrice(line.unitPrice) : '—'}
                    {line.product && !line.overseasPriceSet ? (
                      <span className="ml-1 text-[10px] font-bold uppercase text-amber-700">domestik</span>
                    ) : null}
                  </span>
                  <Button
                    type="button" size="icon" variant="outline" aria-label="Hapus baris"
                    className="h-10 w-10 shrink-0 rounded-xl border-rose-200 bg-rose-50 text-rose-700"
                    onClick={() => removeRow(line.key)} disabled={lines.length <= 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {summary.withoutOverseasPrice.length ? (
            <p role="alert" className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              Belum punya harga luar negeri: {summary.withoutOverseasPrice.join(', ')}. Kutipannya memakai
              harga domestik — isi harga luar negerinya di Studio produk kalau itu bukan yang kamu mau.
            </p>
          ) : null}
        </section>

        <section className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
          <h2 className="text-sm font-bold text-[#111827]">Kutipan untuk pembeli</h2>
          <dl className="mt-3 grid gap-1.5 text-sm font-semibold text-[#111827]">
            <div className="flex justify-between gap-3"><dt className="text-[#6b7280]">Subtotal produk</dt><dd>{formatPrice(summary.subtotal)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[#6b7280]">Ongkir</dt><dd>{quote ? formatPrice(summary.shippingTotal) : 'belum ada tarif'}</dd></div>
            <div className="flex justify-between gap-3 border-t border-[#f3f4f6] pt-1.5 text-base font-bold"><dt>Total</dt><dd>{formatPrice(summary.total)}</dd></div>
          </dl>
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-2xl border border-[#e5e7eb] bg-[#fbfaf7] p-3 text-xs font-medium leading-relaxed text-[#374151]">
            {summary.message || 'Pilih produk dan jumlahnya untuk membuat ringkasan.'}
          </pre>
          <Button type="button" className="mt-3 h-11 w-full gap-2 rounded-2xl" onClick={copySummary} disabled={!summary.message}>
            <ClipboardCopy className="h-4 w-4" />Salin ringkasan
          </Button>
        </section>

        {/* Where an international sale becomes a row. The English shop has no checkout — the order was
            agreed on WhatsApp, so it is written down here, with the overseas price and the shipping
            quoted above. Marked as the English shop, which is what makes every later message to this
            buyer come out in English instead of Indonesian. */}
        <section className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <ReceiptText className="h-4 w-4" />Buat ordernya
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#6b7280]">
            Isi setelah pembeli setuju. Stok langsung dipotong seperti order biasa.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
              Nama pembeli
              <input
                type="text"
                value={buyerName}
                onChange={(event) => setBuyerName(event.target.value)}
                className="h-11 rounded-2xl border border-[#e5e7eb] px-3 text-sm font-semibold normal-case text-[#111827]"
                placeholder="Nama di WhatsApp"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
              Kontak
              <input
                type="text"
                value={buyerContact}
                onChange={(event) => setBuyerContact(event.target.value)}
                className="h-11 rounded-2xl border border-[#e5e7eb] px-3 text-sm font-semibold normal-case text-[#111827]"
                placeholder="+60… atau email"
              />
            </label>
          </div>

          <label className="mt-3 grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
            Alamat kirim
            <textarea
              rows={3}
              value={buyerAddress}
              onChange={(event) => setBuyerAddress(event.target.value)}
              className="rounded-2xl border border-[#e5e7eb] p-3 text-sm font-semibold normal-case text-[#111827]"
              placeholder="Alamat lengkap, termasuk negara dan kode pos"
            />
          </label>

          <label className="mt-3 grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
            Catatan (opsional)
            <input
              type="text"
              value={buyerNotes}
              onChange={(event) => setBuyerNotes(event.target.value)}
              className="h-11 rounded-2xl border border-[#e5e7eb] px-3 text-sm font-semibold normal-case text-[#111827]"
              placeholder="Permintaan khusus, tanggal, apa pun"
            />
          </label>

          {/* For anything the card cannot answer — Europe, or an order above six bottles. Without it such a
              buyer could be quoted by hand but never written down. */}
          {canQuoteLater ? (
            <label className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900">
              <input
                type="checkbox"
                checked={quoteShippingLater}
                onChange={(event) => setQuoteShippingLater(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                Ongkir dikutip menyusul. Ordernya dibuat tanpa ongkir, halaman bayarnya menahan nomor
                rekening sampai kamu isi angkanya, dan hitungan 24 jamnya tidak jalan selama menunggu.
              </span>
            </label>
          ) : null}

          {/* The charge itself, not an override. Both tables below are reference, and their "Pakai"
              buttons fill this field — nothing writes it on its own. */}
          <label className="mt-3 grid gap-1.5 text-xs font-bold uppercase text-[#6b7280]">
            Ongkir yang ditagih ke pembeli
              <LocalizedNumberInput
                value={manualShipping}
                onChange={setManualShipping}
                className="h-11 rounded-2xl border border-[#e5e7eb] px-3 text-sm font-semibold normal-case text-[#111827]"
                placeholder="0"
              />
          </label>

          <dl className="mt-3 grid gap-1.5 rounded-2xl bg-[#fbfaf7] p-3 text-sm font-semibold text-[#111827]">
            <div className="flex justify-between gap-3"><dt className="text-[#6b7280]">Produk</dt><dd>{formatPrice(draftOrder.orderData?.productsSubtotal || 0)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[#6b7280]">Ongkir</dt><dd>{formatPrice(shippingCharged)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-[#efece3] pt-1.5 text-base font-bold"><dt>Ditagih</dt><dd>{formatPrice(draftOrder.orderData?.subtotal || 0)}</dd></div>
          </dl>

          {draftOrder.warnings.length ? (
            <p className="mt-3 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Ditagih harga domestik: {draftOrder.warnings.join(', ')}. Ordernya tetap bisa dibuat — ini
                dicatat di catatan ordernya — tapi kalau bukan itu yang kamu mau, isi harga luar negerinya dulu.
              </span>
            </p>
          ) : null}

          <Button
            type="button"
            className="mt-3 h-11 w-full gap-2 rounded-2xl"
            onClick={createExportOrder}
            disabled={creating || !draftOrder.ok}
          >
            <ReceiptText className="h-4 w-4" />
            {creating ? 'Membuat order…' : 'Buat order (toko EN)'}
          </Button>
          {draftOrder.ok ? null : (
            <p className="mt-2 text-xs font-semibold text-[#6b7280]">{draftOrder.reason}</p>
          )}

          {createdOrder ? (
            <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold leading-relaxed text-emerald-900">
              Order <strong>{createdOrder.orderNumber}</strong> dibuat dan ditandai toko EN. Buka di daftar
              order untuk mengirim konfirmasinya — pesannya sudah berbahasa Inggris.
            </p>
          ) : null}
        </section>

        {/* THE TWO NUMBERS THAT ARE A DECISION, editable here because they are the only part of the rule
            Dekito sets. The carrier's sheet is not on this screen for the same reason the price
            of a stamp is not: it is transcribed, not decided. Saving writes one row and the storefront
            cart reads the same one, so the figure above and the figure a buyer sees move together. */}
        <section className="mt-4 rounded-2xl border border-editorial-charcoal/15 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-editorial-charcoal">
            Kebijakan ongkir ekspor
          </p>
          <p className="mt-1 text-xs text-[#6b7280]">
            Ongkir ke pembeli = biaya DHL zona termahal di wilayahnya, per jumlah botol (otomatis dari tabel
            DHL, jadi tidak nombok). Gratis mulai total parfum tertentu (0 = tidak pernah gratis). Keranjang
            toko memakai angka yang sama.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              ['freeFromUsd', 'Gratis ongkir mulai (US$)'],
              ['costRateIdr', 'Kurs biaya kurir (Rp/US$)'],
              ['maxQuotedBottles', 'Maks. botol dihitung otomatis (1–24)'],
            ].map(([field, label]) => (
              <label key={field} className="grid gap-1 text-xs font-semibold text-[#6b7280]">
                {label}
                <LocalizedNumberInput
                  value={shippingPolicy[field]}
                  onChange={(next) => setShippingPolicy((current) => ({ ...current, [field]: next }))}
                  className="h-11 rounded-xl border border-editorial-charcoal/15 bg-white px-3 text-sm font-bold text-editorial-charcoal"
                />
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-2xl bg-white gap-2"
              onClick={async () => {
                try {
                  const saved = await saveExportShippingPolicy(shippingPolicy);
                  setShippingPolicy(saved);
                  toast.success('Kebijakan ongkir ekspor tersimpan');
                } catch (error) {
                  toast.error(error?.message || 'Gagal menyimpan');
                }
              }}
            >
              <Save className="h-4 w-4" />
              Simpan kebijakan
            </Button>
            {/* The effect, not the setting: what one bottle to the United States costs the shop on top. */}
            <p className="text-xs font-semibold text-[#6b7280]">
              {(() => {
                const us = quoteInternationalShippingPrice({ countryCode: 'US', bottles: 1, policy: shippingPolicy });
                return us ? `Contoh: 1 botol ke Amerika — pembeli bayar ${formatShippingUsd(us.usd) || 'gratis'}, DHL ${formatShippingUsd(us.costUsd)}, Solivagant tanggung ${formatShippingUsd(us.supportUsd) || 'US$0'}` : '';
              })()}
            </p>
          </div>
        </section>

        {/* The published price comes first and the carrier cost sits under it: the buyer is quoted from the
            card, and the kilo rate only says what the parcel costs us. Reading them the other way round
            is how a shop quotes its own cost price. */}
        <section className="mt-4 rounded-2xl border border-editorial-charcoal/15 bg-[#fbfaf7] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-editorial-charcoal">
            Harga ongkir {SHIPPING_RATES_EFFECTIVE_YEAR} · ditagih ke pembeli
          </p>
          {priceCard?.usd ? (
            <>
              <p className="mt-1 text-3xl font-bold text-editorial-charcoal">{formatShippingUsd(priceCard.usd)}</p>
              <p className="mt-1 text-xs font-semibold text-[#6b7280]">
                {priceCard.regionLabel} · zona {priceCard.zone} · {priceCard.tierLabel} · {priceCard.bottles} botol · ≈ {formatPrice(priceCardIdr)}
                {' '}(kurs {USD_PRICE_RATE.toLocaleString('id-ID')}, {USD_PRICE_RATE_SET_ON})
              </p>
              {/* The arithmetic, in the open: a figure Dekito can check against the carrier's sheet is a
                  figure worth trusting the "Pakai" button with. */}
              <p className="mt-1 text-xs text-[#6b7280]">
                Ongkir per wilayah. Biaya kurir {formatShippingUsd(priceCard.costUsd)} ({formatPrice(priceCard.costIdr)}) — ditanggung SOLIVAGANT {formatShippingUsd(priceCard.supportUsd) || 'US$0'}
              </p>
              <Button type="button" variant="outline" className="mt-2 h-9 rounded-2xl bg-white text-xs" onClick={() => setManualShipping(priceCardIdr)}>
                Pakai {formatPrice(priceCardIdr)}
              </Button>
            </>
          ) : priceCard?.usd === 0 ? (
            // Free shipping is a price, not a missing one (30 Nov 2026): with the part SOLIVAGANT carries at or
            // above the DHL cost, this card used to say the country was not on the carrier's sheet.
            <>
              <p className="mt-1 text-3xl font-bold text-editorial-charcoal">Gratis</p>
              <p className="mt-1 text-xs font-semibold text-[#6b7280]">
                {[priceCard.regionLabel, `zona ${priceCard.zone}`, priceCard.tierLabel, `${priceCard.bottles} botol`].filter(Boolean).join(' · ')}
              </p>
              <p className="mt-1 text-xs text-[#6b7280]">
                {priceCard.costUsd
                  ? `Biaya kurir ${formatShippingUsd(priceCard.costUsd)} (${formatPrice(priceCard.costIdr)}) — seluruhnya ditanggung SOLIVAGANT (gratis ongkir mulai ${formatShippingUsd(shippingPolicy.freeFromUsd)}).`
                  : `Di atas ${shippingPolicy.maxQuotedBottles} botol biaya kurirnya dicek manual; pembeli tetap gratis ongkir (gratis mulai ${formatShippingUsd(shippingPolicy.freeFromUsd)}).`}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm font-semibold leading-relaxed text-[#6b7280]">
              {priceCard?.onRequest === 'bottles'
                ? `${priceCard.bottles} botol — di atas ${shippingPolicy.maxQuotedBottles} botol dikutip manual. Isi ongkirnya di bawah.`
                : 'Negara ini tidak ada di lembar zona kurir. Kutip manual, lalu isi ongkirnya di bawah.'}
            </p>
          )}
          {offCardSizes.length ? (
            <p className="mt-2 flex gap-2 text-xs font-semibold leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Harga ongkirnya dihitung untuk botol {SHIPPING_RATE_BOTTLE_SIZE_ML} ml. Di keranjang ini ada{' '}
                {offCardSizes.join(', ')} — jumlahnya tetap dihitung per botol, tapi cek dulu sebelum dikutip.
              </span>
            </p>
          ) : null}
        </section>

        {quote ? (
          <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">
              {destination?.name} · DHL zona {quote.zone} · ditagih {quote.chargeableKg} kg
            </p>
            <p className="mt-1 text-3xl font-bold text-emerald-950">{formatPrice(quote.total)}</p>
            {/* The COST, offered as a figure to charge only because Dekito sometimes decides to pass it
                through at cost. The card above is the price; this one is what the parcel costs us. */}
            <Button type="button" variant="outline" className="mt-2 h-9 rounded-2xl bg-white text-xs" onClick={() => setManualShipping(Math.round(quote.total))}>
              Pakai {formatPrice(quote.total)}
            </Button>
            {quote.odaFee ? (
              <p className="mt-1 text-xs font-semibold text-emerald-900">
                {formatPrice(quote.baseCost)} + ODA {formatPrice(quote.odaFee)}
              </p>
            ) : null}
            {quote.overThirtyKg ? (
              <p className="mt-1 text-xs font-semibold text-emerald-900">
                Di atas 30 kg — tarif flat per kg, dibulatkan ke {quote.chargeableKg} kg.
              </p>
            ) : null}
          </section>
        ) : (
          <section className="mt-4 rounded-2xl border border-dashed border-[#d8d5ca] bg-white p-4 text-sm font-semibold text-[#6b7280]">
            Negara ini tidak ada di daftar tujuan ekspor DHL. Kutip manual, lalu isi ongkirnya di bawah.
          </section>
        )}

        <section className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
          <h2 className="text-sm font-bold text-[#111827]">Kalau dikirim sekaligus</h2>
          <p className="mt-0.5 text-xs font-medium text-[#6b7280]">
            Ongkir per botol turun tajam dengan jumlah. Berguna saat menawar ke pembeli.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[320px] text-left text-sm">
              <thead>
                <tr className="text-[11px] font-bold uppercase text-[#6b7280]">
                  <th className="py-1.5">Jumlah</th>
                  <th className="py-1.5">Total ongkir</th>
                  <th className="py-1.5">Per botol</th>
                </tr>
              </thead>
              <tbody className="font-semibold text-[#111827]">
                {COMPARE_QUANTITIES.map((count) => {
                  // The same box rule, so this table cannot disagree with the panel above it.
                  const row = quoteExportShipping({
                    countryCode,
                    weightGram: exportParcelKg(count) * 1000,
                    outsideDeliveryArea,
                  });
                  if (!row?.total) return null;
                  return (
                    <tr key={count} className="border-t border-[#f3f4f6]">
                      <td className="py-1.5">{count} botol</td>
                      <td className="py-1.5">{formatPrice(row.total)}</td>
                      <td className="py-1.5">{formatPrice(row.total / count)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-4 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold leading-relaxed text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Belum termasuk pajak masuk di negara tujuan, yang ditagih ke penerima saat barang tiba.
            Juga belum termasuk biaya packing, dan jendela pengiriman premium. Untuk parfum, pastikan
            status Dangerous Good sudah dikonfirmasi ke kurir.
          </span>
        </section>
      </main>
    </Layout>
  );
};

export default ExportShippingCalculatorPage;
