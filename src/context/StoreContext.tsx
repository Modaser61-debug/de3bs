import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_DATA } from '../data/seed';
import {
  loadCart,
  loadLang,
  loadStoreData,
  playNotificationChime,
  saveCart,
  saveLang,
  saveStoreData,
  sha256Hex,
  triggerDesktopNotification,
} from '../lib/storage';
import type {
  AdminNotification,
  CartItem,
  Category,
  ExchangeRequest,
  Language,
  OfferItem,
  Order,
  OrderStatus,
  PolicyKey,
  Product,
  PublicAlert,
  StoreData,
  StoreSettings,
} from '../types';

interface ToastMessage {
  id: number;
  text: string;
  tone?: 'gold' | 'success' | 'error';
}

interface StoreContextValue {
  data: StoreData;
  lang: Language;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  cart: CartItem[];
  cartCount: number;
  addToCart: (productId: string, size: string, color?: string, qty?: number) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  // UI modals & drawers
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  trackingOpen: boolean;
  setTrackingOpen: (v: boolean) => void;
  trackingInitialQuery: string;
  openTrackingFor: (query: string) => void;
  alertsOpen: boolean;
  setAlertsOpen: (v: boolean) => void;
  activeProductId: string | null;
  setActiveProductId: (id: string | null) => void;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  activePolicy: PolicyKey;
  setActivePolicy: (p: PolicyKey) => void;
  adminOpen: boolean;
  setAdminOpen: (v: boolean) => void;
  adminAuthed: boolean;
  loginAdmin: (password: string) => Promise<boolean>;
  changeAdminPassword: (currentPw: string, nextPw: string) => Promise<{ ok: boolean; reason?: 'wrong' | 'short' }>;
  logoutAdmin: () => void;
  unreadNotifications: number;
  publicAlertsCount: number;
  // Admin mutations
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  duplicateProduct: (id: string) => void;
  bulkUpdatePrices: (
    updates: Array<{ id: string; price: number | null; compareAtPrice: number | null }>
  ) => void;
  upsertCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  addOrder: (order: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>) => Order;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  updateOrderTracking: (
    id: string,
    patch: { status: OrderStatus; trackingCode?: string; trackingNote?: string }
  ) => void;
  deleteOrder: (id: string) => void;
  addExchangeRequest: (req: Omit<ExchangeRequest, 'id' | 'createdAt' | 'status'>) => ExchangeRequest;
  toggleExchangeStatus: (id: string) => void;
  deleteExchangeRequest: (id: string) => void;
  upsertOffer: (offer: OfferItem) => void;
  deleteOffer: (id: string) => void;
  upsertPublicAlert: (alert: PublicAlert) => void;
  deletePublicAlert: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  addSubscriber: (email: string) => void;
  replaceAllData: (next: StoreData) => void;
  resetDemoData: () => void;
  // Toasts
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CHANNEL_NAME = 'de3bs_live_sync_v2';
const INITIAL_FALLBACK_PW = 'de3bs2026';

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    hash === '#admin' ||
    hash === '#/admin' ||
    path.endsWith('/admin') ||
    params.get('admin') === '1'
  );
}

function hydrateStore(): StoreData {
  const saved = loadStoreData();
  if (!saved) return SEED_DATA;
  return {
    products: Array.isArray(saved.products) ? saved.products : SEED_DATA.products,
    categories: Array.isArray(saved.categories) ? saved.categories : SEED_DATA.categories,
    orders: Array.isArray(saved.orders) ? saved.orders : [],
    notifications: Array.isArray(saved.notifications) ? saved.notifications : [],
    exchangeRequests: Array.isArray(saved.exchangeRequests) ? saved.exchangeRequests : [],
    offers: Array.isArray(saved.offers) ? saved.offers : SEED_DATA.offers,
    publicAlerts: Array.isArray(saved.publicAlerts) ? saved.publicAlerts : SEED_DATA.publicAlerts,
    settings: { ...SEED_DATA.settings, ...(saved.settings || {}) },
  };
}

