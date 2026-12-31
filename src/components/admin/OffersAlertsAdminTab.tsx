import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  Megaphone,
  Plus,
  Tag,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { playNotificationChime } from '../../lib/storage';
import type { OfferItem, PublicAlert } from '../../types';

export const OffersAlertsAdminTab: React.FC = () => {
  const {
    data,
    lang,
    unreadNotifications,
    upsertOffer,
    deleteOffer,
    upsertPublicAlert,
    deletePublicAlert,
    toggleExchangeStatus,
    deleteExchangeRequest,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    updateSettings,
    notify,
  } = useStore();
  const isAr = lang === 'ar';

  // Offer creator state
  const [offerTitleAr, setOfferTitleAr] = useState('');
  const [offerTitleEn, setOfferTitleEn] = useState('');
  const [offerDescAr, setOfferDescAr] = useState('');
  const [offerBadgeAr, setOfferBadgeAr] = useState('عرض خاص');
  const [offerCode, setOfferCode] = useState('');

  // Public alert creator state
  const [alertTitleAr, setAlertTitleAr] = useState('');
  const [alertBodyAr, setAlertBodyAr] = useState('');
  const [alertTag, setAlertTag] = useState<PublicAlert['tag']>('offer');

  const handleEnableDesktopAlerts = async () => {
    if (typeof Notification === 'undefined') {
      notify(isAr ? 'المتصفح لا يدعم إشعارات سطح المكتب' : 'Browser notifications unavailable', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateSettings({ desktopNotifications: true });
      new Notification('De3bs Admin', {
        body: isAr ? 'تم تفعيل الإشعارات الفورية بنجاح!' : 'Live notifications enabled!',
      });
      notify(isAr ? 'تم تفعيل إشعارات المتصفح!' : 'Push alerts enabled!', 'success');
    } else {
      notify(isAr ? 'تم رفض إذن الإشعارات من المتصفح' : 'Notification permission denied', 'error');
    }
  };

  const handleAddOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitleAr.trim()) return;
    const item: OfferItem = {
      id: `offer-${Date.now()}`,
      titleAr: offerTitleAr.trim(),
      titleEn: offerTitleEn.trim() || offerTitleAr.trim(),
      descriptionAr: offerDescAr.trim(),
      descriptionEn: offerDescAr.trim(),
      badgeAr: offerBadgeAr.trim() || 'عرض خاص',
      badgeEn: 'OFFER',
      code: offerCode.trim().toUpperCase(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    upsertOffer(item);
    setOfferTitleAr('');
    setOfferTitleEn('');
    setOfferDescAr('');
    setOfferCode('');
    notify(isAr ? 'تم نشر العرض للعملاء!' : 'Offer published!', 'success');
  };

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitleAr.trim()) return;
    const al: PublicAlert = {
      id: `alert-${Date.now()}`,
      titleAr: alertTitleAr.trim(),
      titleEn: alertTitleAr.trim(),
      bodyAr: alertBodyAr.trim(),
      bodyEn: alertBodyAr.trim(),
      tag: alertTag,
      active: true,
      createdAt: new Date().toISOString(),
    };
    upsertPublicAlert(al);
    setAlertTitleAr('');
    setAlertBodyAr('');
    notify(isAr ? 'تم نشر الإشعار في المتجر!' : 'Alert published!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Admin Live Alert Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#b8c8dc]/25 bg-[#111113] p-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-white">
            {isAr ? 'إعدادات تنبيهات الأدمن الفورية' : 'Admin Live Alert Controls'}
          </h3>
          <p className="text-xs text-[#a8a293]">
            {isAr
              ? 'أي طلب حجز أو استبدال أو اشتراك جديد يوصلك هنا فوراً مع صوت تنبيه وإشعار للمتصفح.'
              : 'Every new order, exchange request, or subscriber alerts you live here.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !data.settings.soundNotifications;
              updateSettings({ soundNotifications: next });
              if (next) playNotificationChime();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
              data.settings.soundNotifications
                ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f5dc82]'
                : 'border-white/15 text-[#a8a293]'
            }`}
          >
            {data.settings.soundNotifications ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{isAr ? 'صوت التنبيه' : 'Sound'}</span>
          </button>

          <button
            type="button"
            onClick={handleEnableDesktopAlerts}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold ${
              data.settings.desktopNotifications
                ? 'border-[#25d366] bg-[#25d366]/20 text-[#4be384]'
                : 'border-[#b8c8dc]/40 text-[#dce8f7]'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>
              {data.settings.desktopNotifications
                ? isAr
                  ? 'إشعارات المتصفح مفعّلة'
                  : 'Push On'
                : isAr
                  ? 'تفعيل إشعارات المتصفح'
                  : 'Enable Push'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playNotificationChime();
              notify(isAr ? 'صوت الإشعار يعمل بنجاح 🔔' : 'Chime OK 🔔', 'gold');
            }}
            className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#d6d1c4]"
          >
            {isAr ? 'تجربة الصوت' : 'Test Sound'}
          </button>
        </div>
      </div>

      {/* Storefront Offers Manager */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#111113] p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#f5dc82]">
          <Tag className="h-4 w-4" />
          <h3 className="text-sm font-bold">
            {isAr ? 'إدارة العروض الظاهرة للعملاء' : 'Storefront Offers Manager'}
          </h3>
        </div>

        <form onSubmit={handleAddOffer} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <input
            required
            value={offerTitleAr}
            onChange={(e) => setOfferTitleAr(e.target.value)}
            placeholder={isAr ? 'عنوان العرض (مثال: خصم 15% على قطعتين)' : 'Offer Title'}
            className="rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
          />
          <input
            value={offerTitleEn}
            onChange={(e) => setOfferTitleEn(e.target.value)}
            dir="ltr"
            placeholder="Offer Title (EN - optional)"
            className="rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
          />
          <input
            value={offerBadgeAr}
            onChange={(e) => setOfferBadgeAr(e.target.value)}
            placeholder={isAr ? 'شارة (مثال: عرض اليوم)' : 'Badge'}
            className="rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
          />
          <input
            value={offerCode}
            onChange={(e) => setOfferCode(e.target.value)}
            dir="ltr"
            placeholder={isAr ? 'كود خصم (اختياري، مثل DE3BS10)' : 'Promo code (optional)'}
            className="rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 font-mono text-xs uppercase focus:border-[#d4af37] focus:outline-none"
          />
          <textarea
            rows={2}
            value={offerDescAr}
            onChange={(e) => setOfferDescAr(e.target.value)}
            placeholder={isAr ? 'وصف العرض وتفاصيله...' : 'Offer details...'}
            className="sm:col-span-2 rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505] hover:bg-[#f7d825]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAr ? 'نشر العرض فوراً' : 'Publish Offer'}</span>
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {data.offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b0c0e] p-3 text-xs"
            >
              <div className="space-y-0.5 min-w-0 flex-1">
                <p className="font-bold text-white flex flex-wrap items-center gap-2">
                  <span>{offer.titleAr}</span>
                  {offer.code && (
                    <span className="rounded bg-[#f7d825]/20 px-1.5 py-0.5 font-mono text-[10px] text-[#f5dc82]">
                      {offer.code}
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-[#a8a293]">{offer.descriptionAr}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => upsertOffer({ ...offer, active: !offer.active })}
                  className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                    offer.active
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/10 text-[#a8a293]'
                  }`}
                >
                  {offer.active ? (isAr ? 'ظاهر' : 'Active') : isAr ? 'مخفي' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteOffer(offer.id)}
                  className="rounded-lg border border-white/10 p-1.5 text-[#a8a293] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Storefront Public Alerts Manager */}
      <div className="rounded-2xl border border-[#b8c8dc]/25 bg-[#111113] p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#dce8f7]">
          <Megaphone className="h-4 w-4" />
          <h3 className="text-sm font-bold">
            {isAr ? 'إرسال إشعار/تنبيه يظهر في جرس المتجر للعملاء' : 'Publish Storefront Alerts (Bell Icon)'}
          </h3>
        </div>

        <form onSubmit={handleAddAlert} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            required
            value={alertTitleAr}
            onChange={(e) => setAlertTitleAr(e.target.value)}
            placeholder={isAr ? 'عنوان الإشعار...' : 'Alert title...'}
            className="sm:col-span-2 rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#b8c8dc] focus:outline-none"
          />
          <select
            value={alertTag}
            onChange={(e) => setAlertTag(e.target.value as PublicAlert['tag'])}
            className="rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#b8c8dc] focus:outline-none"
          >
            <option value="offer">{isAr ? 'عرض خاص' : 'Offer'}</option>
            <option value="drop">{isAr ? 'إصدار جديد' : 'New Drop'}</option>
            <option value="info">{isAr ? 'تنبيه عام' : 'Info'}</option>
          </select>
          <textarea
            rows={2}
            value={alertBodyAr}
            onChange={(e) => setAlertBodyAr(e.target.value)}
            placeholder={isAr ? 'نص الإشعار للعملاء...' : 'Alert message...'}
            className="sm:col-span-3 rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 text-xs focus:border-[#b8c8dc] focus:outline-none"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] px-5 py-2.5 text-xs font-extrabold text-[#090d14]"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>{isAr ? 'نشر الإشعار للعملاء' : 'Publish Alert'}</span>
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {data.publicAlerts.map((al) => (
            <div
              key={al.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b0c0e] p-3 text-xs"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-bold text-white">{al.titleAr}</p>
                <p className="text-[11px] text-[#a8a293]">{al.bodyAr}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => upsertPublicAlert({ ...al, active: !al.active })}
                  className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                    al.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-[#a8a293]'
                  }`}
                >
                  {al.active ? (isAr ? 'ظاهر' : 'Active') : isAr ? 'مخفي' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => deletePublicAlert(al.id)}
                  className="rounded-lg border border-white/10 p-1.5 text-[#a8a293] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Incoming Admin Notifications Feed */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#e5c35b]">
            {isAr
              ? `إشعارات الطلبات الواردة لك (${data.notifications.length})`
              : `Incoming Admin Alerts (${data.notifications.length})`}
          </h4>
          <div className="flex gap-2">
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#dce8f7] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}
              </button>
            )}
            {data.notifications.length > 0 && (
              <button
                type="button"
                onClick={clearNotifications}
                className="text-xs text-red-400 hover:underline"
              >
                {isAr ? 'مسح' : 'Clear'}
              </button>
            )}
          </div>
        </div>

        {data.notifications.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111113] py-10 text-center text-xs text-[#a8a293]">
            {isAr
              ? 'لا توجد إشعارات طلبات حالياً — ستظهر هنا فوراً!'
              : 'No incoming alerts yet.'}
          </div>
        ) : (
          data.notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition ${
                n.read
                  ? 'border-white/10 bg-[#0d0d0f] opacity-75'
                  : 'border-[#f7d825]/50 bg-[#18160d]'
              }`}
            >
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  {!n.read && <span className="h-2 w-2 rounded-full bg-[#f7d825]" />}
                  {isAr ? n.titleAr : n.titleEn}
                </p>
                <p className="text-xs text-[#c7c1b2]">{isAr ? n.bodyAr : n.bodyEn}</p>
                <p className="font-mono text-[10px] text-[#a8a293]">
                  {new Date(n.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase text-[#e5c35b]">
                {n.type}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Exchange Requests */}
      {data.exchangeRequests.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#dce8f7]">
            {isAr
              ? `طلبات الاستبدال (${data.exchangeRequests.length})`
              : `Exchange Requests (${data.exchangeRequests.length})`}
          </h4>
          {data.exchangeRequests.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111113] p-4 text-xs"
            >
              <div className="space-y-1">
                <p className="font-mono font-bold text-[#e5c35b]">
                  #{req.orderNumber} — {req.phone}
                </p>
                <p className="text-[#d6d1c4]">{req.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExchangeStatus(req.id)}
                  className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                    req.status === 'done'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-yellow-500/20 text-yellow-300'
                  }`}
                >
                  {req.status === 'done'
                    ? isAr
                      ? 'تمت المتابعة'
                      : 'Done'
                    : isAr
                      ? 'جديد'
                      : 'New'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteExchangeRequest(req.id)}
                  className="rounded-lg border border-white/10 p-1.5 text-[#a8a293] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
