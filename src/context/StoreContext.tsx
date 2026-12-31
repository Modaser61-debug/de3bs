import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_DATA } from '../data/seed';
import {
  mapCategoryFromDb,
  mapCategoryToDb,
  mapExchangeFromDb,
  mapNotificationFromDb,
  mapOfferFromDb,
  mapOfferToDb,
  mapOrderFromDb,
  mapProductFromDb,
  mapProductToDb,
  mapPublicAlertFromDb,
  mapPublicAlertToDb,
} from '../lib/dbMappers';
import {
  loadCart,
  loadLang,
  loadStoreData,
  normalizePhoneDigits,
  playNotificationChime,
  saveCart,
  saveLang,
  saveStoreData,
  triggerDesktopNotification,
} from '../lib/storage';
import { supabase } from '../lib/supabase';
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
  cloudReady: boolean;
  adminClaimed: boolean | null;
  adminEmail: string | null;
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
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupInitialOwner: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminPassword: (nextPw: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  trackOrderRemote: (query: string) => Promise<Order[]>;
  unreadNotifications: number;
  publicAlertsCount: number;
  // Admin mutations (synced to Supabase!)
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
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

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

function hydrateLocalFallback(): StoreData {
  const saved = loadStoreData();
  if (!saved) return SEED_DATA;
  return {
    products: Array.isArray(saved.products) ? saved.products : SEED_DATA.products,
    categories: Array.isArray(saved.categories) ? saved.categories : SEED_DATA.categories,
    orders: [],
    notifications: [],
    exchangeRequests: [],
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
  const [data, setData] = useState<StoreData>(hydrateLocalFallback);
  const [cloudReady, setCloudReady] = useState(false);
  const [adminClaimed, setAdminClaimed] = useState<boolean | null>(null);
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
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
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const soundRef = useRef(data.settings.soundNotifications);
  const desktopRef = useRef(data.settings.desktopNotifications);
  const langRef = useRef(lang);

  useEffect(() => {
    soundRef.current = data.settings.soundNotifications;
    desktopRef.current = data.settings.desktopNotifications;
  }, [data.settings.soundNotifications, data.settings.desktopNotifications]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'gold') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Cache public storefront catalog locally for instant first paint
  useEffect(() => {
    saveStoreData({
      ...data,
      orders: [],
      notifications: [],
      exchangeRequests: [],
    });
  }, [data]);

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

  useEffect(() => {
    const onHash = () => {
      if (isAdminRoute()) setAdminOpen(true);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Load public catalog & settings from Supabase
  const loadPublicCatalog = useCallback(async () => {
    try {
      const [catRes, prodRes, offRes, alertRes, setRes, claimedRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order', { ascending: true }),
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('offers').select('*').order('created_at', { ascending: false }),
        supabase.from('public_alerts').select('*').order('created_at', { ascending: false }),
        supabase.from('store_settings').select('data').eq('id', 'main').maybeSingle(),
        supabase.rpc('is_admin_claimed'),
      ]);

      if (typeof claimedRes.data === 'boolean') {
        setAdminClaimed(claimedRes.data);
      }

      setData((prev) => ({
        ...prev,
        categories: catRes.data ? catRes.data.map(mapCategoryFromDb) : prev.categories,
        products: prodRes.data ? prodRes.data.map(mapProductFromDb) : prev.products,
        offers: offRes.data ? offRes.data.map(mapOfferFromDb) : prev.offers,
        publicAlerts: alertRes.data ? alertRes.data.map(mapPublicAlertFromDb) : prev.publicAlerts,
        settings:
          setRes.data && setRes.data.data
            ? { ...SEED_DATA.settings, ...(setRes.data.data as Partial<StoreSettings>) }
            : prev.settings,
      }));
      setCloudReady(true);
    } catch (err) {
      console.warn('Supabase public load fallback:', err);
      setCloudReady(false);
    }
  }, []);

  // Load private admin datasets (requires verified Supabase admin session!)
  const loadAdminData = useCallback(async () => {
    try {
      const [ordRes, notifRes, excRes, subRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
        supabase
          .from('admin_notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('exchange_requests')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase.from('subscribers').select('email').order('created_at', { ascending: false }),
      ]);

      setData((prev) => ({
        ...prev,
        orders: ordRes.data ? ordRes.data.map(mapOrderFromDb) : prev.orders,
        notifications: notifRes.data
          ? notifRes.data.map(mapNotificationFromDb)
          : prev.notifications,
        exchangeRequests: excRes.data ? excRes.data.map(mapExchangeFromDb) : prev.exchangeRequests,
        settings: {
          ...prev.settings,
          subscribers: subRes.data ? subRes.data.map((r: any) => r.email) : prev.settings.subscribers,
        },
      }));
    } catch (err) {
      console.warn('Admin load failed:', err);
    }
  }, []);

  // Verify whether current Supabase session belongs to public.admin_users
  const checkAdminSession = useCallback(async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setAdminAuthed(false);
        setAdminEmail(null);
        return;
      }
      const { data: row } = await supabase
        .from('admin_users')
        .select('user_id, email')
        .eq('user_id', user.id)
        .maybeSingle();

      if (row) {
        setAdminAuthed(true);
        setAdminEmail(user.email || row.email);
        setAdminClaimed(true);
        await loadAdminData();
      } else {
        setAdminAuthed(false);
        setAdminEmail(null);
      }
    } catch {
      setAdminAuthed(false);
    }
  }, [loadAdminData]);

  // Initial load + auth listener
  useEffect(() => {
    loadPublicCatalog();
    checkAdminSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        checkAdminSession();
      } else {
        setAdminAuthed(false);
        setAdminEmail(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadPublicCatalog, checkAdminSession]);

  // Supabase Realtime — public catalog updates for ALL visitors
  useEffect(() => {
    const channel = supabase
      .channel('de3bs-public-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        loadPublicCatalog();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => {
        loadPublicCatalog();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, () => {
        loadPublicCatalog();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'public_alerts' }, () => {
        loadPublicCatalog();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => {
        loadPublicCatalog();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadPublicCatalog]);

  // Supabase Realtime — instant Admin live alerts & orders from ANY customer phone!
  useEffect(() => {
    if (!adminAuthed) return;

    const adminChannel = supabase
      .channel('de3bs-admin-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const order = mapOrderFromDb(payload.new as Record<string, any>);
        setData((prev) => ({
          ...prev,
          orders: [order, ...prev.orders.filter((o) => o.id !== order.id)],
        }));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        const order = mapOrderFromDb(payload.new as Record<string, any>);
        setData((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === order.id ? order : o)),
        }));
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'admin_notifications' },
        (payload) => {
          const n = mapNotificationFromDb(payload.new as Record<string, any>);
          setData((prev) => ({
            ...prev,
            notifications: [n, ...prev.notifications.filter((x) => x.id !== n.id)].slice(0, 100),
          }));
          if (soundRef.current) playNotificationChime();
          if (desktopRef.current) {
            triggerDesktopNotification(n.titleAr, n.bodyAr);
          }
          notify(
            langRef.current === 'ar'
              ? `🔔 ${n.titleAr}: ${n.bodyAr}`
              : `🔔 ${n.titleEn}: ${n.bodyEn}`,
            'gold'
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'exchange_requests' },
        (payload) => {
          const req = mapExchangeFromDb(payload.new as Record<string, any>);
          setData((prev) => ({
            ...prev,
            exchangeRequests: [req, ...prev.exchangeRequests.filter((x) => x.id !== req.id)],
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(adminChannel);
    };
  }, [adminAuthed, notify]);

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

  // Real Supabase Auth: Sign In
  const loginAdmin = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const { data: res, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !res.user) {
      return { ok: false, error: error?.message || 'Invalid credentials' };
    }
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('user_id, email')
      .eq('user_id', res.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      return { ok: false, error: lang === 'ar' ? 'هذا الحساب ليس له صلاحية الأدمن' : 'Not an admin account' };
    }
    setAdminAuthed(true);
    setAdminEmail(res.user.email || adminRow.email);
    setAdminClaimed(true);
    await loadAdminData();
    return { ok: true };
  };

  // One-time initial Owner Account Setup (server permanently locks after first owner!)
  const setupInitialOwner = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const { data: signRes, error: signErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
    });
    if (signErr) {
      return { ok: false, error: signErr.message };
    }
    if (!signRes.session) {
      // Email confirmation enabled on project — advise owner clearly
      return {
        ok: false,
        error:
          lang === 'ar'
            ? 'تم إنشاء الحساب! افتح إيميلك لتأكيد الرسالة ثم سجل دخول هنا.'
            : 'Account created! Verify your email then sign in.',
      };
    }
    const { error: claimErr } = await supabase.rpc('claim_initial_admin');
    if (claimErr) {
      await supabase.auth.signOut();
      return { ok: false, error: claimErr.message };
    }
    setAdminAuthed(true);
    setAdminEmail(cleanEmail);
    setAdminClaimed(true);
    await loadAdminData();
    return { ok: true };
  };

  // Real Supabase server-side password update
  const changeAdminPassword = async (
    nextPw: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (nextPw.trim().length < 6) {
      return {
        ok: false,
        error:
          lang === 'ar'
            ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل'
            : 'Password must be at least 6 characters',
      };
    }
    const { error } = await supabase.auth.updateUser({ password: nextPw.trim() });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const logoutAdmin = async () => {
    await supabase.auth.signOut();
    setAdminAuthed(false);
    setAdminEmail(null);
  };

  // Safe remote order tracking RPC (zero PII leak!)
  const trackOrderRemote = async (query: string): Promise<Order[]> => {
    const clean = query.trim();
    if (!clean) return [];
    const { data: rows, error } = await supabase.rpc('track_order', { p_query: clean });
    if (error || !Array.isArray(rows)) return [];
    return rows.map((r: any) => ({
      id: r.id,
      orderNumber: r.order_number,
      customerName: r.customer_first_name || '',
      phone: '',
      governorate: r.governorate || '',
      address: '',
      items: Array.isArray(r.items) ? r.items : [],
      subtotal: null,
      hasUnpricedItems: true,
      status: (r.status || 'pending') as OrderStatus,
      trackingCode: r.tracking_code || '',
      trackingNote: r.tracking_note || '',
      statusHistory: Array.isArray(r.status_history) ? r.status_history : [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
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

  // Admin Mutations (optimistic + persisted to Supabase!)
  const upsertProduct = (product: Product) => {
    setData((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      const products = exists
        ? prev.products.map((p) => (p.id === product.id ? product : p))
        : [product, ...prev.products];
      return { ...prev, products };
    });
    supabase
      .from('products')
      .upsert(mapProductToDb(product))
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deleteProduct = (id: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    setCart((prev) => prev.filter((i) => i.productId !== id));
    supabase
      .from('products')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const duplicateProduct = (id: string) => {
    const orig = data.products.find((p) => p.id === id);
    if (!orig) return;
    const copy: Product = {
      ...orig,
      id: `prod-${Date.now()}`,
      sku: `${orig.sku}-COPY`,
      nameAr: `${orig.nameAr} (نسخة)`,
      nameEn: `${orig.nameEn} COPY`,
      createdAt: new Date().toISOString(),
    };
    upsertProduct(copy);
  };

  const bulkUpdatePrices = (
    updates: Array<{ id: string; price: number | null; compareAtPrice: number | null }>
  ) => {
    const map = new Map(updates.map((u) => [u.id, u]));
    const updatedProducts: Product[] = [];
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const u = map.get(p.id);
        if (!u) return p;
        const next: Product = {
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
        updatedProducts.push(next);
        return next;
      }),
    }));
    Promise.all(
      updatedProducts.map((p) => supabase.from('products').upsert(mapProductToDb(p)))
    ).catch((err) => console.warn(err));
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
    supabase
      .from('categories')
      .upsert(mapCategoryToDb(cat))
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deleteCategory = (id: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    if (selectedCategoryId === id) setSelectedCategoryId('all');
    supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const updateSettings = (patch: Partial<StoreSettings>) => {
    setData((prev) => {
      const merged = { ...prev.settings, ...patch };
      // Never persist secret fields to public store_settings
      const { adminPassword: _a, adminPasswordHash: _b, subscribers: _s, ...publicOnly } = merged;
      supabase
        .from('store_settings')
        .upsert({ id: 'main', data: publicOnly, updated_at: new Date().toISOString() })
        .then(({ error }) => {
          if (error) console.warn('Settings sync error:', error.message);
        });
      return { ...prev, settings: merged };
    });
  };

  const addOrder = (
    orderInput: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>
  ): Order => {
    const now = new Date().toISOString();
    const orderNumber = `D3B-${Math.floor(100000 + Math.random() * 900000)}`;
    const id = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const order: Order = {
      ...orderInput,
      id,
      orderNumber,
      status: 'pending',
      trackingCode: '',
      trackingNote: '',
      statusHistory: [{ status: 'pending', at: now }],
      createdAt: now,
      updatedAt: now,
    };

    supabase
      .from('orders')
      .insert({
        id: order.id,
        order_number: order.orderNumber,
        customer_name: order.customerName,
        phone: order.phone,
        phone_norm: normalizePhoneDigits(order.phone),
        governorate: order.governorate,
        address: order.address,
        notes: order.notes || '',
        items: order.items,
        subtotal: order.subtotal,
        has_unpriced_items: order.hasUnpricedItems,
        status: 'pending',
        tracking_code: '',
        tracking_note: '',
        status_history: order.statusHistory,
      })
      .then(({ error }) => {
        if (error) console.warn('Order insert error:', error.message);
      });

    if (adminAuthed) {
      setData((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
      }));
    }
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
    let nextRow: Order | null = null;
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== id) return o;
        const history = Array.isArray(o.statusHistory)
          ? [...o.statusHistory]
          : [{ status: o.status, at: o.createdAt }];
        if (
          o.status !== patch.status ||
          (patch.trackingNote && patch.trackingNote !== o.trackingNote)
        ) {
          history.unshift({
            status: patch.status,
            note: patch.trackingNote?.trim() || undefined,
            at: now,
          });
        }
        nextRow = {
          ...o,
          status: patch.status,
          trackingCode:
            patch.trackingCode !== undefined ? patch.trackingCode.trim() : o.trackingCode,
          trackingNote:
            patch.trackingNote !== undefined ? patch.trackingNote.trim() : o.trackingNote,
          statusHistory: history.slice(0, 30),
          updatedAt: now,
        };
        return nextRow;
      }),
    }));

    if (nextRow) {
      const nr = nextRow as Order;
      supabase
        .from('orders')
        .update({
          status: nr.status,
          tracking_code: nr.trackingCode || '',
          tracking_note: nr.trackingNote || '',
          status_history: nr.statusHistory || [],
          updated_at: now,
        })
        .eq('id', id)
        .then(({ error }) => {
          if (error) notify(error.message, 'error');
        });
    }
  };

  const deleteOrder = (id: string) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== id),
    }));
    supabase
      .from('orders')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const addExchangeRequest = (
    reqInput: Omit<ExchangeRequest, 'id' | 'createdAt' | 'status'>
  ): ExchangeRequest => {
    const id = `exc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const req: ExchangeRequest = {
      ...reqInput,
      id,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    supabase
      .from('exchange_requests')
      .insert({
        id: req.id,
        order_number: req.orderNumber,
        phone: req.phone,
        reason: req.reason,
        status: 'new',
      })
      .then(({ error }) => {
        if (error) console.warn('Exchange insert error:', error.message);
      });
    return req;
  };

  const toggleExchangeStatus = (id: string) => {
    const target = data.exchangeRequests.find((r) => r.id === id);
    const nextStatus = target?.status === 'new' ? 'done' : 'new';
    setData((prev) => ({
      ...prev,
      exchangeRequests: prev.exchangeRequests.map((r) =>
        r.id === id ? { ...r, status: nextStatus } : r
      ),
    }));
    supabase.from('exchange_requests').update({ status: nextStatus }).eq('id', id);
  };

  const deleteExchangeRequest = (id: string) => {
    setData((prev) => ({
      ...prev,
      exchangeRequests: prev.exchangeRequests.filter((r) => r.id !== id),
    }));
    supabase.from('exchange_requests').delete().eq('id', id);
  };

  const upsertOffer = (offer: OfferItem) => {
    setData((prev) => {
      const exists = prev.offers.some((o) => o.id === offer.id);
      const offers = exists
        ? prev.offers.map((o) => (o.id === offer.id ? offer : o))
        : [offer, ...prev.offers];
      return { ...prev, offers };
    });
    supabase
      .from('offers')
      .upsert(mapOfferToDb(offer))
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deleteOffer = (id: string) => {
    setData((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== id),
    }));
    supabase.from('offers').delete().eq('id', id);
  };

  const upsertPublicAlert = (alert: PublicAlert) => {
    setData((prev) => {
      const exists = prev.publicAlerts.some((a) => a.id === alert.id);
      const publicAlerts = exists
        ? prev.publicAlerts.map((a) => (a.id === alert.id ? alert : a))
        : [alert, ...prev.publicAlerts];
      return { ...prev, publicAlerts };
    });
    supabase
      .from('public_alerts')
      .upsert(mapPublicAlertToDb(alert))
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deletePublicAlert = (id: string) => {
    setData((prev) => ({
      ...prev,
      publicAlerts: prev.publicAlerts.filter((a) => a.id !== id),
    }));
    supabase.from('public_alerts').delete().eq('id', id);
  };

  const markNotificationRead = (id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    supabase.from('admin_notifications').update({ read: true }).eq('id', id);
  };

  const markAllNotificationsRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    supabase.from('admin_notifications').update({ read: true }).eq('read', false);
  };

  const clearNotifications = () => {
    setData((prev) => ({ ...prev, notifications: [] }));
    supabase.from('admin_notifications').delete().neq('id', '');
  };

  const addSubscriber = (email: string) => {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    supabase
      .from('subscribers')
      .insert({ email: clean })
      .then(({ error }) => {
        if (error && !error.message.includes('duplicate')) {
          console.warn('Subscriber insert error:', error.message);
        }
      });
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
        cloudReady,
        adminClaimed,
        adminEmail,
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
        setupInitialOwner,
        changeAdminPassword,
        logoutAdmin,
        trackOrderRemote,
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