function hydrateCart(): CartItem[] {
  const raw = loadCart();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<StoreData>(hydrateStore);
  const [lang, setLangState] = useState<Language>(loadLang);
  const [cart, setCart] = useState<CartItem[]>(hydrateCart);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingInitialQuery, setTrackingInitialQuery] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [activePolicy, setActivePolicy] = useState<PolicyKey>(null);
  const [adminOpen, setAdminOpen] = useState<boolean>(isAdminRoute);
  const [adminAuthed, setAdminAuthed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('de3bs_admin_auth') === '1';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const skipBroadcastRef = useRef(false);

  const notify = (text: string, tone: ToastMessage['tone'] = 'gold') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  // Persist store + broadcast live sync
  useEffect(() => {
    saveStoreData(data);
    if (skipBroadcastRef.current) {
      skipBroadcastRef.current = false;
      return;
    }
    try {
      channelRef.current?.postMessage({ type: 'SYNC_DATA', data });
    } catch {
      // ignore
    }
  }, [data]);

  // Cross-tab real-time listener
  useEffect(() => {
    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(CHANNEL_NAME);
        channelRef.current = ch;
        ch.onmessage = (ev) => {
          if (ev.data?.type === 'SYNC_DATA' && ev.data.data) {
            skipBroadcastRef.current = true;
            setData(ev.data.data);
          } else if (ev.data?.type === 'NEW_ALERT' && ev.data.notification) {
            const n = ev.data.notification as AdminNotification;
            if (adminOpen && adminAuthed) {
              notify(lang === 'ar' ? `🔔 ${n.titleAr}: ${n.bodyAr}` : `🔔 ${n.titleEn}: ${n.bodyEn}`, 'gold');
              if (data.settings.soundNotifications) playNotificationChime();
            }
            if (adminAuthed && data.settings.desktopNotifications) {
              triggerDesktopNotification(n.titleAr, n.bodyAr);
            }
          }
        };
      }
    } catch {
      // ignore
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'de3bs_store_v2' && e.newValue) {
        try {
          skipBroadcastRef.current = true;
          const next = JSON.parse(e.newValue) as StoreData;
          setData(next);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    };
  }, [adminOpen, adminAuthed, data.settings.soundNotifications, data.settings.desktopNotifications, lang]);

  useEffect(() => {
    saveCart(JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.settings.theme || 'obsidian-gold');
  }, [data.settings.theme]);

  // Listen to hash changes for secret #admin route
  useEffect(() => {
    const onHash = () => {
      if (isAdminRoute()) setAdminOpen(true);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const broadcastAlert = (notification: AdminNotification) => {
    try {
      channelRef.current?.postMessage({ type: 'NEW_ALERT', notification });
    } catch {
      // ignore
    }
    if (data.settings.soundNotifications && adminAuthed) {
      playNotificationChime();
    }
    if (data.settings.desktopNotifications && adminAuthed) {
      triggerDesktopNotification(notification.titleAr, notification.bodyAr);
    }
  };

  const setLang = (l: Language) => setLangState(l);
  const toggleLang = () => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));

  const openTrackingFor = (query: string) => {
    setTrackingInitialQuery(query);
    setTrackingOpen(true);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const unreadNotifications = useMemo(
    () => data.notifications.filter((n) => !n.read).length,
    [data.notifications]
  );

  const publicAlertsCount = useMemo(
    () => data.publicAlerts.filter((a) => a.active).length + data.offers.filter((o) => o.active).length,
    [data.publicAlerts, data.offers]
  );

  const verifyPassword = async (candidate: string): Promise<boolean> => {
    const clean = candidate.trim();
    if (!clean) return false;
    const savedHash = data.settings.adminPasswordHash;
    if (savedHash) {
      const candidateHash = await sha256Hex(clean);
      return candidateHash === savedHash;
    }
    // Legacy plaintext or initial bootstrap password
    const expected = data.settings.adminPassword || INITIAL_FALLBACK_PW;
    return clean === expected;
  };

  const loginAdmin = async (password: string): Promise<boolean> => {
    const ok = await verifyPassword(password);
    if (ok) {
      setAdminAuthed(true);
      try {
        sessionStorage.setItem('de3bs_admin_auth', '1');
      } catch {
        // ignore
      }
      // Auto-upgrade plaintext / empty password to SHA-256 hash
      if (!data.settings.adminPasswordHash) {
        const hashed = await sha256Hex(password.trim());
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            adminPasswordHash: hashed,
            adminPassword: '',
          },
        }));
      }
      return true;
    }
    return false;
  };

  const changeAdminPassword = async (
    currentPw: string,
    nextPw: string
  ): Promise<{ ok: boolean; reason?: 'wrong' | 'short' }> => {
    const ok = await verifyPassword(currentPw);
    if (!ok) return { ok: false, reason: 'wrong' };
    if (nextPw.trim().length < 6) return { ok: false, reason: 'short' };
    const hashed = await sha256Hex(nextPw.trim());
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        adminPasswordHash: hashed,
        adminPassword: '',
      },
    }));
    return { ok: true };
  };

  const logoutAdmin = () => {
    setAdminAuthed(false);
    try {
      sessionStorage.removeItem('de3bs_admin_auth');
    } catch {
      // ignore
    }
  };

  const addToCart = (productId: string, size: string, color?: string, qty = 1) => {
    const key = `${productId}::${size}::${color || ''}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [...prev, { key, productId, size, color, quantity: qty }];
    });
    notify(lang === 'ar' ? 'تمت إضافة القطعة إلى السلة' : 'Added to your bag', 'success');
  };

  const updateCartQty = (key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: qty } : i)));
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setCart([]);

  const upsertProduct = (product: Product) => {
    setData((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      const products = exists
        ? prev.products.map((p) => (p.id === product.id ? product : p))
        : [product, ...prev.products];
      return { ...prev, products };
    });
  };

  const deleteProduct = (id: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    setCart((prev) => prev.filter((i) => i.productId !== id));
  };

  const duplicateProduct = (id: string) => {
    setData((prev) => {
      const orig = prev.products.find((p) => p.id === id);
      if (!orig) return prev;
      const copy: Product = {
        ...orig,
        id: `prod-${Date.now()}`,
        sku: `${orig.sku}-COPY`,
        nameAr: `${orig.nameAr} (نسخة)`,
        nameEn: `${orig.nameEn} COPY`,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, products: [copy, ...prev.products] };
    });
  };

  const bulkUpdatePrices = (
    updates: Array<{ id: string; price: number | null; compareAtPrice: number | null }>
  ) => {
    const map = new Map(updates.map((u) => [u.id, u]));
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const u = map.get(p.id);
        if (!u) return p;
        return {
          ...p,
          price: u.price,
          compareAtPrice: u.compareAtPrice,
          badge:
            u.price && u.compareAtPrice && u.compareAtPrice > u.price
              ? 'SALE'
              : p.badge === 'SALE'
                ? ''
                : p.badge,
        };
      }),
    }));
  };

  const upsertCategory = (cat: Category) => {
    setData((prev) => {
      const exists = prev.categories.some((c) => c.id === cat.id);
      const categories = exists
        ? prev.categories.map((c) => (c.id === cat.id ? cat : c))
        : [...prev.categories, cat];
      return {
        ...prev,
        categories: categories.sort((a, b) => a.order - b.order),
      };
    });
  };

  const deleteCategory = (id: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    if (selectedCategoryId === id) setSelectedCategoryId('all');
  };

  const updateSettings = (patch: Partial<StoreSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const addOrder = (
    orderInput: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>
  ): Order => {
    const now = new Date().toISOString();
    const orderNumber = `D3B-${Math.floor(100000 + Math.random() * 900000)}`;
    const order: Order = {
      ...orderInput,
      id: `ord-${Date.now()}`,
      orderNumber,
      status: 'pending',
      trackingCode: '',
      trackingNote: '',
      statusHistory: [{ status: 'pending', at: now }],
      createdAt: now,
      updatedAt: now,
    };
    const notification: AdminNotification = {
      id: `notif-${Date.now()}`,
      type: 'order',
      titleAr: `طلب حجز جديد #${orderNumber}`,
      titleEn: `New Order #${orderNumber}`,
      bodyAr: `${orderInput.customerName} (${orderInput.phone}) — ${orderInput.items.length} منتج`,
      bodyEn: `${orderInput.customerName} (${orderInput.phone}) — ${orderInput.items.length} item(s)`,
      refId: order.id,
      read: false,
      createdAt: now,
    };
    setData((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
      notifications: [notification, ...prev.notifications].slice(0, 100),
    }));
    broadcastAlert(notification);
    return order;
  };

  const updateOrderStatus = (id: string, status: OrderStatus) => {
    updateOrderTracking(id, { status });
  };

  const updateOrderTracking = (
    id: string,
    patch: { status: OrderStatus; trackingCode?: string; trackingNote?: string }
  ) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== id) return o;
        const history = Array.isArray(o.statusHistory) ? [...o.statusHistory] : [{ status: o.status, at: o.createdAt }];
        if (o.status !== patch.status || (patch.trackingNote && patch.trackingNote !== o.trackingNote)) {
          history.unshift({
            status: patch.status,
            note: patch.trackingNote?.trim() || undefined,
            at: now,
          });
        }
        return {
          ...o,
          status: patch.status,
          trackingCode: patch.trackingCode !== undefined ? patch.trackingCode.trim() : o.trackingCode,
          trackingNote: patch.trackingNote !== undefined ? patch.trackingNote.trim() : o.trackingNote,
          statusHistory: history.slice(0, 30),
          updatedAt: now,
        };
      }),
    }));
  };

  const deleteOrder = (id: string) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== id),
    }));
  };

  const addExchangeRequest = (
    reqInput: Omit<ExchangeRequest, 'id' | 'createdAt' | 'status'>
  ): ExchangeRequest => {
    const req: ExchangeRequest = {
      ...reqInput,
      id: `exc-${Date.now()}`,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    const notification: AdminNotification = {
      id: `notif-${Date.now()}`,
      type: 'exchange',
      titleAr: `طلب استبدال #${reqInput.orderNumber}`,
      titleEn: `Exchange Request #${reqInput.orderNumber}`,
      bodyAr: `هاتف: ${reqInput.phone} — ${reqInput.reason}`,
      bodyEn: `Phone: ${reqInput.phone} — ${reqInput.reason}`,
      refId: req.id,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      exchangeRequests: [req, ...prev.exchangeRequests],
      notifications: [notification, ...prev.notifications].slice(0, 100),
    }));
    broadcastAlert(notification);
    return req;
  };

  const toggleExchangeStatus = (id: string) => {
    setData((prev) => ({
      ...prev,
      exchangeRequests: prev.exchangeRequests.map((r) =>
        r.id === id ? { ...r, status: r.status === 'new' ? 'done' : 'new' } : r
      ),
    }));
  };

  const deleteExchangeRequest = (id: string) => {
    setData((prev) => ({
      ...prev,
      exchangeRequests: prev.exchangeRequests.filter((r) => r.id !== id),
    }));
  };

  const upsertOffer = (offer: OfferItem) => {
    setData((prev) => {
      const exists = prev.offers.some((o) => o.id === offer.id);
      const offers = exists
        ? prev.offers.map((o) => (o.id === offer.id ? offer : o))
        : [offer, ...prev.offers];
      return { ...prev, offers };
    });
  };

  const deleteOffer = (id: string) => {
    setData((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== id),
    }));
  };

  const upsertPublicAlert = (alert: PublicAlert) => {
    setData((prev) => {
      const exists = prev.publicAlerts.some((a) => a.id === alert.id);
      const publicAlerts = exists
        ? prev.publicAlerts.map((a) => (a.id === alert.id ? alert : a))
        : [alert, ...prev.publicAlerts];
      return { ...prev, publicAlerts };
    });
  };

  const deletePublicAlert = (id: string) => {
    setData((prev) => ({
      ...prev,
      publicAlerts: prev.publicAlerts.filter((a) => a.id !== id),
    }));
  };

  const markNotificationRead = (id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const clearNotifications = () => {
    setData((prev) => ({ ...prev, notifications: [] }));
  };

  const addSubscriber = (email: string) => {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    const notification: AdminNotification = {
      id: `notif-${Date.now()}`,
      type: 'subscriber',
      titleAr: 'مشترك جديد في النشرة',
      titleEn: 'New Email Subscriber',
      bodyAr: clean,
      bodyEn: clean,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => {
      if (prev.settings.subscribers.includes(clean)) return prev;
      return {
        ...prev,
        notifications: [notification, ...prev.notifications].slice(0, 100),
        settings: {
          ...prev.settings,
          subscribers: [clean, ...prev.settings.subscribers],
        },
      };
    });
    broadcastAlert(notification);
  };

  const replaceAllData = (next: StoreData) => {
    setData({
      ...next,
      notifications: next.notifications || [],
      exchangeRequests: next.exchangeRequests || [],
      offers: next.offers || [],
      publicAlerts: next.publicAlerts || [],
    });
  };

  const resetDemoData = () => {
    setData(SEED_DATA);
    setSelectedCategoryId('all');
  };

  return (
    <StoreContext.Provider
      value={{
        data,
        lang,
        setLang,
        toggleLang,
        cart,
        cartCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        menuOpen,
        setMenuOpen,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        trackingOpen,
        setTrackingOpen,
        trackingInitialQuery,
        openTrackingFor,
        alertsOpen,
        setAlertsOpen,
        activeProductId,
        setActiveProductId,
        selectedCategoryId,
        setSelectedCategoryId,
        activePolicy,
        setActivePolicy,
        adminOpen,
        setAdminOpen,
        adminAuthed,
        loginAdmin,
        changeAdminPassword,
        logoutAdmin,
        unreadNotifications,
        publicAlertsCount,
        upsertProduct,
        deleteProduct,
        duplicateProduct,
        bulkUpdatePrices,
        upsertCategory,
        deleteCategory,
        updateSettings,
        addOrder,
        updateOrderStatus,
        updateOrderTracking,
        deleteOrder,
        addExchangeRequest,
        toggleExchangeStatus,
        deleteExchangeRequest,
        upsertOffer,
        deleteOffer,
        upsertPublicAlert,
        deletePublicAlert,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addSubscriber,
        replaceAllData,
        resetDemoData,
        toasts,
        notify,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
