import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Copy,
  DollarSign,
  Download,
  Edit3,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { uploadImageToSupabase } from '../lib/dbMappers';
import {
  buildWhatsAppOrderUrl,
  exportStoreBackup,
  formatMoney,
  importStoreBackup,
  isRealWhatsAppGroupUrl,
  readFileAsCompressedDataUrl,
  saveImageToDB,
} from '../lib/storage';
import type { Category, Order, OrderStatus, Product, StoreSettings } from '../types';
import { BrandLogo } from './BrandLogo';
import { ORDER_STATUS_META } from './OrderTrackingModal';
import { SmartImage } from './SmartImage';
import { BulkPriceManager } from './admin/BulkPriceManager';
import { OffersAlertsAdminTab } from './admin/OffersAlertsAdminTab';
import { ProductEditorModal } from './admin/ProductEditorModal';

type AdminTab =
  | 'overview'
  | 'notifications'
  | 'orders'
  | 'products'
  | 'prices'
  | 'categories'
  | 'settings';

export const AdminPanel: React.FC = () => {
  const {
    data,
    cloudReady,
    adminClaimed,
    adminEmail,
    lang,
    adminOpen,
    setAdminOpen,
    adminAuthed,
    loginAdmin,
    setupInitialOwner,
    changeAdminCredentials,
    logoutAdmin,
    unreadNotifications,
    upsertProduct,
    deleteProduct,
    duplicateProduct,
    upsertCategory,
    deleteCategory,
    updateSettings,
    updateOrderTracking,
    deleteOrder,
    replaceAllData,
    resetDemoData,
    notify,
  } = useStore();

  const isAr = lang === 'ar';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [prodSearch, setProdSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [newCatAr, setNewCatAr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(data.settings);

  // Dual WhatsApp control state (booking number + follow group URL)
  const [quickGroupUrl, setQuickGroupUrl] = useState(data.settings.whatsappGroupUrl || '');
  const [quickWaNumber, setQuickWaNumber] = useState(data.settings.whatsappNumber || '');

  // Change username / password state
  const [curPw, setCurPw] = useState('');
  const [newUser, setNewUser] = useState(adminEmail || '');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  // Per-order tracking draft state
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { status: OrderStatus; trackingCode: string; trackingNote: string }>
  >({});

  const importRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const heroFileRef = useRef<HTMLInputElement>(null);

  if (!adminOpen) return null;

  const openSettingsTab = () => {
    setSettingsDraft(data.settings);
    setNewUser(adminEmail || '');
    setTab('settings');
  };

  // Real Supabase Auth Login / One-time Owner Setup Gate (zero hardcoded secrets!)
  if (!adminAuthed) {
    const isSetup = adminClaimed === false;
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
            onClick={() => {
              setAdminOpen(false);
              if (window.location.hash.toLowerCase().includes('admin')) {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
              }
            }}
            aria-label="Close"
            className="absolute end-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#dce8f7]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex justify-center pt-2">
            <BrandLogo size="md" spinMode="spin-header" />
          </div>

          <div className="space-y-1">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#b8c8dc]/40 bg-[#14171c] text-[#dce8f7]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="pt-2 text-lg font-bold">
              {isSetup
                ? isAr
                  ? 'اختر اليوزر والباسورد الخاص بيك'
                  : 'Set Your Admin Login'
                : isAr
                  ? 'بوابة الإدارة الخاصة'
                  : 'Restricted Admin Access'}
            </h2>
            <p className="text-xs text-[#a8a293]">
              {isSetup
                ? isAr
                  ? 'حط اسم المستخدم وكلمة المرور اللي عاوزهم — مرة واحدة فقط وبيتشفّروا على السيرفر.'
                  : 'Choose your username and password once — encrypted securely on the server.'
                : isAr
                  ? 'ادخل باسم المستخدم وكلمة المرور للوصول للوحة De3bs'
                  : 'Sign in with your username and password'}
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError('');
              if (isSetup) {
                if (username.trim().length < 3) {
                  setAuthError(isAr ? 'اليوزر يجب أن يكون 3 أحرف على الأقل' : 'Username min 3 chars');
                  return;
                }
                if (password.length < 6) {
                  setAuthError(isAr ? 'الباسورد يجب أن يكون 6 أحرف على الأقل' : 'Min 6 characters');
                  return;
                }
                if (password !== setupConfirm) {
                  setAuthError(isAr ? 'الباسورد وتأكيده غير متطابقين' : 'Passwords do not match');
                  return;
                }
                setAuthBusy(true);
                const res = await setupInitialOwner(username, password);
                setAuthBusy(false);
                if (!res.ok) {
                  setAuthError(res.error || (isAr ? 'فشل الحفظ' : 'Setup failed'));
                } else {
                  setPassword('');
                  setSetupConfirm('');
                }
                return;
              }
              setAuthBusy(true);
              const res = await loginAdmin(username, password);
              setAuthBusy(false);
              if (res.ok) {
                setAuthError('');
                setPassword('');
              } else {
                setAuthError(res.error || (isAr ? 'اليوزر أو الباسورد غير صحيح' : 'Invalid login'));
              }
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              dir="ltr"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isAr ? 'اسم المستخدم (Username)' : 'Username'}
              className="w-full rounded-xl border border-white/15 bg-[#121215] px-4 py-3 text-center text-sm text-white focus:border-[#b8c8dc] focus:outline-none"
            />
            <input
              type="password"
              required
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isAr ? 'كلمة المرور (Password)' : 'Password'}
              className="w-full rounded-xl border border-white/15 bg-[#121215] px-4 py-3 text-center text-sm text-white focus:border-[#b8c8dc] focus:outline-none"
            />
            {isSetup && (
              <input
                type="password"
                required
                autoComplete="new-password"
                value={setupConfirm}
                onChange={(e) => setSetupConfirm(e.target.value)}
                placeholder={isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                className="w-full rounded-xl border border-white/15 bg-[#121215] px-4 py-3 text-center text-sm text-white focus:border-[#b8c8dc] focus:outline-none"
              />
            )}
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] py-3 text-xs font-extrabold tracking-wider uppercase text-[#090d14] transition hover:brightness-110 disabled:opacity-60"
            >
              {authBusy
                ? isAr
                  ? 'جاري التحقق...'
                  : 'Working...'
                : isSetup
                  ? isAr
                    ? 'حفظ اليوزر والباسورد والدخول'
                    : 'Save Login & Enter'
                  : isAr
                    ? 'دخول آمن'
                    : 'Sign In'}
            </button>
          </form>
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

  const getOrderDraft = (ord: Order) =>
    orderDrafts[ord.id] || {
      status: ord.status,
      trackingCode: ord.trackingCode || '',
      trackingNote: ord.trackingNote || '',
    };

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
      labelAr: 'عروض وإشعارات',
      labelEn: 'Offers & Alerts',
      icon: Bell,
      badge: unreadNotifications,
    },
    { id: 'orders', labelAr: 'الطلبات والتتبع', labelEn: 'Orders & Tracking', icon: ShoppingBag, badge: pendingOrders },
    { id: 'products', labelAr: 'المنتجات', labelEn: 'Products', icon: Package },
    { id: 'prices', labelAr: 'تسعير سريع', labelEn: 'Bulk Prices', icon: DollarSign },
    { id: 'categories', labelAr: 'الأقسام', labelEn: 'Categories', icon: FolderKanban },
    { id: 'settings', labelAr: 'الأمان والإعدادات', labelEn: 'Security & Settings', icon: Settings },
  ];

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw && newPw !== confirmPw) {
      notify(isAr ? 'كلمة المرور الجديدة وتأكيدها غير متطابقين' : 'Passwords do not match', 'error');
      return;
    }
    setPwBusy(true);
    const res = await changeAdminCredentials(curPw, newUser || adminEmail || 'admin', newPw);
    setPwBusy(false);
    if (!res.ok) {
      notify(res.error || (isAr ? 'فشل تحديث البيانات' : 'Update failed'), 'error');
      return;
    }
    setCurPw('');
    setNewPw('');
    setConfirmPw('');
    notify(isAr ? 'تم تحديث اليوزر والباسورد على السيرفر بنجاح!' : 'Credentials updated!', 'success');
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
      setQuickWaNumber(restored.settings.whatsappNumber || '');
      notify(isAr ? 'تم استعادة النسخة الاحتياطية بنجاح!' : 'Backup restored!', 'success');
    } catch {
      notify(isAr ? 'ملف النسخة الاحتياطية غير صالح' : 'Invalid backup file', 'error');
    }
  };

  const handleAssetUpload = async (file: File | undefined, key: 'logoImage' | 'heroImage') => {
    if (!file) return;
    try {
      const ref = await uploadImageToSupabase(file, key === 'logoImage' ? 'branding' : 'hero');
      setSettingsDraft((prev) => ({ ...prev, [key]: ref }));
      updateSettings({ [key]: ref });
      notify(isAr ? 'تم رفع وتحديث الصورة سحابياً لكل العملاء!' : 'Image uploaded live!', 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : isAr ? 'فشل رفع الصورة إلى السحابة' : 'Upload failed',
        'error'
      );
    }
  };

  const closeAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash.toLowerCase().includes('admin')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#060607] text-[#f5f1e4]">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b8c8dc]/25 bg-[#0b0b0c] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" spinMode="spin-header" />
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-300">
            {cloudReady ? 'CLOUD LIVE' : 'ADMIN'}
          </span>
          {adminEmail && (
            <span className="hidden lg:inline font-mono text-[10px] text-[#a8a293]">
              {adminEmail}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('notifications')}
            title={isAr ? 'العروض والإشعارات' : 'Offers & Alerts'}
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
            onClick={closeAdmin}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 px-3.5 py-2 text-xs font-semibold text-[#e5c35b] hover:bg-[#d4af37]/15"
          >
            <X className="h-3.5 w-3.5" />
            <span>{isAr ? 'العودة للمتجر' : 'Storefront'}</span>
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
        <aside className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-[#0a0a0b] p-2 md:w-60 md:flex-col md:border-b-0 md:border-e md:p-3 no-scrollbar">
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

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: isAr ? 'إجمالي المنتجات' : 'Total Products', val: data.products.length },
                    { label: isAr ? 'إشعارات غير مقروءة' : 'Unread Alerts', val: unreadNotifications },
                    { label: isAr ? 'العروض النشطة' : 'Active Offers', val: data.offers.filter((o) => o.active).length },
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

                {/* Dual WhatsApp Control: Separate Booking Number + Follow Group */}
                <div className="rounded-2xl border border-[#25d366]/35 bg-[#0e1511] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#4be384]">
                      <Link2 className="h-4 w-4" />
                      <h3 className="text-sm font-bold">
                        {isAr
                          ? 'إعدادات واتساب (رقم الحجز والطلبات + جروب المتابعة)'
                          : 'WhatsApp Control (Booking Number + Follow Group)'}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isRealWhatsAppGroupUrl(quickGroupUrl)
                          ? 'bg-[#25d366]/20 text-[#4be384]'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {isRealWhatsAppGroupUrl(quickGroupUrl)
                        ? isAr
                          ? 'زرار جروب المتابعة: مفعل'
                          : 'Group Button: Live'
                        : isAr
                          ? 'زرار الجروب: مخفي (أضف كود الدعوة)'
                          : 'Group Button: Hidden'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <MessageCircle className="h-3.5 w-3.5 text-[#4be384]" />
                        {isAr ? 'رقم واتساب للحجز والطلبات' : 'Booking / Orders WhatsApp'}
                      </label>
                      <input
                        value={quickWaNumber}
                        dir="ltr"
                        onChange={(e) => setQuickWaNumber(e.target.value)}
                        placeholder="2010XXXXXXXX"
                        className="w-full rounded-xl border border-[#25d366]/35 bg-[#090d0a] px-3.5 py-2.5 font-mono text-xs text-white focus:border-[#25d366] focus:outline-none"
                      />
                      <p className="text-[10px] text-[#9ecfb0]">
                        {isAr
                          ? 'كل طلبات الشراء والاستفسارات بتتحول على الرقم ده مباشرة.'
                          : 'All orders, inquiries & exchanges route directly to this number.'}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Users className="h-3.5 w-3.5 text-[#4be384]" />
                        {isAr ? 'لينك جروب واتساب لمتابعة الجديد' : 'Follow Updates WhatsApp Group'}
                      </label>
                      <input
                        value={quickGroupUrl}
                        dir="ltr"
                        onChange={(e) => setQuickGroupUrl(e.target.value)}
                        placeholder="https://chat.whatsapp.com/XXXXXXXXXXXX"
                        className="w-full rounded-xl border border-[#25d366]/35 bg-[#090d0a] px-3.5 py-2.5 font-mono text-xs text-white focus:border-[#25d366] focus:outline-none"
                      />
                      <p className="text-[10px] text-[#9ecfb0]">
                        {isAr
                          ? 'بيظهر زرار منفصل "اشترك في جروب واتساب لمتابعة الجديد" في الموقع.'
                          : 'Shows a separate "Join WhatsApp Group" subscribe CTA across the store.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        whatsappMode: 'number',
                        whatsappGroupUrl: quickGroupUrl.trim(),
                        whatsappNumber: quickWaNumber.trim(),
                      });
                      setSettingsDraft((s) => ({
                        ...s,
                        whatsappMode: 'number',
                        whatsappGroupUrl: quickGroupUrl.trim(),
                        whatsappNumber: quickWaNumber.trim(),
                      }));
                      notify(
                        isAr ? 'تم حفظ رقم الحجز ولينك الجروب بنجاح!' : 'WhatsApp settings saved!',
                        'success'
                      );
                    }}
                    className="rounded-full bg-[#25d366] px-6 py-2.5 text-xs font-bold text-[#050505] hover:brightness-105"
                  >
                    {isAr ? 'حفظ وتفعيل' : 'Save & Activate'}
                  </button>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/40 bg-gradient-to-l from-[#1a1609] to-[#0f0f11] p-5">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#f5dc82]">
                      {isAr ? 'تحكم كامل بالمتجر والأسعار والشحن' : 'Full Storefront & Shipping Control'}
                    </h3>
                    <p className="text-xs text-[#c7c1b2]">
                      {isAr
                        ? `الأسعار الحالية: (${pricedCount} مسعر / ${unpricedCount} بدون سعر) • لوحة الأدمن مخفية تماماً عن الزوار.`
                        : `Pricing: ${pricedCount} priced / ${unpricedCount} unpriced • Admin is hidden from public.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('prices')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505]"
                    >
                      <DollarSign className="h-4 w-4" />
                      <span>{isAr ? 'جدول التسعير' : 'Bulk Prices'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#b8c8dc]/50 px-5 py-2.5 text-xs font-semibold text-[#dce8f7]"
                    >
                      <Truck className="h-4 w-4" />
                      <span>{isAr ? 'إدارة وتتبع الطلبات' : 'Order Tracking'}</span>
                    </button>
                  </div>
                </div>

                {/* Theme Switcher */}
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

            {/* OFFERS & NOTIFICATIONS TAB */}
            {tab === 'notifications' && <OffersAlertsAdminTab />}

            {/* ORDERS & LIVE TRACKING CONTROL */}
            {tab === 'orders' && (
              <div className="space-y-4">
                {data.orders.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#111113] py-16 text-center text-sm text-[#a8a293]">
                    {isAr
                      ? 'لا توجد طلبات مسجلة حتى الآن. بمجرد ما عميل يطلب، يمكنك هنا تغيير حالته (تم التأكيد / تغليف / تم الشحن / في الطريق / تم التسليم) وكتابة رقم بوليصة الشحن ورسالة للعميل.'
                      : 'No orders yet. Once a customer orders, manage live tracking status, courier code, and customer notes right here.'}
                  </div>
                ) : (
                  data.orders.map((ord) => {
                    const draft = getOrderDraft(ord);
                    const meta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.pending;

                    return (
                      <div
                        key={ord.id}
                        className="rounded-2xl border border-white/10 bg-[#111113] p-4 sm:p-5 space-y-4"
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
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={isAr ? 'تغيير حالة الطلب' : 'Change order status'}
                              value={ord.status}
                              onChange={(e) => {
                                const nextSt = e.target.value as OrderStatus;
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: { ...draft, status: nextSt },
                                }));
                                updateOrderTracking(ord.id, {
                                  status: nextSt,
                                  trackingCode: draft.trackingCode,
                                  trackingNote: draft.trackingNote,
                                });
                                notify(
                                  isAr
                                    ? `تم تغيير حالة #${ord.orderNumber} إلى: ${ORDER_STATUS_META[nextSt].ar}`
                                    : `Order #${ord.orderNumber} → ${ORDER_STATUS_META[nextSt].en}`,
                                  'success'
                                );
                              }}
                              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold focus:outline-none ${meta.cls}`}
                            >
                              {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                                <option key={st} value={st} className="bg-[#0b0c0e] text-white">
                                  {isAr ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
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

                        {/* One-click quick status chips */}
                        <div className="flex flex-wrap gap-1.5">
                          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => {
                            const active = ord.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  setOrderDrafts((prev) => ({
                                    ...prev,
                                    [ord.id]: { ...draft, status: st },
                                  }));
                                  updateOrderTracking(ord.id, {
                                    status: st,
                                    trackingCode: draft.trackingCode,
                                    trackingNote: draft.trackingNote,
                                  });
                                  notify(
                                    isAr
                                      ? `تم تحديث #${ord.orderNumber} إلى: ${ORDER_STATUS_META[st].ar}`
                                      : `Updated #${ord.orderNumber} → ${ORDER_STATUS_META[st].en}`,
                                    'success'
                                  );
                                }}
                                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                                  active
                                    ? `${ORDER_STATUS_META[st].cls} ring-1 ring-white/40`
                                    : 'border-white/10 bg-[#0a0b0d] text-[#a8a293] hover:border-white/30 hover:text-white'
                                }`}
                              >
                                {isAr ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
                              </button>
                            );
                          })}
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
                                <strong className="text-[#a8a293]">{isAr ? 'ملاحظات العميل:' : 'Notes:'}</strong>{' '}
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

                        {/* Live Tracking Control Box */}
                        <div className="rounded-xl border border-[#b8c8dc]/20 bg-[#0b0d11] p-3.5 space-y-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#dce8f7]">
                            <Truck className="h-3.5 w-3.5 text-[#e5c35b]" />
                            {isAr
                              ? 'تحديث حالة الشحن والتتبع (تظهر فوراً للعميل عند البحث برقم الطلب)'
                              : 'Update Live Order Tracking'}
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <select
                              value={draft.status}
                              onChange={(e) => {
                                const nextSt = e.target.value as OrderStatus;
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: { ...draft, status: nextSt },
                                }));
                              }}
                              className="rounded-lg border border-white/15 bg-[#07080a] px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                            >
                              {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                                <option key={st} value={st} className="bg-[#0b0c0e] text-white">
                                  {isAr ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
                                </option>
                              ))}
                            </select>

                            <input
                              value={draft.trackingCode}
                              dir="ltr"
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: { ...draft, trackingCode: e.target.value },
                                }))
                              }
                              placeholder={isAr ? 'رقم بوليصة الشحن (اختياري)' : 'Courier tracking code'}
                              className="rounded-lg border border-white/15 bg-[#07080a] px-3 py-2 font-mono text-xs text-white focus:border-[#d4af37] focus:outline-none"
                            />
                          </div>

                          <input
                            value={draft.trackingNote}
                            onChange={(e) =>
                              setOrderDrafts((prev) => ({
                                ...prev,
                                [ord.id]: { ...draft, trackingNote: e.target.value },
                              }))
                            }
                            placeholder={
                              isAr
                                ? 'تعليق / رسالة للعميل (مثال: تم الشحن وهيوصلك بكرة الساعة 3)'
                                : 'Custom message visible to the customer...'
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#07080a] px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                updateOrderTracking(ord.id, draft);
                                notify(
                                  isAr
                                    ? `تم تحديث حالة الطلب #${ord.orderNumber}!`
                                    : `Tracking updated for #${ord.orderNumber}!`,
                                  'success'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-5 py-2 text-xs font-bold text-[#050505] hover:bg-[#f7d825]"
                            >
                              <Save className="h-3.5 w-3.5" />
                              <span>{isAr ? 'حفظ التحديث للعميل' : 'Save Tracking'}</span>
                            </button>

                            <a
                              href={buildWhatsAppOrderUrl(
                                ord.phone.startsWith('2') ? ord.phone : `2${ord.phone}`,
                                isAr
                                  ? `أهلاً ${ord.customerName}، تحديث طلبك #${ord.orderNumber} من ${data.settings.brandName}:\nالحالة: ${ORDER_STATUS_META[draft.status].ar}${
                                      draft.trackingCode ? `\nرقم البوليصة: ${draft.trackingCode}` : ''
                                    }${draft.trackingNote ? `\nملاحظة: ${draft.trackingNote}` : ''}`
                                  : `Hi ${ord.customerName}, update for your ${data.settings.brandName} order #${ord.orderNumber}: ${ORDER_STATUS_META[draft.status].en}`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 text-xs font-bold text-[#050505]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              {isAr ? 'إرسال الحالة واتساب' : 'Send Update'}
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })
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
                            {p.images.some((im) => im.startsWith('idb:')) && (
                              <p className="mt-1 rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                {isAr
                                  ? 'صور محلية فقط — اضغط تعديل وأعد رفع الصور'
                                  : 'Local-only images — re-upload in Edit'}
                              </p>
                            )}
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

            {/* SECURITY & SETTINGS */}
            {tab === 'settings' && (
              <div className="space-y-5">
                {/* Change Password (SHA-256 hashed!) */}
                <form
                  onSubmit={handlePasswordChange}
                  className="rounded-2xl border border-[#b8c8dc]/35 bg-[#101319] p-5 space-y-4"
                >
                  <div className="flex items-center gap-2 text-[#dce8f7]">
                    <KeyRound className="h-4 w-4 text-[#e5c35b]" />
                    <h3 className="text-sm font-bold">
                      {isAr ? 'تغيير اليوزر والباسورد (مشفر bcrypt على السيرفر)' : 'Change Username & Password'}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      autoComplete="username"
                      value={newUser}
                      onChange={(e) => setNewUser(e.target.value)}
                      placeholder={isAr ? 'اسم المستخدم الجديد' : 'Username'}
                      className="rounded-lg border border-white/15 bg-[#080a0d] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={curPw}
                      onChange={(e) => setCurPw(e.target.value)}
                      placeholder={isAr ? 'كلمة المرور الحالية (مطلوبة للتأكيد)' : 'Current password'}
                      className="rounded-lg border border-white/15 bg-[#080a0d] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                    <input
                      type="password"
                      minLength={6}
                      autoComplete="new-password"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      placeholder={isAr ? 'كلمة مرور جديدة (اتركها فارغة لو مش هتغيرها)' : 'New password (optional)'}
                      className="rounded-lg border border-white/15 bg-[#080a0d] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                    <input
                      type="password"
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      placeholder={isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}
                      className="rounded-lg border border-white/15 bg-[#080a0d] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwBusy}
                    className="rounded-full bg-gradient-to-b from-[#eaf2fc] via-[#b8c8dc] to-[#7f92aa] px-6 py-2.5 text-xs font-extrabold text-[#090d14] disabled:opacity-60"
                  >
                    {pwBusy
                      ? isAr
                        ? 'جاري التشفير...'
                        : 'Hashing...'
                      : isAr
                        ? 'تحديث كلمة المرور'
                        : 'Update Password'}
                  </button>
                </form>

                {/* Dual WhatsApp Booking Number & Follow Group Settings */}
                <div className="rounded-2xl border border-[#25d366]/35 bg-[#0e1511] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[#4be384]">
                      <MessageCircle className="h-4 w-4" />
                      {isAr
                        ? 'إعدادات واتساب (رقم الحجز + جروب المتابعة)'
                        : 'WhatsApp Booking Number & Follow Group'}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isRealWhatsAppGroupUrl(settingsDraft.whatsappGroupUrl)
                          ? 'bg-[#25d366]/20 text-[#4be384]'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {isRealWhatsAppGroupUrl(settingsDraft.whatsappGroupUrl)
                        ? isAr
                          ? 'زرار جروب المتابعة مفعل'
                          : 'Group CTA Live'
                        : isAr
                          ? 'أضف كود الدعوة لإظهار زرار الجروب'
                          : 'Add invite code to show group button'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-white">
                        <MessageCircle className="h-3.5 w-3.5 text-[#4be384]" />
                        {isAr ? 'رقم واتساب للحجز والطلبات' : 'Booking / Orders WhatsApp Number'}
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
                      <p className="mt-1 text-[10px] text-[#9ecfb0]">
                        {isAr
                          ? 'لاستقبال رسائل الطلبات والحجز والاستفسار والاستبدال.'
                          : 'Receives customer orders, product inquiries, and exchange requests.'}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-white">
                        <Users className="h-3.5 w-3.5 text-[#4be384]" />
                        {isAr ? 'لينك جروب واتساب لمتابعة الجديد' : 'Follow Updates WhatsApp Group URL'}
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
                      <p className="mt-1 text-[10px] text-[#9ecfb0]">
                        {isAr
                          ? 'زرار منفصل في الواجهة لاشتراك العملاء في جروب متابعة العروض والإصدارات.'
                          : 'Separate button across the store for following drops & updates.'}
                      </p>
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
                      {isAr ? 'لوجو مخصص (اتركه فارغاً للوجو الكروم 360°)' : 'Custom Logo (blank = 360° chrome)'}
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
                          {isAr ? 'رجوع للكروم 360°' : 'Reset'}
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

                  <div className="sm:col-span-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({
                          brandName: settingsDraft.brandName,
                          currency: settingsDraft.currency,
                          instagramUrl: settingsDraft.instagramUrl,
                          tiktokUrl: settingsDraft.tiktokUrl,
                          announcementAr: settingsDraft.announcementAr,
                          whatsappMode: 'number',
                          whatsappGroupUrl: settingsDraft.whatsappGroupUrl.trim(),
                          whatsappNumber: settingsDraft.whatsappNumber.trim(),
                        });
                        setQuickGroupUrl(settingsDraft.whatsappGroupUrl.trim());
                        setQuickWaNumber(settingsDraft.whatsappNumber.trim());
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
                        ? 'احفظ نسخة JSON من كل منتجاتك وأسعارك وعروضك وطلباتك وصورك.'
                        : 'Export or import all data and images as JSON.'}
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
