import React, { useEffect, useState } from 'react';
import { Globe, Menu, Search, Settings2, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandLogo';

export const Header: React.FC = () => {
  const {
    lang,
    toggleLang,
    cartCount,
    unreadNotifications,
    setMenuOpen,
    setSearchOpen,
    setCartOpen,
    setAdminOpen,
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
          ? 'border-[var(--border-strong)] bg-[var(--header-bg)] py-3 shadow-lg shadow-black/20'
          : 'border-[var(--border-subtle)] bg-[var(--header-bg)] py-4'
      }`}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-3 items-center px-4 sm:px-6 lg:px-8">
        {/* Start: Hamburger + Desktop Quick Links */}
        <div className="flex items-center gap-3">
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
        </div>

        {/* Center: Logo */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="transition hover:opacity-85"
            aria-label="De3bs Home"
          >
            <BrandLogo size="md" />
          </button>
        </div>

        {/* End: Search, Admin shortcut, Cart */}
        <div className="flex items-center justify-end gap-1 sm:gap-2">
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
            onClick={() => setAdminOpen(true)}
            title={lang === 'ar' ? 'لوحة الأدمن' : 'Admin Panel'}
            aria-label="Admin Panel"
            className="relative hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-accent)]"
          >
            <Settings2 className="h-[18px] w-[18px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 end-1 h-2.5 w-2.5 rounded-full bg-[#f7d825] ring-2 ring-black animate-pulse" />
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
