import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import {
  calcDiscountPercent,
  formatMoney,
  getDeliveryWindow,
  openWhatsAppDestination,
  shouldShowPrice,
} from '../lib/storage';
import { SmartImage } from './SmartImage';

export const ProductDetailModal: React.FC = () => {
  const {
    data,
    lang,
    activeProductId,
    setActiveProductId,
    addToCart,
    setCartOpen,
    notify,
  } = useStore();
  const t = TEXT[lang];

  const product = data.products.find((p) => p.id === activeProductId);

  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [openAcc, setOpenAcc] = useState<'desc' | 'size' | 'warranty' | ''>('desc');

  useEffect(() => {
    if (product) {
      setImgIdx(0);
      setSize(product.sizes[0] || 'OS');
      setColor(product.colors[0]?.nameEn || '');
      setQty(1);
      setOpenAcc('desc');
    }
  }, [product?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProductId(null);
    };
    if (product) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, setActiveProductId]);

  if (!product) return null;

  const { settings } = data;
  const showPrice = shouldShowPrice(product.price, settings.priceMode);
  const discount = showPrice ? calcDiscountPercent(product.price, product.compareAtPrice) : 0;
  const isSoldOut = product.stockStatus === 'sold_out';
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const subTitle = lang === 'ar' ? product.nameEn : product.nameAr;
  const description = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const images = product.images.length > 0 ? product.images : [''];
  const deliveryWindow = getDeliveryWindow(
    settings.deliveryMinDays,
    settings.deliveryMaxDays,
    lang
  );
  const isFootwear = product.sizes.some((s) => /^\d{2}/.test(s));

  const handleAdd = (openCartAfter = false) => {
    if (isSoldOut) return;
    if (product.sizes.length > 0 && !size) {
      notify(t.chooseSizeFirst, 'error');
      return;
    }
    addToCart(product.id, size || 'OS', color, qty);
    if (openCartAfter) {
      setActiveProductId(null);
      setCartOpen(true);
    }
  };

  const handleWhatsAppDirect = () => {
    const priceLine = showPrice
      ? `${formatMoney((product.price as number) * qty, settings.currency)}`
      : lang === 'ar'
        ? 'السعر يُحدد عند التأكيد'
        : 'Price on confirmation';
    const msg =
      lang === 'ar'
        ? `أهلاً ${settings.brandName} 👋\nعاوز أستفسر/أطلب:\n• المنتج: ${product.nameAr} (${product.nameEn})\n• المقاس: ${size || '-'}\n${color ? `• اللون: ${color}\n` : ''}• الكمية: ${qty}\n• السعر: ${priceLine}`
        : `Hello ${settings.brandName} 👋\nI'd like to inquire/order:\n• Item: ${product.nameEn}\n• Size: ${size || '-'}\n${color ? `• Color: ${color}\n` : ''}• Qty: ${qty}\n• Price: ${priceLine}`;
    openWhatsAppDestination(settings, msg).then((res) => {
      if (res.mode === 'group' && res.copied) {
        notify(
          lang === 'ar'
            ? 'تم نسخ تفاصيل المنتج! الصقها في جروب الواتساب لتأكيد الحجز'
            : 'Details copied! Paste in WhatsApp group',
          'success'
        );
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4 animate-fadeIn"
      onClick={() => setActiveProductId(null)}
    >
      <div
        className="relative max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-t-2xl border border-[var(--border-strong)] bg-[var(--bg-page)] shadow-2xl sm:rounded-2xl animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setActiveProductId(null)}
          aria-label="Close"
          className="sticky top-3 z-20 float-end me-3 mt-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 text-[var(--text-accent)] backdrop-blur-sm transition hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="clear-both -mt-12 grid grid-cols-1 md:grid-cols-2">
          {/* Left/Start: Gallery with dots & arrows */}
          <div className="relative flex flex-col bg-[#070707]">
            <div className="relative aspect-square w-full overflow-hidden">
              <SmartImage
                srcRef={images[imgIdx]}
                alt={title}
                className="h-full w-full object-cover"
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setImgIdx((i) => (i - 1 + images.length) % images.length)}
                    className="absolute start-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-black/60 text-[#e5c35b] backdrop-blur-sm"
                  >
                    {lang === 'ar' ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIdx((i) => (i + 1) % images.length)}
                    className="absolute end-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-black/60 text-[#e5c35b] backdrop-blur-sm"
                  >
                    {lang === 'ar' ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                </>
              )}

              {/* Dots */}
              {images.length > 1 && (
                <div className="absolute inset-x-0 bottom-3 flex justify-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 backdrop-blur-sm">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImgIdx(i)}
                        className={`h-2 rounded-full transition-all ${
                          i === imgIdx ? 'w-6 bg-[#f7d825]' : 'w-2 bg-white/70 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                {images.map((im, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      i === imgIdx ? 'border-[var(--accent)]' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <SmartImage srcRef={im} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right/End: Details */}
          <div className="flex flex-col gap-5 p-5 sm:p-8">
            <div className="space-y-2 pt-2 md:pt-6">
              <div className="flex flex-wrap items-center gap-2">
                {product.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pill-sale-bg)] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--pill-sale-text)]">
                    <Sparkles className="h-3 w-3" />
                    {product.badge === 'PREMIUM'
                      ? t.premium
                      : product.badge === 'LIMITED'
                        ? t.limited
                        : product.badge === 'NEW'
                          ? t.new
                          : t.sale}
                  </span>
                )}
                <span className="font-mono text-[10px] tracking-widest uppercase text-[var(--text-secondary)]">
                  SKU: {product.sku}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {title}
              </h2>
              <p className="font-mono text-xs tracking-[0.16em] uppercase text-[var(--text-secondary)]">
                {subTitle}
              </p>

              {/* Price area */}
              {showPrice ? (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="font-mono text-xl font-bold text-[var(--text-accent)]">
                    {formatMoney(product.price as number, settings.currency)}
                  </span>
                  {product.compareAtPrice && product.compareAtPrice > (product.price as number) && (
                    <>
                      <span className="font-mono text-sm text-[var(--text-secondary)] line-through">
                        {formatMoney(product.compareAtPrice, settings.currency)}
                      </span>
                      <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--accent-ink)]">
                        {t.save} {formatMoney(product.compareAtPrice - (product.price as number), settings.currency)} (-{discount}%)
                      </span>
                    </>
                  )}
                </div>
              ) : settings.priceMode === 'on_request' ? (
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1 text-xs font-semibold text-[var(--text-accent)]">
                  {t.priceOnRequest}
                </p>
              ) : (
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.comingSoonPrice}
                </p>
              )}
            </div>

            {/* Color selector */}
            {product.colors.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wider uppercase text-[var(--text-secondary)]">
                  {t.color}: <span className="text-[var(--text-primary)]">{color || product.colors[0].nameEn}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => {
                    const active = color === c.nameEn;
                    return (
                      <button
                        key={c.nameEn}
                        type="button"
                        onClick={() => setColor(c.nameEn)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selector pills (Video 2 Scarpiera style) */}
            {product.sizes.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold tracking-[0.14em] uppercase text-[var(--text-primary)]">
                    {t.size}: <span className="text-[var(--text-accent)] font-mono">{size}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpenAcc(openAcc === 'size' ? '' : 'size')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-accent)] hover:underline"
                  >
                    <Ruler className="h-3 w-3" />
                    <span>{t.sizeGuide}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => {
                    const active = size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`min-w-[44px] rounded-lg border px-3 py-2 font-mono text-xs font-bold transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] shadow-sm'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Qty + CTAs */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="flex items-center overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 items-center justify-center text-[var(--text-primary)] hover:text-[var(--text-accent)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[32px] text-center font-mono text-sm font-bold text-[var(--text-primary)]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    className="flex h-11 w-10 items-center justify-center text-[var(--text-primary)] hover:text-[var(--text-accent)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={() => handleAdd(false)}
                  className={`btn-shimmer flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3.5 text-xs sm:text-sm font-bold tracking-[0.1em] uppercase transition ${
                    isSoldOut
                      ? 'cursor-not-allowed bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      : 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-92'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {isSoldOut
                      ? t.soldOut
                      : showPrice
                        ? `${t.addToCart} • ${formatMoney((product.price as number) * qty, settings.currency)}`
                        : t.reserveNow}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {!isSoldOut && (
                  <button
                    type="button"
                    onClick={() => handleAdd(true)}
                    className="flex items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-transparent px-4 py-3 text-xs font-bold tracking-[0.12em] uppercase text-[var(--text-accent)] transition hover:bg-[var(--bg-elevated)]"
                  >
                    {t.buyNow}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleWhatsAppDirect}
                  className={`flex items-center justify-center gap-2 rounded-full border border-[#25d366]/60 bg-[#25d366]/10 px-4 py-3 text-xs font-bold tracking-[0.06em] text-[#4be384] transition hover:bg-[#25d366] hover:text-[#050505] ${
                    isSoldOut ? 'sm:col-span-2' : ''
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t.orderWhatsApp}</span>
                </button>
              </div>

              <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)] pt-1">
                <Truck className="h-4 w-4 shrink-0 text-[var(--text-accent)]" />
                <span>
                  {t.orderBetween}{' '}
                  <strong className="text-[var(--text-primary)]">{deliveryWindow}</strong>
                </span>
              </p>
            </div>

            {/* Accordions: Description, Size Guide, Guarantee Certificate */}
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {/* Description */}
              <div>
                <button
                  type="button"
                  onClick={() => setOpenAcc(openAcc === 'desc' ? '' : 'desc')}
                  className="flex w-full items-center justify-between py-3.5 text-xs font-bold tracking-[0.14em] uppercase text-[var(--text-primary)]"
                >
                  <span>{t.description}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--text-accent)] transition-transform ${
                      openAcc === 'desc' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAcc === 'desc' && (
                  <p className="pb-4 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                    {description}
                  </p>
                )}
              </div>

              {/* Size Guide */}
              <div>
                <button
                  type="button"
                  onClick={() => setOpenAcc(openAcc === 'size' ? '' : 'size')}
                  className="flex w-full items-center justify-between py-3.5 text-xs font-bold tracking-[0.14em] uppercase text-[var(--text-primary)]"
                >
                  <span>{t.sizeGuide}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--text-accent)] transition-transform ${
                      openAcc === 'size' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAcc === 'size' && (
                  <div className="pb-4 overflow-x-auto">
                    {isFootwear ? (
                      <table className="w-full text-center font-mono text-[11px] border border-[var(--border-subtle)]">
                        <thead className="bg-[var(--bg-surface)] text-[var(--text-accent)]">
                          <tr>
                            <th className="p-2 border border-[var(--border-subtle)]">EU</th>
                            <th className="p-2 border border-[var(--border-subtle)]">CM</th>
                          </tr>
                        </thead>
                        <tbody className="text-[var(--text-secondary)]">
                          {[
                            ['37', '23.5'],
                            ['38', '24.5'],
                            ['39', '25.0'],
                            ['40', '26.0'],
                            ['41', '26.5'],
                            ['42', '27.0'],
                            ['43', '28.0'],
                            ['44', '28.5'],
                            ['45', '29.5'],
                          ].map(([eu, cm]) => (
                            <tr key={eu}>
                              <td className="p-1.5 border border-[var(--border-subtle)]">{eu}</td>
                              <td className="p-1.5 border border-[var(--border-subtle)]">{cm}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <table className="w-full text-center font-mono text-[11px] border border-[var(--border-subtle)]">
                        <thead className="bg-[var(--bg-surface)] text-[var(--text-accent)]">
                          <tr>
                            <th className="p-2 border border-[var(--border-subtle)]">SIZE</th>
                            <th className="p-2 border border-[var(--border-subtle)]">CHEST (CM)</th>
                            <th className="p-2 border border-[var(--border-subtle)]">LENGTH (CM)</th>
                          </tr>
                        </thead>
                        <tbody className="text-[var(--text-secondary)]">
                          {[
                            ['S', '58', '66'],
                            ['M', '60', '68'],
                            ['L', '62', '70'],
                            ['XL', '64', '72'],
                            ['XXL', '66', '74'],
                          ].map(([sz, ch, len]) => (
                            <tr key={sz}>
                              <td className="p-1.5 border border-[var(--border-subtle)]">{sz}</td>
                              <td className="p-1.5 border border-[var(--border-subtle)]">{ch}</td>
                              <td className="p-1.5 border border-[var(--border-subtle)]">{len}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Guarantee Certificate card (directly inspired by Video 2 Scarpiera Arabic warranty card!) */}
            {product.hasWarranty && (
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 space-y-2">
                <div className="flex items-center gap-2 text-[var(--text-accent)]">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <h4 className="text-sm font-bold">
                    {lang === 'ar' ? settings.warrantyTitleAr : settings.warrantyTitleEn}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {lang === 'ar' ? settings.warrantyBodyAr : settings.warrantyBodyEn}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
