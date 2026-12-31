import React, { useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Clock,
  MessageCircle,
  PackageCheck,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizePhoneDigits, openWhatsAppDestination } from '../lib/storage';
import type { Order, OrderStatus } from '../types';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { ar: string; en: string; descAr: string; descEn: string; cls: string; step: number }
> = {
  pending: {
    ar: 'قيد المراجعة',
    en: 'Pending Review',
    descAr: 'تم استلام طلبك وجاري مراجعته وتأكيد الحجز.',
    descEn: 'Your order was received and is awaiting confirmation.',
    cls: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/35',
    step: 0,
  },
  confirmed: {
    ar: 'تم التأكيد',
    en: 'Confirmed',
    descAr: 'تم تأكيد حجز طلبك بنجاح.',
    descEn: 'Your booking has been confirmed.',
    cls: 'bg-sky-500/20 text-sky-300 border-sky-500/35',
    step: 1,
  },
  packing: {
    ar: 'جاري التغليف والتجهيز',
    en: 'Packing',
    descAr: 'فريق De3bs يقوم بفحص وتغليف طلبك بعناية.',
    descEn: 'Our team is carefully inspecting and packing your order.',
    cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35',
    step: 2,
  },
  shipped: {
    ar: 'تم الشحن',
    en: 'Shipped',
    descAr: 'تم تسليم طلبك لشركة الشحن.',
    descEn: 'Handed over to the courier.',
    cls: 'bg-purple-500/20 text-purple-300 border-purple-500/35',
    step: 3,
  },
  out_for_delivery: {
    ar: 'في الطريق إليك',
    en: 'Out for Delivery',
    descAr: 'المندوب في طريقه لتسليم طلبك اليوم.',
    descEn: 'Courier is on the way to deliver today.',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-500/35',
    step: 4,
  },
  delivered: {
    ar: 'تم التسليم',
    en: 'Delivered',
    descAr: 'تم تسليم الطلب بنجاح. شكراً لاختيارك De3bs!',
    descEn: 'Delivered successfully. Thank you for choosing De3bs!',
    cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
    step: 5,
  },
  cancelled: {
    ar: 'ملغي',
    en: 'Cancelled',
    descAr: 'تم إلغاء هذا الطلب. تواصل معنا لأي استفسار.',
    descEn: 'This order was cancelled. Reach out for assistance.',
    cls: 'bg-red-500/20 text-red-300 border-red-500/35',
    step: -1,
  },
};

const TIMELINE_STEPS: Array<{ status: OrderStatus; icon: typeof Clock }> = [
  { status: 'pending', icon: Clock },
  { status: 'confirmed', icon: CheckCircle2 },
  { status: 'packing', icon: Box },
  { status: 'shipped', icon: Truck },
  { status: 'out_for_delivery', icon: Truck },
  { status: 'delivered', icon: PackageCheck },
];

