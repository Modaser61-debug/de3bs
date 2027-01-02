import React from 'react';
import { Bell, Copy, Megaphone, Sparkles, Tag, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isRealWhatsAppGroupUrl } from '../lib/storage';

export const OffersAndAlertsModal: React.FC = () => {
  const { data, lang, alertsOpen, setAlertsOpen, notify } = useStore();
  const isAr = lang === 'ar';

  if (!alertsOpen) return null;

  const activeOffers = data.offers.filter((o) => o.active);
  const activeAlerts = data.publicAlerts.filter((a) => a.active);
  const hasGroupUrl = isRealWhatsAppGroupUrl(data.settings.whatsappGroupUrl);
  const groupUrl = hasGroupUrl ? data.settings.whatsappGroupUrl.trim() : '';

  const tagStyles = {
    offer: { ar: 'عرض خاص', en: 'OFFER', cls: 'bg-[#f7d825] text-[#050505]' },
    drop: { ar: 'إصدار جديد', en: 'DROP', cls: 'bg-[#dce8f7] text-[#090d14]' },
    info: { ar: 'تنبيه', en: 'INFO', cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' },
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 backdrop-blur-md animate-fadeIn"
      style={{ backgroundColor: 'rgba(5, 5, 6, 0.9)' }}
      onClick={() => setAlertsOpen(false)}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#b8c8dc]/40 text-[var(--text-primary)] shadow-2xl animate-slideUp"
        style={{ backgroundColor: '#0b0c0e' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 text-[#dce8f7]">
            <Bell className="h-5 w-5 text-[#f7d825]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                {isAr ? 'العروض والإشعارات' : 'Offers & Alerts'}
              </h3>
              <p className="text-[11px] text-[#a8a293]">
                {isAr
                  ? 'أحدث عروض وإصدارات وتنبيهات متجر De3bs'
                  : 'Latest De3bs offers, drops, and announcements'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAlertsOpen(false)}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#dce8f7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {hasGroupUrl && (
            <a
              href={groupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#25d366]/45 bg-[#0e1912] px-4 py-3.5 text-[#4be384] transition hover:bg-[#13261a]"
            >
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">
                    {isAr ? 'اشترك في جروب واتساب لمتابعة الجديد' : 'Join WhatsApp Follow Group'}
                  </p>
                  <p className="text-[11px] text-[#9ecfb0]">
                    {isAr ? 'كل العروض والإصدارات الجديدة أول بأول' : 'Get live drops & exclusive offers'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#25d366] px-3 py-1 text-[10px] font-bold text-[#050505] shrink-0">
                {isAr ? 'انضمام' : 'Join'}
              </span>
            </a>
          )}

          {/* Active Offers */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#e5c35b]">
              <Tag className="h-3.5 w-3.5" />
              {isAr ? `العروض المتاحة (${activeOffers.length})` : `Active Offers (${activeOffers.length})`}
            </h4>
            {activeOffers.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#121318] p-4 text-center text-xs text-[#a8a293]">
                {isAr ? 'لا توجد عروض حالياً — تابعنا قريباً!' : 'No active offers right now.'}
              </p>
            ) : (
              activeOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-[#d4af37]/35 bg-gradient-to-l from-[#1a1609] to-[#111216] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f7d825] px-2.5 py-0.5 text-[10px] font-bold text-[#050505]">
                      <Sparkles className="h-3 w-3" />
                      {isAr ? offer.badgeAr : offer.badgeEn}
                    </span>
                    {offer.code && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(offer.code || '');
                          notify(
                            isAr ? `تم نسخ الكود: ${offer.code}` : `Copied code: ${offer.code}`,
                            'success'
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/50 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#f5dc82] hover:bg-[#d4af37]/20"
                      >
                        <span>{offer.code}</span>
                        <Copy className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <h5 className="text-sm font-bold text-white">
                    {isAr ? offer.titleAr : offer.titleEn}
                  </h5>
                  <p className="text-xs leading-relaxed text-[#cfc9b9]">
                    {isAr ? offer.descriptionAr : offer.descriptionEn}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Public Alerts / Announcements */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#dce8f7]">
              <Megaphone className="h-3.5 w-3.5" />
              {isAr ? `إشعارات وتنبيهات (${activeAlerts.length})` : `Store Alerts (${activeAlerts.length})`}
            </h4>
            {activeAlerts.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#121318] p-4 text-center text-xs text-[#a8a293]">
                {isAr ? 'لا توجد إشعارات جديدة.' : 'No announcements yet.'}
              </p>
            ) : (
              activeAlerts.map((al) => {
                const st = tagStyles[al.tag] || tagStyles.info;
                return (
                  <div
                    key={al.id}
                    className="rounded-xl border border-white/10 bg-[#121318] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${st.cls}`}>
                        {isAr ? st.ar : st.en}
                      </span>
                      <span className="font-mono text-[10px] text-[#7f858f]">
                        {new Date(al.createdAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                      </span>
                    </div>
                    <h5 className="text-xs sm:text-sm font-bold text-white">
                      {isAr ? al.titleAr : al.titleEn}
                    </h5>
                    <p className="text-xs leading-relaxed text-[#b7bcc6]">
                      {isAr ? al.bodyAr : al.bodyEn}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
