import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Sparkles, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { isRealWhatsAppGroupUrl } from '../lib/storage';
import { ChromeDe3bsMark } from './BrandLogo';
import { SmartImage } from './SmartImage';

export const HeroSection: React.FC = () => {
  const { data, lang, setSelectedCategoryId } = useStore();
  const t = TEXT[lang];
  const { settings } = data;
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const hasGroupUrl = isRealWhatsAppGroupUrl(settings.whatsappGroupUrl);
  const groupUrl = hasGroupUrl ? settings.whatsappGroupUrl.trim() : '';

  const scrollToCatalog = (catId = 'all') => {
    setSelectedCategoryId(catId);
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[#050505]">
      <div className="relative min-h-[72vh] sm:min-h-[80vh] w-full flex items-center">
        {/* Background campaign image */}
        <div className="absolute inset-0">
          <SmartImage
            srcRef={settings.heroImage}
            alt={settings.brandName}
            className="h-full w-full object-cover object-center opacity-70"
          />
          <div
            className={`absolute inset-0 ${
              lang === 'ar'
                ? 'bg-gradient-to-l from-[#050505]/95 via-[#050505]/65 to-[#050505]/35'
                : 'bg-gradient-to-r from-[#050505]/95 via-[#050505]/65 to-[#050505]/35'
            }`}
          />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[var(--bg-page)] to-transparent" />
        </div>

        {/* Animated giant 360°-rotating chrome De3bs watermark right behind the hero content */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden"
        >
          <div className="opacity-[0.1]">
            <ChromeDe3bsMark
              text={settings.brandName || 'De3bs'}
              widthClass="w-[95vw] sm:w-[75vw] max-w-[980px]"
              spinMode="spin-bg"
              idSuffix="hero-bg"
            />
          </div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
          <div className="max-w-xl space-y-5 animate-slideUp">
            {/* Hero foreground 360° rotating chrome logo */}
            <div className="pb-2">
              <ChromeDe3bsMark
                text={settings.brandName || 'De3bs'}
                widthClass="w-52 sm:w-72"
                spinMode="spin-hero"
                idSuffix="hero-fg"
              />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-[#a9bad0]/45 bg-[#050505]/70 px-4 py-1.5 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#dce8f7]" />
              <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#c7d7ea]">
                {settings.brandName} • 2026 COLLECTION
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-[#f8f4e8]">
              {lang === 'ar' ? settings.heroTitleAr : settings.heroTitleEn}
            </h1>

            <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#cfc9b9]">
              {lang === 'ar' ? settings.heroSubtitleAr : settings.heroSubtitleEn}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => scrollToCatalog('all')}
                className="btn-shimmer inline-flex items-center gap-2.5 rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] px-7 py-3.5 text-xs sm:text-sm font-extrabold tracking-[0.12em] uppercase text-[#090d14] shadow-lg shadow-[#9db4cf]/25 transition hover:brightness-110"
              >
                <span>{t.shopNow}</span>
                <Arrow className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  document.getElementById('dont-miss-section')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#b8c8dc]/55 bg-[#050505]/60 px-6 py-3.5 text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase text-[#dce8f7] backdrop-blur-sm transition hover:bg-white/10"
              >
                <span>{t.newDrops}</span>
              </button>

              {hasGroupUrl && (
                <a
                  href={groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#25d366]/65 bg-[#0d1f14]/85 px-5 py-3.5 text-xs sm:text-sm font-bold text-[#4be384] backdrop-blur-sm transition hover:bg-[#25d366] hover:text-[#050505]"
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'اشترك في جروب واتساب لمتابعة الجديد' : 'Join WhatsApp Group'}
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Scroll hint */}
        <button
          type="button"
          onClick={() => scrollToCatalog('all')}
          aria-label="Scroll to catalog"
          className="hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 h-10 w-10 items-center justify-center rounded-full border border-[#b8c8dc]/45 bg-[#050505]/60 text-[#dce8f7] backdrop-blur-sm transition hover:border-white hover:translate-y-0.5"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
