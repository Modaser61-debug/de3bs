import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { ProductCard } from './ProductCard';

export const DontMissCarousel: React.FC = () => {
  const { data, lang } = useStore();
  const t = TEXT[lang];
  const scrollRef = useRef<HTMLDivElement>(null);
  const featured = data.products.filter((p) => p.featured);
  const items = featured.length > 0 ? featured : data.products.slice(0, 6);
  const [page, setPage] = useState(1);

  if (items.length === 0) return null;

  const totalPages = Math.max(1, Math.ceil(items.length / 2));

  const scrollByDir = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(260, el.clientWidth * 0.7);
    const factor = lang === 'ar' ? -dir : dir;
    el.scrollBy({ left: distance * factor, behavior: 'smooth' });
    setPage((prev) => {
      const next = prev + dir;
      if (next < 1) return 1;
      if (next > totalPages) return totalPages;
      return next;
    });
  };

  return (
    <section
      id="dont-miss-section"
      className="border-b border-[var(--border-subtle)] bg-transparent py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[var(--text-secondary)]">
              {data.settings.brandName} CURATED
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.1em] uppercase text-[var(--text-accent)]">
              {t.dontMissIt}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-accent)]">
            <button
              type="button"
              onClick={() => scrollByDir(-1)}
              aria-label="Previous"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] transition hover:border-[var(--accent)]"
            >
              {lang === 'ar' ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <span className="font-mono text-xs min-w-[36px] text-center">
              {page}/{totalPages}
            </span>
            <button
              type="button"
              onClick={() => scrollByDir(1)}
              aria-label="Next"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] transition hover:border-[var(--accent)]"
            >
              {lang === 'ar' ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="no-scrollbar flex gap-3 sm:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory"
        >
          {items.map((product) => (
            <div
              key={product.id}
              className="w-[47%] min-w-[168px] sm:w-[31%] lg:w-[23.5%] shrink-0 snap-start"
            >
              <ProductCard product={product} compact />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
