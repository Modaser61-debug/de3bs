import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { formatMoney, shouldShowPrice } from '../lib/storage';
import { SmartImage } from './SmartImage';

export const SearchOverlay: React.FC = () => {
  const { data, lang, searchOpen, setSearchOpen, setActiveProductId } = useStore();
  const t = TEXT[lang];
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.products.slice(0, 6);
    return data.products.filter((p) => {
      const cat = data.categories.find((c) => c.id === p.categoryId);
      const hay = [
        p.nameAr,
        p.nameEn,
        p.sku,
        p.descriptionAr,
        p.descriptionEn,
        cat?.nameAr || '',
        cat?.nameEn || '',
        ...p.sizes,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, data.products, data.categories]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="w-full border-b border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <Search className="h-5 w-5 text-[var(--text-accent)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] hover:border-[var(--accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8" onClick={() => setSearchOpen(false)}>
        <div
          className="mx-auto max-w-4xl"
          onClick={(e) => e.stopPropagation()}
        >
          {results.length === 0 ? (
            <p className="py-16 text-center text-sm text-[var(--text-secondary)]">{t.searchEmpty}</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {results.map((p) => {
                const showPrice = shouldShowPrice(p.price, data.settings.priceMode);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveProductId(p.id);
                    }}
                    className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-start transition hover:border-[var(--accent)]"
                  >
                    <SmartImage
                      srcRef={p.images[0]}
                      alt={lang === 'ar' ? p.nameAr : p.nameEn}
                      className="h-16 w-16 shrink-0 rounded-lg bg-[#070707] object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {lang === 'ar' ? p.nameAr : p.nameEn}
                      </p>
                      <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                        {lang === 'ar' ? p.nameEn : p.nameAr}
                      </p>
                      {showPrice ? (
                        <p className="font-mono text-xs font-bold text-[var(--text-accent)]">
                          {formatMoney(p.price as number, data.settings.currency)}
                        </p>
                      ) : data.settings.priceMode === 'on_request' ? (
                        <p className="text-[11px] text-[var(--text-accent)]">{t.priceOnRequest}</p>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