export const OrderTrackingModal: React.FC = () => {
  const { data, lang, trackingOpen, setTrackingOpen, trackingInitialQuery, trackOrderRemote } =
    useStore();
  const isAr = lang === 'ar';
  const [query, setQuery] = useState(trackingInitialQuery || '');
  const [submittedQuery, setSubmittedQuery] = useState(trackingInitialQuery || '');
  const [remoteResults, setRemoteResults] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);

  const runSearch = async (rawQ: string) => {
    const clean = rawQ.trim();
    setSubmittedQuery(clean);
    if (!clean) {
      setRemoteResults(null);
      return;
    }
    setLoading(true);
    try {
      const rows = await trackOrderRemote(clean);
      setRemoteResults(rows);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (trackingOpen && trackingInitialQuery) {
      setQuery(trackingInitialQuery);
      runSearch(trackingInitialQuery);
    }
  }, [trackingOpen, trackingInitialQuery]);

  const localMatches = useMemo<Order[]>(() => {
    const q = submittedQuery.trim();
    if (!q) return [];
    const upper = q.replace(/^#/, '').toUpperCase();
    const digits = normalizePhoneDigits(q);
    return data.orders.filter((o) => {
      if (o.orderNumber.toUpperCase() === upper) return true;
      if (digits.length >= 8 && normalizePhoneDigits(o.phone) === digits) return true;
      if (o.trackingCode && o.trackingCode.toUpperCase() === upper) return true;
      return false;
    });
  }, [submittedQuery, data.orders]);

  const matchedOrders = remoteResults !== null && remoteResults.length > 0 ? remoteResults : localMatches;

  if (!trackingOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 backdrop-blur-md animate-fadeIn"
      style={{ backgroundColor: 'rgba(5, 5, 6, 0.9)' }}
      onClick={() => setTrackingOpen(false)}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#b8c8dc]/40 text-[var(--text-primary)] shadow-2xl animate-slideUp"
        style={{ backgroundColor: '#0b0c0e' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 text-[#dce8f7]">
            <Truck className="h-5 w-5 text-[#e5c35b]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                {isAr ? 'تتبع طلبك لحظة بلحظة' : 'Live Order Tracking'}
              </h3>
              <p className="text-[11px] text-[#a8a293]">
                {isAr
                  ? 'أدخل رقم الطلب أو رقم الموبايل لمعرفة حالة الشحن والتوصيل'
                  : 'Enter your order number or phone to check live shipping status'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTrackingOpen(false)}
            aria-label="Close tracking"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#dce8f7] hover:border-[#e5c35b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="border-b border-white/10 bg-[#101216] p-4 sm:p-5"
        >
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a8a293]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                dir="ltr"
                placeholder={isAr ? 'D3B-123456 أو 010XXXXXXXX' : 'D3B-123456 or 010XXXXXXXX'}
                className="w-full rounded-full border border-[#b8c8dc]/30 bg-[#07080a] py-3 ps-10 pe-4 font-mono text-xs sm:text-sm text-white placeholder:text-[#7c8089] focus:border-[#e5c35b] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#090d14] transition hover:brightness-110"
            >
              {isAr ? 'تتبع الطلب' : 'Track'}
            </button>
          </div>
        </form>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading ? (
            <div className="py-12 text-center text-xs text-[#dce8f7]">
              {isAr ? 'جاري البحث في قاعدة البيانات...' : 'Searching live orders...'}
            </div>
          ) : !submittedQuery.trim() ? (
            <div className="py-10 text-center space-y-3">
              <Truck className="mx-auto h-10 w-10 text-[#b8c8dc]/35" />
              <p className="text-xs sm:text-sm text-[#a8a293]">
                {isAr
                  ? 'اكتب رقم الطلب (مثل D3B-452819) أو رقم الموبايل المسجل به الطلب.'
                  : 'Enter your order reference (e.g. D3B-452819) or phone number.'}
              </p>
            </div>
          ) : matchedOrders.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121318] p-6 text-center space-y-3">
              <XCircle className="mx-auto h-9 w-9 text-[#e5c35b]/70" />
              <p className="text-sm font-bold text-white">
                {isAr ? 'لم يتم العثور على طلب بهذه البيانات' : 'No matching order found'}
              </p>
              <p className="text-xs text-[#a8a293]">
                {isAr
                  ? 'تأكد من كتابة رقم الطلب أو الموبايل بشكل صحيح، أو تواصل معنا مباشرة على الواتساب وسنوافيك بحالة طلبك فوراً.'
                  : 'Double-check your order # or phone, or message us on WhatsApp for an instant status update.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  openWhatsAppDestination(
                    data.settings,
                    isAr
                      ? `أهلاً ${data.settings.brandName} 👋 عاوز أتابع حالة طلبي: ${submittedQuery}`
                      : `Hello ${data.settings.brandName} 👋 I want to check status of my order: ${submittedQuery}`
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#25d366] px-5 py-2.5 text-xs font-bold text-[#050505]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{isAr ? 'اسأل عن طلبك على واتساب' : 'Ask on WhatsApp'}</span>
              </button>
            </div>
          ) : (
            matchedOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
              const isCancelled = order.status === 'cancelled';

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-[#b8c8dc]/25 bg-[#111317] p-4 sm:p-5 space-y-5"
                >
                  {/* Order Top Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <p className="font-mono text-sm sm:text-base font-bold text-[#e5c35b]">
                        #{order.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#a8a293]">
                        {order.customerName} • {order.governorate}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold ${meta.cls}`}
                    >
                      {isAr ? meta.ar : meta.en}
                    </span>
                  </div>

                  {/* Admin custom tracking note */}
                  {(order.trackingNote || order.trackingCode) && (
                    <div className="rounded-xl border border-[#e5c35b]/30 bg-[#17150e] p-3.5 space-y-1 text-xs">
                      {order.trackingCode && (
                        <p className="font-mono text-[#f5dc82]">
                          {isAr ? 'رقم بوليصة الشحن:' : 'Tracking Code:'}{' '}
                          <strong dir="ltr">{order.trackingCode}</strong>
                        </p>
                      )}
                      {order.trackingNote && (
                        <p className="text-[#ece6d5] leading-relaxed">{order.trackingNote}</p>
                      )}
                    </div>
                  )}

                  {/* Stepper Timeline */}
                  {isCancelled ? (
                    <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-200">
                      <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                      <p>{isAr ? meta.descAr : meta.descEn}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {TIMELINE_STEPS.map(({ status, icon: Icon }) => {
                        const sMeta = ORDER_STATUS_META[status];
                        const reached = meta.step >= sMeta.step;
                        const current = order.status === status;
                        return (
                          <div
                            key={status}
                            className={`flex items-center gap-2 rounded-xl border p-2.5 text-[11px] transition ${
                              current
                                ? 'border-[#e5c35b] bg-[#e5c35b]/15 text-[#f7e29c] font-bold'
                                : reached
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/10 bg-[#0b0c0e] text-[#7a7d85]'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="leading-tight">{isAr ? sMeta.ar : sMeta.en}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items summary */}
                  <div className="rounded-xl bg-[#0a0b0d] p-3 space-y-1.5 text-xs">
                    {order.items.map((it, i) => (
                      <div key={i} className="flex justify-between gap-2 text-[#d6d1c4]">
                        <span>
                          {isAr ? it.nameAr : it.nameEn} ({it.size}) ×{it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Status History Log */}
                  {order.statusHistory && order.statusHistory.length > 0 && (
                    <div className="space-y-2 border-t border-white/10 pt-3">
                      <p className="text-[11px] font-bold text-[#a8a293]">
                        {isAr ? 'سجل تحديثات الطلب' : 'Status History'}
                      </p>
                      <div className="space-y-1.5">
                        {order.statusHistory.map((ev, idx) => {
                          const em = ORDER_STATUS_META[ev.status] || ORDER_STATUS_META.pending;
                          return (
                            <div
                              key={idx}
                              className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c7c1b2]"
                            >
                              <span>
                                <strong className="text-white">{isAr ? em.ar : em.en}</strong>
                                {ev.note ? ` — ${ev.note}` : ''}
                              </span>
                              <span className="font-mono text-[10px] text-[#8d919a]">
                                {new Date(ev.at).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
