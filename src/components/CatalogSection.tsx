import React, { useMemo, useState } from 'react';
import { Grid2X2, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { shouldShowPrice } from '../lib/storage';
import { ProductCard } from './ProductCard';

export const CatalogSection: React.FC = () => {
  const { data, lang, selectedCategoryId, setSelectedCategoryId } = useStore();
  const t = TEXT[lang];
  const { priceMode } = data.settings;

  const [showFilters, setShowFilters] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'default' | 'featured' | 'price_asc' | 'price_desc'>('default');
  const [mobileCols, setMobileCols] = useState<2 | 1>(2);

  const allSizes = useMemo(() => {
    const s = new Set<string>();
    data.products.forEach((p) => p.sizes.forEach((sz) => s.add(sz)));
    return Array.from(s);
  }, [data.products]);

  const filteredProducts = useMemo(() => {
    let list = [...data.products];
    if (selectedCategoryId !== 'all') {
      list = list.filter((p) => p.categoryId === selectedCategoryId);
    }
    if (inStockOnly) {
      list = list.filter((p) => p.stockStatus !== 'sold_out');
    }
    if (selectedSize !== 'all') {
      list = list.filter((p) => p.sizes.includes(selectedSize));
    }
    if (sortBy === 'featured') {
      list.sort((a, b) => Number(b.featured) - Number(a.featured));
    } else if (sortBy === 'price_asc') {
      list.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [data.products, selectedCategoryId, inStockOnly, selectedSize, sortBy]);

  const anyPriced =
    priceMode === 'show' && data.products.some((p) => shouldShowPrice(p.price, priceMode));

  const isGroupedHomeView =
    selectedCategoryId === 'all' && !inStockOnly && selectedSize === 'all' && sortBy === 'default';

  return (
    <section id="catalog-section" className="bg-transparent py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Category Pills + Filter Bar */}
        <div className="mb-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition ${
                  selectedCategoryId === 'all'
                    ? 'border-[var(--accent)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.allProducts}
              </button>
              {data.categories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang === 'ar' ? cat.nameAr : cat.nameEn}
                  </button>
                );
              })}
            </div>

            {/* Right controls: Filter toggle + View switcher */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  showFilters || inStockOnly || selectedSize !== 'all'
                    ? 'border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-accent)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{t.filter}</span>
              </button>

              <div className="flex sm:hidden items-center overflow-hidden rounded-full border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setMobileCols(2)}
                  aria-label="2 columns"
                  className={`p-2 ${mobileCols === 2 ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]' : 'text-[var(--text-secondary)]'}`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileCols(1)}
                  aria-label="1 column"
                  className={`p-2 ${mobileCols === 1 ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]' : 'text-[var(--text-secondary)]'}`}
                >
                  <Grid2X2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Expandable filter bar */}
          {showFilters && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 animate-fadeIn">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#d4af37]"
                />
                <span>{t.inStockOnly}</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">{t.size}:</span>
                <select
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="all">{t.allSizes}</option>
                  {allSizes.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">{t.sort}:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="default">{t.sortDefault}</option>
                  <option value="featured">{t.sortFeatured}</option>
                  {anyPriced && <option value="price_asc">{t.sortPriceAsc}</option>}
                  {anyPriced && <option value="price_desc">{t.sortPriceDesc}</option>}
                </select>
              </div>

              {(inStockOnly || selectedSize !== 'all' || sortBy !== 'default' || selectedCategoryId !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setInStockOnly(false);
                    setSelectedSize('all');
                    setSortBy('default');
                    setSelectedCategoryId('all');
                  }}
                  className="ms-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-accent)] hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{t.clearFilters}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Grouped Collections View (like Video 2 Scarpiera) OR Filtered Grid */}
        {isGroupedHomeView ? (
          <div className="space-y-16">
            {data.categories
              .filter((c) => c.showOnHome)
              .map((cat) => {
                const catProducts = data.products.filter((p) => p.categoryId === cat.id);
                if (catProducts.length === 0) return null;
                return (
                  <div key={cat.id} className="space-y-7">
                    <div className="flex flex-col items-center text-center gap-1.5">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.08em] uppercase text-[var(--text-accent)]">
                        {lang === 'ar' ? cat.nameAr : cat.nameEn}
                      </h2>
                      {(cat.subtitleAr || cat.subtitleEn) && (
                        <p className="max-w-lg text-xs sm:text-sm text-[var(--text-secondary)]">
                          {lang === 'ar' ? cat.subtitleAr : cat.subtitleEn}
                        </p>
                      )}
                      <div className="luxury-divider mt-2 w-28" />
                    </div>

                    <div
                      className={`grid gap-3 sm:gap-5 ${
                        mobileCols === 1 ? 'grid-cols-1' : 'grid-cols-2'
                      } sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`}
                    >
                      {catProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 text-center">
            <p className="text-sm text-[var(--text-secondary)]">{t.noProductsInCat}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setInStockOnly(false);
                setSelectedSize('all');
              }}
              className="mt-4 rounded-full border border-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--text-accent)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)]"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-[var(--text-secondary)]">
              {filteredProducts.length} {t.itemsCount}
            </p>
            <div
              className={`grid gap-3 sm:gap-5 ${
                mobileCols === 1 ? 'grid-cols-1' : 'grid-cols-2'
              } sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`}
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
