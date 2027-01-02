import React from 'react';
import { Bell, Copy, Sparkles, Tag, Truck, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isRealWhatsAppGroupUrl } from '../lib/storage';

export const OffersStrip: React.FC = () => {
  const { data, lang, setAlertsOpen, setTrackingOpen, notify } = useStore();
  const isAr = lang === 'ar';
  const activeOffers = data.offers.filter((o) => o.active);
  const activeAlerts = data.publicAlerts.filter((a) => a.active);
  const hasGroupUrl = isRealWhatsAppGroupUrl(data.settings.whatsappGroupUrl);
  const groupUrl = hasGroupUrl ? data.settings.whatsappGroupUrl.trim() : '';

  if (activeOffers.length === 0 && activeAlerts.length === 0 && !hasGroupUrl) return null;

  return (
    <section
      id="offers-section"
      className="border-b border-[var(--border-subtle)] bg-transparent py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-secondary)]">
              <Tag className="h-3 w-3 text-[var(--text-accent)]" />
              {isAr ? 'عروض وإشعارات حصرية' : 'OFFERS & ALERTS'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-accent)]">
              {isAr ? 'العروض والتنبيهات' : 'DE3BS OFFERS & ALERTS'}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasGroupUrl && (
              <a
                href={groupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#25d366]/60 bg-[#0d1f14] px-4 py-2 text-xs font-bold text-[#4be384] transition hover:bg-[#25d366] hover:text-[#050505]"
              >
                <Users className="h-3.5 w-3.5" />
                <span>{isAr ? 'اشترك في جروب واتساب' : 'Join Group'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setTrackingOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
            >
              <Truck className="h-3.5 w-3.5 text-[var(--text-accent)]" />
              <span>{isAr ? 'تتبع طلبك' : 'Track Order'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-bold text-[var(--btn-primary-text)] transition hover:opacity-90"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>{isAr ? 'عرض كل الإشعارات' : 'All Alerts'}</span>
            </button>
          </div>
        </div>

        {(activeOffers.length > 0 || activeAlerts.length > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {activeOffers.slice(0, 2).map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d4af37]/35 bg-gradient-to-l from-[#1a1609]/90 to-[#0e0f12]/90 p-4 backdrop-blur-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f7d825] px-2.5 py-0.5 text-[10px] font-bold text-[#050505]">
                    <Sparkles className="h-2.5 w-2.5" />
                    {isAr ? offer.badgeAr : offer.badgeEn}
                  </span>
                  {offer.code && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(offer.code || '');
                        notify(isAr ? `تم نسخ الكود: ${offer.code}` : `Copied: ${offer.code}`, 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/45 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#f5dc82]"
                    >
                      {offer.code}
                      <Copy className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
                <h3 className="text-sm font-bold text-white">
                  {isAr ? offer.titleAr : offer.titleEn}
                </h3>
                <p className="text-xs leading-relaxed text-[#c9c3b4]">
                  {isAr ? offer.descriptionAr : offer.descriptionEn}
                </p>
              </div>
            </div>
          ))}

          {activeAlerts.slice(0, 1).map((al) => (
            <button
              key={al.id}
              type="button"
              onClick={() => setAlertsOpen(true)}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#b8c8dc]/30 bg-[#0e1015]/90 p-4 text-start backdrop-blur-sm transition hover:border-[#dce8f7]"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#dce8f7]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#dce8f7]">
                  <Bell className="h-2.5 w-2.5" />
                  {isAr ? 'تنبيه من الإدارة' : 'ANNOUNCEMENT'}
                </span>
                <h3 className="text-sm font-bold text-white">
                  {isAr ? al.titleAr : al.titleEn}
                </h3>
                <p className="text-xs leading-relaxed text-[#b7bcc6] line-clamp-2">
                  {isAr ? al.bodyAr : al.bodyEn}
                </p>
              </div>
            </button>
          ))}
        </div>
        )}
      </div>
    </section>
  );
};
