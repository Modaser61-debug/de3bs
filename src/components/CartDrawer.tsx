import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EGYPT_GOVERNORATES, TEXT } from '../lib/i18n';
import { buildWhatsAppOrderUrl, formatMoney, openWhatsAppDestination, shouldShowPrice } from '../lib/storage';
import { SmartImage } from './SmartImage';

export const CartDrawer: React.FC = () => {
  const {
    data,
    lang,
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    addOrder,
    openTrackingFor,
    notify,
  } = useStore();
  const t = TEXT[lang];
  const { settings } = data;

  const [step, setStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('Cairo');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [lastOrderNum, setLastOrderNum] = useState('');
  const [lastOrderMsg, setLastOrderMsg] = useState('');
  const [lastMode, setLastMode] = useState<'group' | 'number'>('group');

  const enrichedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = data.products.find((p) => p.id === item.productId);
        if (!product) return null;
        const unitPrice = shouldShowPrice(product.price, settings.priceMode)
          ? (product.price as number)
          : null;
        return { item, product, unitPrice };
      })
      .filter(Boolean) as Array<{
      item: (typeof cart)[number];
      product: (typeof data.products)[number];
      unitPrice: number | null;
    }>;
  }, [cart, data.products, settings.priceMode]);

  const hasUnpricedItems = enrichedItems.some((e) => e.unitPrice === null);
  const pricedSubtotal = enrichedItems.reduce(
    (sum, e) => sum + (e.unitPrice ? e.unitPrice * e.item.quantity : 0),
    0
  );
  const allPriced = enrichedItems.length > 0 && !hasUnpricedItems;
  const freeShipThreshold = settings.freeShippingThreshold || 0;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - pricedSubtotal);

  if (!cartOpen) return null;

  const closeAll = () => {
    setCartOpen(false);
    setTimeout(() => {
      if (step === 'done') setStep('bag');
    }, 200);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (enrichedItems.length === 0) return;

    const orderItems = enrichedItems.map(({ item, product, unitPrice }) => ({
      productId: product.id,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unitPrice,
      image: product.images[0] || '',
    }));

    const order = addOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      governorate,
      address: address.trim(),
      notes: notes.trim(),
      items: orderItems,
      subtotal: allPriced ? pricedSubtotal : pricedSubtotal > 0 ? pricedSubtotal : null,
      hasUnpricedItems,
    });

    const lines = orderItems.map((it, idx) => {
      const pTxt =
        it.unitPrice !== null
          ? formatMoney(it.unitPrice * it.quantity, settings.currency)
          : lang === 'ar'
            ? 'السعر عند التأكيد'
            : 'TBD';
      return `${idx + 1}) ${lang === 'ar' ? it.nameAr : it.nameEn} | ${t.size}: ${it.size}${
        it.color ? ` | ${it.color}` : ''
      } | x${it.quantity} — ${pTxt}`;
    });

    const msg =
      lang === 'ar'
        ? `طلب جديد من موقع ${settings.brandName} 🛍️\nرقم الطلب: ${order.orderNumber}\n\nالمنتجات:\n${lines.join(
            '\n'
          )}\n\nالإجمالي: ${
            allPriced
              ? formatMoney(pricedSubtotal, settings.currency)
              : 'سيتم تحديده عند التأكيد'
          }\n\nبيانات العميل:\n• الاسم: ${customerName}\n• الهاتف: ${phone}\n• المحافظة: ${governorate}\n• العنوان: ${address}${
            notes ? `\n• ملاحظات: ${notes}` : ''
          }`
        : `New order from ${settings.brandName} 🛍️\nOrder #: ${order.orderNumber}\n\nItems:\n${lines.join(
            '\n'
          )}\n\nSubtotal: ${
            allPriced
              ? formatMoney(pricedSubtotal, settings.currency)
              : 'To be confirmed'
          }\n\nCustomer:\n• Name: ${customerName}\n• Phone: ${phone}\n• Governorate: ${governorate}\n• Address: ${address}${
            notes ? `\n• Notes: ${notes}` : ''
          }`;

    setLastOrderNum(order.orderNumber);
    setLastOrderMsg(msg);
    clearCart();
    setStep('done');
    openWhatsAppDestination(settings, msg).then((res) => {
      setLastMode(res.mode);
      if (res.mode === 'group' && res.copied) {
        notify(
          lang === 'ar'
            ? `تم حفظ الطلب #${order.orderNumber} ونسخ الرسالة! الصقها في جروب الواتساب`
            : `Order #${order.orderNumber} saved & copied! Paste it in the WhatsApp group`,
          'success'
        );
      } else {
        notify(`${t.orderSaved} ${order.orderNumber}`, 'success');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-fadeIn"
        onClick={closeAll}
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-md flex-col border-s border-[var(--border-strong)] bg-[var(--bg-page)] shadow-2xl ${
          lang === 'ar' ? 'animate-slideInEnd' : 'animate-slideInStart'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2 text-[var(--text-accent)]">
            <ShoppingBag className="h-5 w-5" />
            <h3 className="text-sm font-bold tracking-[0.16em] uppercase">
              {step === 'checkout' ? t.checkoutTitle : t.cart} ({enrichedItems.reduce((s, e) => s + e.item.quantity, 0)})
            </h3>
          </div>
          <button
            type="button"
            onClick={closeAll}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] hover:border-[var(--accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping progress when all priced */}
        {allPriced && freeShipThreshold > 0 && step === 'bag' && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 space-y-1.5">
            <p className="text-[11px] font-medium text-[var(--text-accent)]">
              {remainingForFreeShip === 0
                ? t.freeShippingUnlocked
                : `${t.freeShippingAway}: ${formatMoney(remainingForFreeShip, settings.currency)}`}
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${Math.min(100, (pricedSubtotal / freeShipThreshold) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === 'done' ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center py-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-accent)]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h4 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {lang === 'ar' ? 'تم استلام طلبك بنجاح!' : 'Order Confirmed!'}
              </h4>
              <p className="font-mono text-xs text-[var(--text-accent)]">#{lastOrderNum}</p>
              <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                {lastMode === 'group'
                  ? lang === 'ar'
                    ? 'تم إرسال إشعار فوري للأدمن ونسخ تفاصيل طلبك للحافظة. افتح جروب الواتساب واعمل Paste وإرسال عشان نأكدلك الحجز!'
                    : 'Admin notified live and order copied to clipboard. Paste it in the WhatsApp group to confirm!'
                  : lang === 'ar'
                    ? 'تم تسجيل طلبك في لوحة الإدارة وفتح محادثة واتساب لتأكيد التوصيل والسعر النهائي.'
                    : 'Your order has been logged and WhatsApp opened to finalize delivery details.'}
              </p>
              {lastOrderMsg && (
                <div className="flex w-full flex-col gap-2">
                  <a
                    href={buildWhatsAppOrderUrl(settings.whatsappNumber || '201090063687', lastOrderMsg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] px-5 py-3 text-xs font-bold text-[#050505] hover:brightness-105"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{lang === 'ar' ? 'فتح واتساب وإرسال الطلب' : 'Open WhatsApp & Send Order'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(lastOrderMsg);
                      notify(lang === 'ar' ? 'تم نسخ نص الطلب!' : 'Order text copied!', 'success');
                    }}
                    className="rounded-full border border-[var(--border-strong)] px-5 py-2 text-xs font-semibold text-[var(--text-accent)] hover:bg-[var(--bg-elevated)]"
                  >
                    {lang === 'ar' ? 'نسخ رسالة الطلب مرة أخرى' : 'Copy order message again'}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const num = lastOrderNum;
                  closeAll();
                  openTrackingFor(num);
                }}
                className="rounded-full border border-[#b8c8dc]/50 bg-[#141820] px-5 py-2.5 text-xs font-bold text-[#dce8f7] hover:border-[#e5c35b]"
              >
                {lang === 'ar' ? 'تتبع حالة طلبك الآن' : 'Track Your Order Now'}
              </button>
              <button
                type="button"
                onClick={closeAll}
                className="mt-2 rounded-full bg-[var(--btn-primary-bg)] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[var(--btn-primary-text)]"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : enrichedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center py-16">
              <ShoppingBag className="h-12 w-12 text-[var(--text-secondary)] opacity-35" />
              <p className="text-sm text-[var(--text-secondary)]">{t.cartEmpty}</p>
              <button
                type="button"
                onClick={closeAll}
                className="rounded-full border border-[var(--accent)] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-accent)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)]"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-3">
              {enrichedItems.map(({ item, product, unitPrice }) => (
                <div
                  key={item.key}
                  className="flex gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3"
                >
                  <SmartImage
                    srcRef={product.images[0]}
                    alt={lang === 'ar' ? product.nameAr : product.nameEn}
                    className="h-20 w-20 shrink-0 rounded-lg bg-[#070707] object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                          {lang === 'ar' ? product.nameAr : product.nameEn}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                          {t.size}: <span className="text-[var(--text-accent)]">{item.size}</span>
                          {item.color ? ` • ${item.color}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label="Remove item"
                        className="p-1 text-[var(--text-secondary)] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center text-[var(--text-primary)]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[22px] text-center font-mono text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center text-[var(--text-primary)]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {unitPrice !== null ? (
                        <span className="font-mono text-xs font-bold text-[var(--text-accent)]">
                          {formatMoney(unitPrice * item.quantity, settings.currency)}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {t.priceOnRequest}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="de3bs-checkout-form" onSubmit={handleSubmitOrder} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t.fullName} *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t.phone} *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t.governorate} *
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {EGYPT_GOVERNORATES.map((g) => (
                    <option key={g.en} value={lang === 'ar' ? g.ar : g.en}>
                      {lang === 'ar' ? g.ar : g.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t.address} *
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {t.notes}
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {step !== 'done' && enrichedItems.length > 0 && (
          <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider uppercase text-[var(--text-secondary)]">
                {t.subtotal}
              </span>
              <span className="font-mono text-sm font-bold text-[var(--text-accent)]">
                {allPriced
                  ? formatMoney(pricedSubtotal, settings.currency)
                  : t.subtotalTbd}
              </span>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] py-3.5 text-xs font-bold tracking-[0.14em] uppercase text-[var(--btn-primary-text)] transition hover:opacity-92"
              >
                {t.checkoutTitle}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="submit"
                  form="de3bs-checkout-form"
                  className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] py-3.5 text-xs font-bold tracking-[0.08em] text-[#050505] transition hover:brightness-105"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t.confirmAndWhatsApp}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="w-full py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {lang === 'ar' ? 'الرجوع للسلة' : 'Back to bag'}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
