import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, ExternalLink, Instagram, MapPin, MessageCircle, Truck, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { isRealWhatsAppGroupUrl, openWhatsAppDestination, sanitizeExternalUrl } from '../lib/storage';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const {
    data,
    lang,
    addSubscriber,
    notify,
    setSelectedCategoryId,
    setActivePolicy,
    setTrackingOpen,
    setAlertsOpen,
  } = useStore();
  const t = TEXT[lang];
  const { settings } = data;
  const [email, setEmail] = useState('');
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const isAr = lang === 'ar';

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    addSubscriber(email);
    setEmail('');
    notify(t.subscribedMsg, 'success');
  };

  const jumpCat = (id: string) => {
    setSelectedCategoryId(id);
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const instaUrl = sanitizeExternalUrl(settings.instagramUrl);
  const tiktokUrl = sanitizeExternalUrl(settings.tiktokUrl);
  const hasGroupUrl = isRealWhatsAppGroupUrl(settings.whatsappGroupUrl);
  const groupUrl = hasGroupUrl ? settings.whatsappGroupUrl.trim() : '';

  return (
    <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] pt-14 pb-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        {/* Newsletter block */}
        <div className="mx-auto mb-14 max-w-md text-center space-y-4">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[var(--text-accent)]">
            {t.subscribeTitle}
          </p>
          <form onSubmit={handleSubscribe} className="relative">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full rounded-none border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 py-3.5 pe-12 text-xs tracking-widest text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-bright)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="absolute inset-y-0 end-0 flex w-12 items-center justify-center text-[var(--text-accent)] transition hover:opacity-75"
            >
              <Arrow className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 pt-1">
            {instaUrl && (
              <a
                href={instaUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] transition hover:border-[var(--accent)]"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {tiktokUrl && (
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] transition hover:border-[var(--accent)]"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.94a6.33 6.33 0 0 0-.96-.08A6.34 6.34 0 0 0 3 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.85a8.18 8.18 0 0 0 4.78 1.52V6.92a4.85 4.85 0 0 1-.87-.23Z" />
                </svg>
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                openWhatsAppDestination(
                  settings,
                  isAr
                    ? `أهلاً ${settings.brandName} 👋 عاوز أستفسر عن المنتجات.`
                    : `Hello ${settings.brandName} 👋 I have a question.`
                )
              }
              title={isAr ? 'واتساب للحجز والطلبات' : 'WhatsApp Orders'}
              aria-label="WhatsApp Orders"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)] transition hover:border-[var(--accent)]"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
          </div>

          {hasGroupUrl && (
            <div className="pt-2">
              <a
                href={groupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#25d366]/60 bg-[#0d1f14] px-5 py-2.5 text-xs font-bold text-[#4be384] transition hover:bg-[#25d366] hover:text-[#050505]"
              >
                <Users className="h-4 w-4" />
                <span>
                  {isAr ? 'اشترك في جروب واتساب لمتابعة الجديد' : 'Join WhatsApp Group'}
                </span>
              </a>
            </div>
          )}
        </div>

        <div className="luxury-divider mb-12" />

        {/* Multi-column footer (NO public admin link!) */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-4">
            <BrandLogo size="md" spinMode="spin-header" />
            <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
              {lang === 'ar' ? settings.taglineAr : settings.taglineEn}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTrackingOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-accent)] transition hover:border-[var(--accent)]"
              >
                <Truck className="h-3 w-3" />
                <span>{isAr ? 'تتبع طلبك' : 'Track Order'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAlertsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-accent)]"
              >
                <Bell className="h-3 w-3" />
                <span>{isAr ? 'العروض والإشعارات' : 'Offers & Alerts'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h4 className="text-xs font-bold tracking-[0.16em] uppercase text-[var(--text-accent)]">
              {t.shopCol}
            </h4>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              <li>
                <button type="button" onClick={() => jumpCat('all')} className="text-start hover:text-[var(--text-primary)]">
                  {t.allProducts}
                </button>
              </li>
              {data.categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => jumpCat(cat.id)}
                    className="text-start hover:text-[var(--text-primary)]"
                  >
                    {lang === 'ar' ? cat.nameAr : cat.nameEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h4 className="text-xs font-bold tracking-[0.16em] uppercase text-[var(--text-accent)]">
              {t.supportCol}
            </h4>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              <li>
                <button type="button" onClick={() => setActivePolicy('contact')} className="text-start hover:text-[var(--text-primary)]">
                  {t.contact}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setActivePolicy('shipping')} className="text-start hover:text-[var(--text-primary)]">
                  {t.shippingPolicy}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setActivePolicy('refund')} className="text-start hover:text-[var(--text-primary)]">
                  {t.refundPolicy}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setActivePolicy('exchange')} className="text-start hover:text-[var(--text-primary)]">
                  {t.exchangeRequest}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-4">
            <h4 className="text-xs font-bold tracking-[0.16em] uppercase text-[var(--text-accent)]">
              {t.locationsCol}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {settings.branches.map((br) => {
                const mapHref = sanitizeExternalUrl(br.mapsUrl);
                return (
                  <div
                    key={br.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 space-y-1.5"
                  >
                    <p className="flex items-start gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-accent)]" />
                      <span>{lang === 'ar' ? br.nameAr : br.nameEn}</span>
                    </p>
                    <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {lang === 'ar' ? br.addressAr : br.addressEn}
                    </p>
                    {mapHref && (
                      <a
                        href={mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-accent)] hover:underline"
                      >
                        <span>{t.viewOnMaps}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-[var(--border-subtle)] pt-6 text-center">
          <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--text-secondary)]">
            © 2026 {settings.brandName} — {t.footerRights}
          </p>
        </div>
      </div>
    </footer>
  );
};
