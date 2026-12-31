import React from 'react';
import { ChevronLeft, ChevronRight, Globe, Instagram, Lock, MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';

export const NavDrawer: React.FC = () => {
  const {
    data,
    lang,
    toggleLang,
    menuOpen,
    setMenuOpen,
    setSelectedCategoryId,
    setActivePolicy,
    setAdminOpen,
  } = useStore();
  const t = TEXT[lang];
  const Arrow = lang === 'ar' ? ChevronLeft : ChevronRight;

  if (!menuOpen) return null;

  const goToShop = (catId = 'all') => {
    setSelectedCategoryId(catId);
    setMenuOpen(false);
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-fadeIn"
        onClick={() => setMenuOpen(false)}
      />

      {/* Drawer panel (inspired by Video 1 Dolt minimalist gold-divider menu) */}
      <aside
        className={`relative z-10 flex h-full w-[86%] max-w-sm flex-col bg-[var(--bg-page)] border-e border-[var(--border-strong)] shadow-2xl ${
          lang === 'ar' ? 'animate-slideInStart' : 'animate-slideInEnd'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-5">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] transition hover:border-[var(--accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-4">
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId('all');
              setMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-sm font-semibold tracking-[0.16em] uppercase text-[var(--text-accent)] transition hover:opacity-75"
          >
            <span>{t.home}</span>
          </button>

          <button
            type="button"
            onClick={() => goToShop('all')}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-sm font-semibold tracking-[0.16em] uppercase text-[var(--text-accent)] transition hover:opacity-75"
          >
            <span>{t.shop}</span>
            <Arrow className="h-4 w-4" />
          </button>

          {/* Categories list */}
          <div className="border-b border-[var(--border-subtle)] py-3 space-y-1">
            {data.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => goToShop(cat.id)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-start text-xs font-medium tracking-[0.12em] uppercase text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <span>{lang === 'ar' ? cat.nameAr : cat.nameEn}</span>
                <Arrow className="h-3.5 w-3.5 opacity-60" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setActivePolicy('refund');
            }}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-xs font-semibold tracking-[0.14em] uppercase text-[var(--text-primary)] transition hover:text-[var(--text-accent)]"
          >
            <span>{t.refundPolicy}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setActivePolicy('shipping');
            }}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-xs font-semibold tracking-[0.14em] uppercase text-[var(--text-primary)] transition hover:text-[var(--text-accent)]"
          >
            <span>{t.shippingPolicy}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setActivePolicy('exchange');
            }}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-xs font-semibold tracking-[0.14em] uppercase text-[var(--text-primary)] transition hover:text-[var(--text-accent)]"
          >
            <span>{t.exchangeRequest}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setActivePolicy('contact');
            }}
            className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] py-4 text-start text-xs font-semibold tracking-[0.14em] uppercase text-[var(--text-primary)] transition hover:text-[var(--text-accent)]"
          >
            <span>{t.contact}</span>
          </button>
        </nav>

        <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--text-accent)]" />
              <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setAdminOpen(true);
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--btn-primary-bg)] px-3 py-2.5 text-xs font-bold text-[var(--btn-primary-text)] transition hover:opacity-90"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{t.adminPanel}</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-4 pt-1 text-[var(--text-accent)]">
            {data.settings.instagramUrl && (
              <a
                href={data.settings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 transition hover:opacity-70"
                aria-label="Instagram"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {data.settings.whatsappNumber && (
              <a
                href={`https://wa.me/${data.settings.whatsappNumber.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 transition hover:opacity-70"
                aria-label="WhatsApp"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
