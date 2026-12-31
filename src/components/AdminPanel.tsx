import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  Copy,
  DollarSign,
  Download,
  Edit3,
  FolderKanban,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildWhatsAppOrderUrl,
  exportStoreBackup,
  formatMoney,
  importStoreBackup,
  playNotificationChime,
  readFileAsCompressedDataUrl,
  saveImageToDB,
} from '../lib/storage';
import type { Category, Order, Product, StoreSettings } from '../types';
import { BrandLogo } from './BrandLogo';
import { SmartImage } from './SmartImage';
import { BulkPriceManager } from './admin/BulkPriceManager';
import { ProductEditorModal } from './admin/ProductEditorModal';

type AdminTab =
  | 'overview'
  | 'notifications'
  | 'products'
  | 'prices'
  | 'categories'
  | 'orders'
  | 'settings';

export const AdminPanel: React.FC = () => {
  const {
    data,
    lang,
    adminOpen,
    setAdminOpen,
    adminAuthed,
    loginAdmin,
    logoutAdmin,
    unreadNotifications,
    upsertProduct,
    deleteProduct,
    duplicateProduct,
    upsertCategory,
    deleteCategory,
    updateSettings,
    updateOrderStatus,
    deleteOrder,
    toggleExchangeStatus,
    deleteExchangeRequest,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    replaceAllData,
    resetDemoData,
    notify,
  } = useStore();

  const isAr = lang === 'ar';
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<AdminTab>('overview');
  const [prodSearch, setProdSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [newCatAr, setNewCatAr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(data.settings);
  const [quickGroupUrl, setQuickGroupUrl] = useState(data.settings.whatsappGroupUrl || '');
  const importRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const heroFileRef = useRef<HTMLInputElement>(null);

  if (!adminOpen) return null;

  const openSettingsTab = () => {
    setSettingsDraft(data.settings);
    setTab('settings');
  };

  // Auth gate (fully opaque instant dark modal — zero bleed-through)
  if (!adminAuthed) {
    return (
      <div
        className="fixed inset-0 z-[999] flex items-center justify-center p-4"
        style={{ backgroundColor: '#050506' }}
      >
        <div
          className="relative w-full max-w-sm rounded-2xl border border-[#b8c8dc]/45 p-7 text-center text-[#f5f1e4] shadow-2xl space-y-5"
          style={{ backgroundColor: '#0d0e11' }}
        >
          <button
            type="button"
            onClick={() => setAdminOpen(false)}
            className="absolute end-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#dce8f7]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex justify-center pt-2">
            <BrandLogo size="md" />
          </div>

          <div className="space-y-1">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#b8c8dc]/40 bg-[#14171c] text-[#dce8f7]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="pt-2 text-lg font-bold">{isAr ? 'لوحة تحكم الأدمن' : 'Admin Dashboard'}</h2>
            <p className="text-xs text-[#a8a293]">
              {isAr
                ? 'أدخل كلمة المرور لإدارة المنتجات والأسعار ولينك جروب الواتس والإشعارات'
                : 'Sign in to manage products, pricing, WhatsApp group, and notifications'}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (loginAdmin(password)) {
                setAuthError('');
                setPassword('');
              } else {
                setAuthError(isAr ? 'كلمة المرور غير صحيحة' : 'Incorrect password');
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isAr ? 'كلمة المرور' : 'Password'}
              className="w-full rounded-xl border border-white/15 bg-[#121215] px-4 py-3 text-center text-sm text-white focus:border-[#b8c8dc] focus:outline-none"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] py-3 text-xs font-extrabold tracking-wider uppercase text-[#090d14] transition hover:brightness-110"
            >
              {isAr ? 'دخول للوحة الأدمن' : 'Sign In'}
            </button>
          </form>

          <p className="rounded-lg border border-[#b8c8dc]/20 bg-[#101318] px-3 py-2 font-mono text-[11px] text-[#dce8f7]/85">
            {isAr ? 'كلمة المرور الافتراضية:' : 'Default password:'} <strong>de3bs2026</strong>
          </p>
        </div>
      </div>
    );
  }

  const pricedCount = data.products.filter((p) => p.price && p.price > 0).length;
  const unpricedCount = data.products.length - pricedCount;
  const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;

  const filteredProducts = data.products.filter((p) => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return true;
    return [p.nameAr, p.nameEn, p.sku].join(' ').toLowerCase().includes(q);
  });

  const tabs: Array<{
    id: AdminTab;
    labelAr: string;
    labelEn: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: LayoutDashboard },
    {
      id: 'notifications',
      labelAr: 'الإشعارات',
      labelEn: 'Notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { id: 'orders', labelAr: 'الطلبات', labelEn: 'Orders', icon: ShoppingBag, badge: pendingOrders },
    { id: 'products', labelAr: 'المنتجات', labelEn: 'Products', icon: Package },
    { id: 'prices', labelAr: 'تسعير سريع', labelEn: 'Bulk Prices', icon: DollarSign },
    { id: 'categories', labelAr: 'الأقسام', labelEn: 'Categories', icon: FolderKanban },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings },
  ];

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

  const handleExport = async () => {
    const json = await exportStoreBackup(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `de3bs-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(isAr ? 'تم تنزيل نسخة احتياطية كاملة' : 'Backup exported', 'success');
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      const txt = await file.text();
      const restored = await importStoreBackup(txt);
      replaceAllData(restored);
      setSettingsDraft(restored.settings);
      setQuickGroupUrl(restored.settings.whatsappGroupUrl || '');
      notify(isAr ? 'تم استعادة النسخة الاحتياطية بنجاح!' : 'Backup restored!', 'success');
    } catch {
      notify(isAr ? 'ملف النسخة الاحتياطية غير صالح' : 'Invalid backup file', 'error');
    }
  };

  const handleAssetUpload = async (file: File | undefined, key: 'logoImage' | 'heroImage') => {
    if (!file) return;
    const dataUrl = await readFileAsCompressedDataUrl(file, key === 'logoImage' ? 600 : 1600);
    const ref = await saveImageToDB(dataUrl);
    setSettingsDraft((prev) => ({ ...prev, [key]: ref }));
    updateSettings({ [key]: ref });
    notify(isAr ? 'تم تحديث الصورة' : 'Image updated', 'success');
  };

  const statusLabels: Record<Order['status'], { ar: string; en: string; cls: string }> = {
    pending: { ar: 'قيد الانتظار', en: 'Pending', cls: 'bg-yellow-500/20 text-yellow-300' },
    confirmed: { ar: 'مؤكد', en: 'Confirmed', cls: 'bg-blue-500/20 text-blue-300' },
    shipped: { ar: 'تم الشحن', en: 'Shipped', cls: 'bg-purple-500/20 text-purple-300' },
    delivered: { ar: 'تم التسليم', en: 'Delivered', cls: 'bg-emerald-500/20 text-emerald-300' },
    cancelled: { ar: 'ملغي', en: 'Cancelled', cls: 'bg-red-500/20 text-red-300' },
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#060607] text-[#f5f1e4]">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b8c8dc]/25 bg-[#0b0b0c] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" animated={true} />
          <span className="rounded-full border border-[#b8c8dc]/40 bg-[#14171c] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#dce8f7]">
            ADMIN
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Notifications Bell */}
          <button
            type="button"
            onClick={() => setTab('notifications')}
            title={isAr ? 'الإشعارات' : 'Notifications'}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#dce8f7] transition hover:border-[#d4af37]"
          >
            {unreadNotifications > 0 ? (
              <BellRing className="h-4 w-4 text-[#f7d825] animate-bell-ring" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f7d825] px-1 font-mono text-[9px] font-extrabold text-black">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setEditingProduct(null)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-3.5 py-2 text-xs font-bold text-[#050505] transition hover:bg-[#f7d825]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isAr ? 'منتج جديد' : 'Add Product'}</span>
          </button>

          <button
            type="button"
            onClick={logoutAdmin}
            title={isAr ? 'تسجيل خروج' : 'Logout'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#a8a293] hover:border-red-400 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAdminOpen(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 px-3.5 py-2 text-xs font-semibold text-[#e5c35b] hover:bg-[#d4af37]/15"
          >
            <X className="h-3.5 w-3.5" />
            <span>{isAr ? 'العودة للمتجر' : 'Storefront'}</span>
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
        {/* Sidebar / Mobile tabs */}
        <aside className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-[#0a0a0b] p-2 md:w-56 md:flex-col md:border-b-0 md:border-e md:p-3 no-scrollbar">
          {tabs.map(({ id, labelAr, labelEn, icon: Icon, badge }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => (id === 'settings' ? openSettingsTab() : setTab(id))}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition md:w-full ${
                  active
                    ? 'bg-[#d4af37] text-[#050505]'
                    : 'text-[#bfb9ab] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{isAr ? labelAr : labelEn}</span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`ms-auto rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active ? 'bg-black text-[#f7d825]' : 'bg-[#f7d825] text-black'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: isAr ? 'إجمالي المنتجات' : 'Total Products', val: data.products.length },
                    { label: isAr ? 'إشعارات غير مقروءة' : 'Unread Alerts', val: unreadNotifications },
                    { label: isAr ? 'بدون سعر حالياً' : 'Unpriced Items', val: unpricedCount },
                    { label: isAr ? 'الطلبات الواردة' : 'Total Orders', val: data.orders.length },
                  ].map((kpi, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[#b8c8dc]/20 bg-[#111113] p-4 space-y-1"
                    >
                      <p className="text-[11px] text-[#a8a293]">{kpi.label}</p>
                      <p className="font-mono text-2xl font-bold text-[#dce8f7]">{kpi.val}</p>
                    </div>
                  ))}
                </div>

                {/* Quick WhatsApp Group Link Control Card */}
                <div className="rounded-2xl border border-[#25d366]/35 bg-[#0e1511] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#4be384]">
                      <Link2 className="h-4 w-4" />
                      <h3 className="text-sm font-bold">
                        {isAr ? 'لينك جروب الواتساب (التواصل وتأكيد الحجز)' : 'WhatsApp Group Invite Link'}
                      </h3>
                    </div>
                    <span className="rounded-full bg-[#25d366]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#4be384]">
                      {data.settings.whatsappMode === 'number'
                        ? isAr
                          ? 'الوضع: رقم مباشر'
                          : 'Mode: Direct Number'
                        : isAr
                          ? 'الوضع: جروب واتساب'
                          : 'Mode: WhatsApp Group'}
                    </span>
                  </div>
                  <p className="text-xs text-[#b8cabd]">
                    {isAr
                      ? 'حط رابط جروب الواتساب هنا. أي عميل يعمل طلب أو استبدال، رسالته بتتنسخ تلقائي ويتحول للجروب عشان يبعتلك وتأكد الحجز، وبيوصلك إشعار فوري هنا!'
                      : 'Paste your WhatsApp Group invite link. Orders notify you live here and auto-copy for the customer to paste into the group.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={quickGroupUrl}
                      dir="ltr"
                      onChange={(e) => setQuickGroupUrl(e.target.value)}
                      placeholder="https://chat.whatsapp.com/XXXXXXXXXXXX"
                      className="flex-1 min-w-[240px] rounded-xl border border-[#25d366]/35 bg-[#090d0a] px-3.5 py-2.5 font-mono text-xs text-white focus:border-[#25d366] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({
                          whatsappMode: 'group',
                          whatsappGroupUrl: quickGroupUrl.trim(),
                        });
                        notify(
                          isAr ? 'تم حفظ رابط جروب الواتساب وتفعيله!' : 'WhatsApp group link saved!',
                          'success'
                        );
                      }}
                      className="rounded-full bg-[#25d366] px-5 py-2.5 text-xs font-bold text-[#050505] hover:brightness-105"
                    >
                      {isAr ? 'حفظ الرابط وتفعيله' : 'Save Group Link'}
                    </button>
                  </div>
                </div>

                {/* Quick Pricing Action Card */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/40 bg-gradient-to-l from-[#1a1609] to-[#0f0f11] p-5">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#f5dc82]">
                      {isAr
                        ? 'جاهز لإضافة الأسعار أو صور جديدة؟'
                        : 'Ready to set prices or upload more photos?'}
                    </h3>
                    <p className="text-xs text-[#c7c1b2]">
                      {isAr
                        ? `الوضع الحالي: ${
                            data.settings.priceMode === 'hidden'
                              ? 'الأسعار مخفية (قريباً)'
                              : data.settings.priceMode === 'on_request'
                                ? 'السعر عند الطلب'
                                : 'الأسعار ظاهرة للعملاء'
                          } — (${pricedCount} مسعر / ${unpricedCount} بدون سعر)`
                        : `Current price mode: ${data.settings.priceMode}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('prices')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505]"
                    >
                      <DollarSign className="h-4 w-4" />
                      <span>{isAr ? 'فتح جدول التسعير' : 'Bulk Price Manager'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('notifications')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#b8c8dc]/50 px-5 py-2.5 text-xs font-semibold text-[#dce8f7]"
                    >
                      <Bell className="h-4 w-4" />
                      <span>{isAr ? 'مركز الإشعارات' : 'Notifications'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Theme Switcher */}
                <div className="rounded-2xl border border-white/10 bg-[#111113] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#e5c35b]">
                    <Palette className="h-4 w-4" />
                    <h3 className="text-sm font-bold">
                      {isAr ? 'ستايل المتجر (تبديل فوري)' : 'Storefront Theme Preset'}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ theme: 'obsidian-gold' });
                        notify(isAr ? 'تم تفعيل ستايل الأسود والذهبي' : 'Obsidian Gold activated', 'gold');
                      }}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-start transition ${
                        data.settings.theme === 'obsidian-gold'
                          ? 'border-[#d4af37] bg-[#19160d]'
                          : 'border-white/10 bg-[#0b0b0c]'
                      }`}
                    >
                      <span className="h-9 w-9 shrink-0 rounded-full border border-[#d4af37] bg-[#050505]" />
                      <div>
                        <p className="text-xs font-bold text-white">Obsidian Gold (Dark Luxury)</p>
                        <p className="text-[11px] text-[#a8a293]">
                          {isAr ? 'أسود ملكي مع كروم وذهبي فاخر' : 'Pure black, chrome & warm gold'}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ theme: 'stone-navy' });
                        notify(isAr ? 'تم تفعيل ستايل الفاتح والكحلي' : 'Stone Navy activated', 'gold');
                      }}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-start transition ${
                        data.settings.theme === 'stone-navy'
                          ? 'border-[#d4af37] bg-[#19160d]'
                          : 'border-white/10 bg-[#0b0b0c]'
                      }`}
                    >
                      <span className="h-9 w-9 shrink-0 rounded-full border border-[#10203f] bg-[#d5d7dc]" />
                      <div>
                        <p className="text-xs font-bold text-white">Stone Navy (Clean Editorial)</p>
                        <p className="text-[11px] text-[#a8a293]">
                          {isAr ? 'رمادي فاتح وكحلي عصري أنيق' : 'Cool stone & deep navy aesthetic'}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* NOTIFICATIONS CENTER */}
            {tab === 'notifications' && (
              <div className="space-y-5">
                {/* Alert Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#b8c8dc]/25 bg-[#111113] p-5">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">
                      {isAr ? 'إعدادات التنبيهات الفورية' : 'Live Alert Controls'}
                    </h3>
                    <p className="text-xs text-[#a8a293]">
                      {isAr
                        ? 'أي طلب حجز أو استبدال أو مشترك جديد يوصلك هنا فوراً مع صوت تنبيه وإشعار للمتصفح.'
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
                            : 'Browser Push On'
                          : isAr
                            ? 'تفعيل إشعارات المتصفح'
                            : 'Enable Browser Push'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playNotificationChime();
                        notify(isAr ? 'صوت الإشعار يعمل بنجاح 🔔' : 'Chime test OK 🔔', 'gold');
                      }}
                      className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#d6d1c4] hover:border-white/40"
                    >
                      {isAr ? 'تجربة الصوت' : 'Test Sound'}
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#e5c35b]">
                      {isAr
                        ? `سجل الإشعارات (${data.notifications.length})`
                        : `Activity Feed (${data.notifications.length})`}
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
                          {isAr ? 'مسح السجل' : 'Clear'}
                        </button>
                      )}
                    </div>
                  </div>

                  {data.notifications.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#111113] py-14 text-center text-xs text-[#a8a293]">
                      {isAr
                        ? 'لا توجد إشعارات جديدة حالياً. بمجرد ما عميل يعمل طلب أو استبدال أو اشتراك هيظهر هنا فوراً!'
                        : 'No notifications yet. New orders, exchanges, and subscribers appear here live.'}
                    </div>
                  ) : (
                    data.notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.type === 'order') setTab('orders');
                        }}
                        className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition ${
                          n.read
                            ? 'border-white/10 bg-[#0d0d0f] opacity-75'
                            : 'border-[#f7d825]/50 bg-[#18160d]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {!n.read && <span className="h-2 w-2 rounded-full bg-[#f7d825]" />}
                            <p className="text-xs sm:text-sm font-bold text-white">
                              {isAr ? n.titleAr : n.titleEn}
                            </p>
                          </div>
                          <p className="text-xs text-[#c7c1b2]">
                            {isAr ? n.bodyAr : n.bodyEn}
                          </p>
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
            )}

            {/* PRODUCTS */}
            {tab === 'products' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a8a293]" />
                    <input
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder={isAr ? 'ابحث باسم المنتج أو الكود...' : 'Search name or SKU...'}
                      className="w-full rounded-xl border border-white/15 bg-[#111113] py-2.5 ps-9 pe-3 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{isAr ? 'إضافة منتج' : 'New Product'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {filteredProducts.map((p) => {
                    const cat = data.categories.find((c) => c.id === p.categoryId);
                    const isSold = p.stockStatus === 'sold_out';
                    return (
                      <div
                        key={p.id}
                        className="flex gap-3 rounded-2xl border border-white/10 bg-[#111113] p-3"
                      >
                        <SmartImage
                          srcRef={p.images[0]}
                          alt=""
                          className="h-24 w-24 shrink-0 rounded-xl bg-[#f2f2f3] object-cover"
                        />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-bold text-white leading-snug">
                                {isAr ? p.nameAr : p.nameEn}
                              </h4>
                              <button
                                type="button"
                                onClick={() =>
                                  upsertProduct({
                                    ...p,
                                    stockStatus: isSold ? 'in_stock' : 'sold_out',
                                  })
                                }
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  isSold
                                    ? 'bg-[#f7d825] text-black'
                                    : 'bg-emerald-500/20 text-emerald-300'
                                }`}
                              >
                                {isSold ? (isAr ? 'نفذت' : 'SOLD OUT') : isAr ? 'متاح' : 'IN STOCK'}
                              </button>
                            </div>
                            <p className="font-mono text-[10px] text-[#a8a293]">
                              {p.sku} • {cat ? (isAr ? cat.nameAr : cat.nameEn) : '-'} • {p.images.length}{' '}
                              {isAr ? 'صور' : 'img'}
                            </p>
                            <p className="mt-1 font-mono text-xs text-[#e5c35b]">
                              {p.price
                                ? formatMoney(p.price, data.settings.currency)
                                : isAr
                                  ? 'بدون سعر'
                                  : 'No price yet'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-2">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#d4af37]/40 px-2.5 py-1 text-[11px] font-semibold text-[#e5c35b] hover:bg-[#d4af37]/15"
                            >
                              <Edit3 className="h-3 w-3" />
                              {isAr ? 'تعديل' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                duplicateProduct(p.id);
                                notify(isAr ? 'تم نسخ المنتج' : 'Duplicated', 'gold');
                              }}
                              className="rounded-lg border border-white/15 p-1.5 text-[#a8a293] hover:text-white"
                              title={isAr ? 'نسخ' : 'Duplicate'}
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(isAr ? 'حذف هذا المنتج نهائياً؟' : 'Delete product?')) {
                                  deleteProduct(p.id);
                                  notify(isAr ? 'تم حذف المنتج' : 'Deleted', 'gold');
                                }
                              }}
                              className="rounded-lg border border-white/15 p-1.5 text-[#a8a293] hover:text-red-400"
                              title={isAr ? 'حذف' : 'Delete'}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BULK PRICES */}
            {tab === 'prices' && <BulkPriceManager />}

            {/* CATEGORIES */}
            {tab === 'categories' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCatAr.trim() && !newCatEn.trim()) return;
                    const cat: Category = {
                      id: `cat-${Date.now()}`,
                      slug: (newCatEn || newCatAr).toLowerCase().replace(/\s+/g, '-'),
                      nameAr: newCatAr.trim() || newCatEn.trim(),
                      nameEn: (newCatEn.trim() || newCatAr.trim()).toUpperCase(),
                      showOnHome: true,
                      order: data.categories.length + 1,
                    };
                    upsertCategory(cat);
                    setNewCatAr('');
                    setNewCatEn('');
                    notify(isAr ? 'تمت إضافة القسم' : 'Category added', 'success');
                  }}
                  className="flex flex-wrap gap-2.5 rounded-2xl border border-[#d4af37]/25 bg-[#111113] p-4"
                >
                  <input
                    value={newCatAr}
                    onChange={(e) => setNewCatAr(e.target.value)}
                    placeholder={isAr ? 'اسم القسم (عربي)' : 'Arabic name'}
                    className="flex-1 min-w-[160px] rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                  />
                  <input
                    value={newCatEn}
                    onChange={(e) => setNewCatEn(e.target.value)}
                    placeholder={isAr ? 'اسم القسم (إنجليزي)' : 'English name'}
                    dir="ltr"
                    className="flex-1 min-w-[160px] rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505]"
                  >
                    + {isAr ? 'إضافة قسم' : 'Add'}
                  </button>
                </form>

                <div className="space-y-2.5">
                  {data.categories.map((cat) => {
                    const count = data.products.filter((p) => p.categoryId === cat.id).length;
                    return (
                      <div
                        key={cat.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111113] px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-white">{cat.nameAr}</p>
                          <p className="font-mono text-[10px] text-[#a8a293]">
                            {cat.nameEn} • {count} {isAr ? 'منتج' : 'items'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#cfcac0]">
                            <input
                              type="checkbox"
                              checked={cat.showOnHome}
                              onChange={(e) =>
                                upsertCategory({ ...cat, showOnHome: e.target.checked })
                              }
                              className="accent-[#d4af37]"
                            />
                            {isAr ? 'ظاهر بالرئيسية' : 'On Home'}
                          </label>
                          <button
                            type="button"
                            onClick={() => deleteCategory(cat.id)}
                            className="rounded-lg border border-white/15 p-1.5 text-[#a8a293] hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ORDERS */}
            {tab === 'orders' && (
              <div className="space-y-4">
                {data.orders.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#111113] py-16 text-center text-sm text-[#a8a293]">
                    {isAr
                      ? 'لا توجد طلبات مسجلة حتى الآن. أي طلب من السلة سيظهر هنا فوراً مع إشعار!'
                      : 'No orders yet. Customer orders will appear here live with alerts.'}
                  </div>
                ) : (
                  data.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-white/10 bg-[#111113] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#e5c35b]">
                            #{ord.orderNumber}
                          </p>
                          <p className="text-[11px] text-[#a8a293]">
                            {new Date(ord.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              updateOrderStatus(ord.id, e.target.value as Order['status'])
                            }
                            className={`rounded-full border border-white/15 px-3 py-1 text-xs font-bold focus:outline-none ${statusLabels[ord.status].cls}`}
                          >
                            {(Object.keys(statusLabels) as Order['status'][]).map((st) => (
                              <option key={st} value={st} className="bg-[#0b0b0c] text-white">
                                {isAr ? statusLabels[st].ar : statusLabels[st].en}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => deleteOrder(ord.id)}
                            className="rounded-lg border border-white/10 p-1.5 text-[#a8a293] hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                        <div className="space-y-1 text-[#d6d1c4]">
                          <p>
                            <strong className="text-[#a8a293]">{isAr ? 'العميل:' : 'Name:'}</strong>{' '}
                            {ord.customerName}
                          </p>
                          <p>
                            <strong className="text-[#a8a293]">{isAr ? 'الموبايل:' : 'Phone:'}</strong>{' '}
                            <span className="font-mono">{ord.phone}</span>
                          </p>
                          <p>
                            <strong className="text-[#a8a293]">{isAr ? 'العنوان:' : 'Address:'}</strong>{' '}
                            {ord.governorate} — {ord.address}
                          </p>
                          {ord.notes && (
                            <p>
                              <strong className="text-[#a8a293]">{isAr ? 'ملاحظات:' : 'Notes:'}</strong>{' '}
                              {ord.notes}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5 rounded-xl bg-[#0a0a0b] p-3">
                          {ord.items.map((it, idx) => (
                            <p key={idx} className="flex justify-between gap-2 text-[11px]">
                              <span>
                                {isAr ? it.nameAr : it.nameEn} ({it.size}) ×{it.quantity}
                              </span>
                              <span className="font-mono text-[#e5c35b]">
                                {it.unitPrice !== null
                                  ? formatMoney(it.unitPrice * it.quantity, data.settings.currency)
                                  : isAr
                                    ? 'عند التأكيد'
                                    : 'TBD'}
                              </span>
                            </p>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="font-mono text-xs text-[#e5c35b]">
                          {ord.hasUnpricedItems || ord.subtotal === null
                            ? isAr
                              ? 'الإجمالي: يتم تحديده مع العميل'
                              : 'Subtotal: TBD'
                            : `${isAr ? 'الإجمالي:' : 'Total:'} ${formatMoney(ord.subtotal, data.settings.currency)}`}
                        </span>
                        <a
                          href={buildWhatsAppOrderUrl(
                            ord.phone.startsWith('2') ? ord.phone : `2${ord.phone}`,
                            isAr
                              ? `أهلاً ${ord.customerName}، تم تأكيد حجز طلبك رقم #${ord.orderNumber} من ${data.settings.brandName}`
                              : `Hi ${ord.customerName}, your ${data.settings.brandName} order #${ord.orderNumber} is confirmed!`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#25d366] px-4 py-1.5 text-xs font-bold text-[#050505]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {isAr ? 'تأكيد الحجز للعميل واتساب' : 'Confirm via WhatsApp'}
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* SETTINGS */}
            {tab === 'settings' && (
              <div className="space-y-5">
                {/* WhatsApp Group & Mode Settings */}
                <div className="rounded-2xl border border-[#25d366]/35 bg-[#0e1511] p-5 space-y-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#4be384]">
                    <MessageCircle className="h-4 w-4" />
                    {isAr ? 'إعدادات التواصل والواتساب' : 'WhatsApp & Group Settings'}
                  </h3>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSettingsDraft((s) => ({ ...s, whatsappMode: 'group' }))}
                      className={`rounded-xl border px-4 py-3 text-xs font-bold transition ${
                        settingsDraft.whatsappMode !== 'number'
                          ? 'border-[#25d366] bg-[#25d366] text-[#050505]'
                          : 'border-white/15 bg-[#090d0a] text-[#d6d1c4]'
                      }`}
                    >
                      {isAr ? 'جروب واتساب (يرسلوا الطلب وتأكد الحجز)' : 'WhatsApp Group Invite'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsDraft((s) => ({ ...s, whatsappMode: 'number' }))}
                      className={`rounded-xl border px-4 py-3 text-xs font-bold transition ${
                        settingsDraft.whatsappMode === 'number'
                          ? 'border-[#25d366] bg-[#25d366] text-[#050505]'
                          : 'border-white/15 bg-[#090d0a] text-[#d6d1c4]'
                      }`}
                    >
                      {isAr ? 'شات مباشر برقم هاتف' : 'Direct Phone Number'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-[#b8cabd]">
                        {isAr ? 'لينك جروب الواتساب' : 'WhatsApp Group URL'}
                      </label>
                      <input
                        value={settingsDraft.whatsappGroupUrl}
                        dir="ltr"
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, whatsappGroupUrl: e.target.value }))
                        }
                        placeholder="https://chat.whatsapp.com/..."
                        className="w-full rounded-lg border border-white/15 bg-[#090d0a] px-3 py-2.5 font-mono text-xs focus:border-[#25d366] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#b8cabd]">
                        {isAr ? 'رقم واتساب احتياطي / مباشر' : 'Backup Direct WhatsApp Number'}
                      </label>
                      <input
                        value={settingsDraft.whatsappNumber}
                        dir="ltr"
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, whatsappNumber: e.target.value }))
                        }
                        placeholder="2010XXXXXXXX"
                        className="w-full rounded-lg border border-white/15 bg-[#090d0a] px-3 py-2.5 font-mono text-xs focus:border-[#25d366] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* General Store Settings */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#111113] p-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'اسم البراند' : 'Brand Name'}</label>
                    <input
                      value={settingsDraft.brandName}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, brandName: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'العملة' : 'Currency'}</label>
                    <input
                      value={settingsDraft.currency}
                      dir="ltr"
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, currency: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2.5 font-mono text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'رابط إنستجرام' : 'Instagram URL'}</label>
                    <input
                      value={settingsDraft.instagramUrl}
                      dir="ltr"
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, instagramUrl: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'رابط تيك توك' : 'TikTok URL'}</label>
                    <input
                      value={settingsDraft.tiktokUrl}
                      dir="ltr"
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, tiktokUrl: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#a8a293]">
                      {isAr ? 'نص الشريط المتحرك أعلى الموقع (عربي)' : 'Top Announcement Bar (AR)'}
                    </label>
                    <input
                      value={settingsDraft.announcementAr}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, announcementAr: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">
                      {isAr ? 'لوجو مخصص (أو اتركه فارغاً للوجو الكروم المتحرك)' : 'Custom Logo (blank = animated chrome)'}
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => logoFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/40 px-3 py-2 text-xs text-[#e5c35b]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {isAr ? 'رفع لوجو' : 'Upload Logo'}
                      </button>
                      {settingsDraft.logoImage && (
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsDraft((s) => ({ ...s, logoImage: '' }));
                            updateSettings({ logoImage: '' });
                          }}
                          className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#a8a293]"
                        >
                          {isAr ? 'رجوع للكروم المتحرك' : 'Use Chrome Logo'}
                        </button>
                      )}
                      <input
                        ref={logoFileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(e.target.files?.[0], 'logoImage')}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[#a8a293]">
                      {isAr ? 'صورة البانر الرئيسي (Hero)' : 'Hero Banner Image'}
                    </label>
                    <button
                      type="button"
                      onClick={() => heroFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/40 px-3 py-2 text-xs text-[#e5c35b]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {isAr ? 'تغيير صورة البانر' : 'Change Hero'}
                    </button>
                    <input
                      ref={heroFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAssetUpload(e.target.files?.[0], 'heroImage')}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs text-[#a8a293]">
                      {isAr ? 'كلمة مرور لوحة الأدمن' : 'Admin Password'}
                    </label>
                    <input
                      value={settingsDraft.adminPassword}
                      dir="ltr"
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, adminPassword: e.target.value }))
                      }
                      className="w-full max-w-xs rounded-lg border border-white/15 bg-[#0a0a0b] px-3 py-2 font-mono text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings(settingsDraft);
                        setQuickGroupUrl(settingsDraft.whatsappGroupUrl || '');
                        notify(isAr ? 'تم حفظ كل إعدادات المتجر بنجاح!' : 'Settings saved!', 'success');
                      }}
                      className="rounded-full bg-[#d4af37] px-7 py-3 text-xs font-bold text-[#050505] hover:bg-[#f7d825]"
                    >
                      {isAr ? 'حفظ جميع الإعدادات' : 'Save All Settings'}
                    </button>
                  </div>
                </div>

                {/* Backup & Restore */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111113] p-5">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">
                      {isAr ? 'نسخ احتياطي واستعادة كاملة (شامل الصور)' : 'Backup & Restore'}
                    </h4>
                    <p className="text-xs text-[#a8a293]">
                      {isAr
                        ? 'احفظ نسخة JSON من كل منتجاتك وأسعارك وصورك في أي وقت.'
                        : 'Export or import all products, prices, images, and settings as JSON.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExport}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/50 px-4 py-2 text-xs font-semibold text-[#e5c35b]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {isAr ? 'تصدير نسخة' : 'Export'}
                    </button>
                    <button
                      type="button"
                      onClick={() => importRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {isAr ? 'استعادة نسخة' : 'Import'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(isAr ? 'إعادة ضبط المتجر للبيانات الافتراضية؟' : 'Reset all demo data?')) {
                          resetDemoData();
                          notify(isAr ? 'تمت إعادة الضبط' : 'Reset complete', 'gold');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isAr ? 'إعادة ضبط' : 'Reset'}
                    </button>
                    <input
                      ref={importRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => handleImport(e.target.files?.[0])}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Product Editor Modal */}
      {editingProduct !== undefined && (
        <ProductEditorModal
          initial={editingProduct}
          onClose={() => setEditingProduct(undefined)}
          onSave={(prod) => {
            upsertProduct(prod);
            setEditingProduct(undefined);
            notify(isAr ? 'تم حفظ المنتج بنجاح!' : 'Product saved!', 'success');
          }}
        />
      )}
    </div>
  );
};
