import React, { useEffect, useState } from 'react';
import { Bell, Globe, Menu, Search, ShoppingBag, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandLogo';

export const Header: React.FC = () => {
  const {
    lang,
    toggleLang,
    cartCount,
    publicAlertsCount,
    setMenuOpen,
    setSearchOpen,
    setTrackingOpen,
    setAlertsOpen,
    setCartOpen,
    setSelectedCategoryId,
  } = useStore();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 backdrop-blur-md ${
        scrolled
          ? 'border-[var(--border-strong)] bg-[var(--header-bg)] py-2.5 shadow-lg shadow-black/20'
          : 'border-[var(--border-subtle)] bg-[var(--header-bg)] py-3.5'
      }`}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-3 items-center px-4 sm:px-6 lg:px-8">
        {/* Start: Hamburger + Language + Track Order */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-transparent text-[var(--text-accent)] transition hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={toggleLang}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-accent)]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTrackingOpen(true)}
            title={lang === 'ar' ? 'تتبع طلبك' : 'Track Order'}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-accent)]"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'تتبع طلبك' : 'Track'}</span>
          </button>
        </div>

        {/* Center: 360°-rotating chrome De3bs Logo */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="transition hover:opacity-90"
            aria-label="De3bs Home"
          >
            <BrandLogo size="md" spinMode="spin-header" />
          </button>
        </div>

        {/* End: Search, Offers & Alerts Bell, Cart (NO admin button publicly!) */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-accent)] transition hover:bg-[var(--bg-elevated)]"
          >
            <Search className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={() => setAlertsOpen(true)}
            title={lang === 'ar' ? 'العروض والإشعارات' : 'Offers & Alerts'}
            aria-label="Offers and Alerts"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-accent)] transition hover:bg-[var(--bg-elevated)]"
          >
            <Bell className={`h-[18px] w-[18px] ${publicAlertsCount > 0 ? 'animate-bell-ring' : ''}`} />
            {publicAlertsCount > 0 && (
              <span className="absolute top-1.5 end-1.5 h-2.5 w-2.5 rounded-full bg-[#f7d825] ring-2 ring-black" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping Bag"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-accent)] transition hover:bg-[var(--bg-elevated)]"
          >
            <ShoppingBag className="h-[19px] w-[19px]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 end-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--accent-bright)] px-1 text-[10px] font-bold text-[#050505] shadow">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
