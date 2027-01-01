import React, { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { calcDiscountPercent, formatMoney, shouldShowPrice } from '../lib/storage';
import type { Product } from '../types';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const { data, lang, addToCart, setActiveProductId } = useStore();
  const t = TEXT[lang];
  const { priceMode, currency } = data.settings;

  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0] || 'OS');
  const [sizeHighlight, setSizeHighlight] = useState(false);

  const isSoldOut = product.stockStatus === 'sold_out';
  const showPrice = shouldShowPrice(product.price, priceMode);
  const discount = showPrice ? calcDiscountPercent(product.price, product.compareAtPrice) : 0;
  const ribbon = lang === 'ar' ? product.promoRibbonAr : product.promoRibbonEn;
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const secondaryTitle = lang === 'ar' ? product.nameEn : product.nameAr;

  const badgeLabel = (() => {
    if (isSoldOut) return t.soldOut;
    if (discount > 0 || product.badge === 'SALE') return discount > 0 ? `-${discount}%` : t.sale;
    if (product.badge === 'NEW') return t.new;
    if (product.badge === 'LIMITED') return t.limited;
    if (product.badge === 'PREMIUM') return t.premium;
    return '';
  })();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSoldOut) return;
    const chosen = selectedSize || product.sizes[0] || 'OS';
    addToCart(product.id, chosen, product.colors[0]?.nameEn || '', 1);
    setSizeHighlight(true);
    window.setTimeout(() => setSizeHighlight(false), 600);
  };

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-all duration-300 hover:border-[var(--border-strong)]"
      style={{ boxShadow: 'var(--card-shadow)' }}
    >
      {/* Image stage */}
      <button
        type="button"
        onClick={() => setActiveProductId(product.id)}
        className="relative aspect-square w-full overflow-hidden bg-[#111113] text-start focus:outline-none"
      >
        <SmartImage
          srcRef={product.images[0]}
          alt={title}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            isSoldOut ? 'opacity-55 grayscale-[30%]' : ''
          }`}
        />

        {/* Subtle corner pill badge (Video 1 + Video 2 inspired) */}
        {badgeLabel && (
          <span
            className={`absolute top-2.5 end-2.5 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] uppercase shadow-md ${
              isSoldOut
                ? 'bg-[var(--pill-soldout-bg)] text-[var(--pill-soldout-text)]'
                : 'bg-[var(--pill-sale-bg)] text-[var(--pill-sale-text)]'
            }`}
          >
            {product.badge === 'PREMIUM' && !isSoldOut && <Sparkles className="h-2.5 w-2.5" />}
            {badgeLabel}
          </span>
        )}

        {/* Quick hover/tap add button */}
        {!isSoldOut && (
          <span
            role="button"
            tabIndex={0}
            onClick={handleQuickAdd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleQuickAdd(e as unknown as React.MouseEvent);
            }}
            title={t.quickAdd}
            className={`absolute bottom-2.5 start-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--accent)] bg-[#050505]/85 text-[#f5dc82] backdrop-blur-sm transition-all hover:bg-[var(--accent)] hover:text-[#050505] sm:opacity-0 sm:group-hover:opacity-100 ${
              sizeHighlight ? 'scale-110 bg-[var(--accent-bright)] text-[#050505] opacity-100' : ''
            }`}
          >
            <Plus className="h-4 w-4" />
          </span>
        )}

        {/* Color count indicator pill when product has multiple colors */}
        {!compact && product.colors.length > 1 && (
          <span className="absolute bottom-2.5 end-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#050505]/80 px-2 py-0.5 backdrop-blur-sm">
            {product.colors.slice(0, 4).map((c) => (
              <span
                key={c.nameEn}
                className="h-2.5 w-2.5 rounded-full border border-white/30"
                style={{ backgroundColor: c.hex }}
              />
            ))}
            {product.colors.length > 4 && (
              <span className="font-mono text-[9px] text-[#dce8f7]" dir="ltr">
                +{product.colors.length - 4}
              </span>
            )}
          </span>
        )}
      </button>

      {/* Optional promo ribbon strip (directly inspired by Video 2 Scarpiera!) */}
      {!compact && ribbon && (
        <div className="border-y border-[var(--border-subtle)] bg-[var(--ribbon-bg)] px-2.5 py-1.5 text-center">
          <p className="truncate text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--ribbon-text)]">
            {ribbon}
          </p>
        </div>
      )}

      {/* Content */}
      <div className="flex flex-1 flex-col items-center justify-between gap-2.5 p-3 text-center sm:p-4">
        <button
          type="button"
          onClick={() => setActiveProductId(product.id)}
          className="space-y-1 focus:outline-none"
        >
          <h3 className="text-xs sm:text-sm font-semibold tracking-[0.04em] text-[var(--text-primary)] transition group-hover:text-[var(--text-accent)] line-clamp-1">
            {title}
          </h3>
          {!compact && (
            <p className="font-mono text-[9px] sm:text-[10px] tracking-[0.14em] uppercase text-[var(--text-secondary)] line-clamp-1">
              {secondaryTitle}
            </p>
          )}
        </button>

        {/* Smart price slot — bold gold monospace display matching the reference layout */}
        {showPrice ? (
          <div className="flex flex-col items-center justify-center gap-0.5 py-0.5" dir="ltr">
            <span className="font-mono text-sm sm:text-[15px] font-bold tracking-[0.14em] text-[#e9c85d]">
              {formatMoney(product.price as number, currency)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > (product.price as number) && (
              <span className="font-mono text-[11px] tracking-[0.1em] text-[var(--text-secondary)] line-through opacity-75">
                {formatMoney(product.compareAtPrice, currency)}
              </span>
            )}
          </div>
        ) : priceMode === 'on_request' ? (
          <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[10px] font-medium tracking-wider text-[var(--text-accent)]">
            {t.priceOnRequest}
          </span>
        ) : (
          <div className="h-1" />
        )}

        {/* Quick-select size buttons on card (directly inspired by Video 2 Scarpiera!) */}
        {!compact && product.sizes.length > 0 && !isSoldOut && (
          <div className="flex w-full flex-wrap items-center justify-center gap-1 pt-0.5">
            {product.sizes.slice(0, 6).map((sz) => {
              const active = selectedSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-[28px] rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium transition ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
            {product.sizes.length > 6 && (
              <button
                type="button"
                dir="ltr"
                onClick={() => setActiveProductId(product.id)}
                className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-accent)]"
              >
                +{product.sizes.length - 6}
              </button>
            )}
          </div>
        )}

        {/* Action link on desktop / sold-out pill */}
        {!compact && (
          <button
            type="button"
            disabled={isSoldOut}
            onClick={isSoldOut ? undefined : handleQuickAdd}
            className={`mt-1 w-full rounded-lg border py-2 text-[11px] font-bold tracking-[0.12em] uppercase transition ${
              isSoldOut
                ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] opacity-70'
                : 'border-[var(--border-strong)] bg-transparent text-[var(--text-accent)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)] hover:border-[var(--btn-primary-bg)]'
            }`}
          >
            {isSoldOut ? t.soldOut : showPrice ? t.addToCart : t.reserveNow}
          </button>
        )}
      </div>
    </article>
  );
};
