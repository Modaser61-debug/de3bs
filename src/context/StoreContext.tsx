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
  normalizeEgyptWhatsApp,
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
  loginAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupInitialOwner: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminCredentials: (
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  trackOrderRemote: (query: string) => Promise<Order[]>;
  unreadNotifications: number;
  publicAlertsCount: number;
  // Admin mutations (synced to Supabase via secure token RPCs!)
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
const ADMIN_TOKEN_KEY = 'de3bs_admin_token_v1';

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

function loadSavedToken(): string {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function saveToken(token: string) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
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
  const [adminToken, setAdminToken] = useState<string>(loadSavedToken);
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
  const tokenRef = useRef(adminToken);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const firstAdminLoadRef = useRef(true);

  useEffect(() => {
    soundRef.current = data.settings.soundNotifications;
    desktopRef.current = data.settings.desktopNotifications;
  }, [data.settings.soundNotifications, data.settings.desktopNotifications]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    tokenRef.current = adminToken;
  }, [adminToken]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'gold') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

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
        supabase.rpc('admin_has_credentials'),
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

  // Load admin private dashboard using secure server-side token RPC
  const loadAdminDashboard = useCallback(
    async (tok?: string) => {
      const activeTok = tok ?? tokenRef.current;
      if (!activeTok) return;
      try {
        const { data: res, error } = await supabase.rpc('admin_get_dashboard', {
          p_token: activeTok,
        });
        if (error || !res) {
          if (error?.message?.toLowerCase().includes('unauthorized')) {
            setAdminAuthed(false);
            setAdminToken('');
            saveToken('');
          }
          return;
        }
        const ordersRaw = Array.isArray(res.orders) ? res.orders : [];
        const notifsRaw = Array.isArray(res.notifications) ? res.notifications : [];
        const exchRaw = Array.isArray(res.exchange_requests) ? res.exchange_requests : [];
        const subsRaw = Array.isArray(res.subscribers) ? res.subscribers : [];

        const mappedNotifs: AdminNotification[] = notifsRaw.map(mapNotificationFromDb);

        // Fire chime/toast ONLY for brand-new notifications after initial load!
        if (!firstAdminLoadRef.current) {
          const fresh = mappedNotifs.filter((n) => !n.read && !seenNotifIdsRef.current.has(n.id));
          if (fresh.length > 0) {
            const top = fresh[0];
            if (soundRef.current) playNotificationChime();
            if (desktopRef.current) triggerDesktopNotification(top.titleAr, top.bodyAr);
            notify(
              langRef.current === 'ar'
                ? `🔔 ${top.titleAr}: ${top.bodyAr}`
                : `🔔 ${top.titleEn}: ${top.bodyEn}`,
              'gold'
            );
          }
        }
        mappedNotifs.forEach((n) => seenNotifIdsRef.current.add(n.id));
        firstAdminLoadRef.current = false;

        setData((prev) => ({
          ...prev,
          orders: ordersRaw.map(mapOrderFromDb),
          notifications: mappedNotifs,
          exchangeRequests: exchRaw.map(mapExchangeFromDb),
          settings: {
            ...prev.settings,
            subscribers: subsRaw,
          },
        }));
      } catch (err) {
        console.warn('Admin dashboard load error:', err);
      }
    },
    [notify]
  );

  // Restore saved session token on page load
  const verifySavedSession = useCallback(async () => {
    const tok = loadSavedToken();
    if (!tok) {
      setAdminAuthed(false);
      return;
    }
    try {
      const { data: rows } = await supabase.rpc('admin_session_info', { p_token: tok });
      const info = Array.isArray(rows) ? rows[0] : rows;
      if (info?.valid) {
        setAdminAuthed(true);
        setAdminEmail(info.username || 'admin');
        setAdminClaimed(true);
        tokenRef.current = tok;
        setAdminToken(tok);
        await loadAdminDashboard(tok);
      } else {
        setAdminAuthed(false);
        setAdminEmail(null);
        setAdminToken('');
        saveToken('');
      }
    } catch {
      setAdminAuthed(false);
    }
  }, [loadAdminDashboard]);

  useEffect(() => {
    loadPublicCatalog();
    verifySavedSession();
  }, [loadPublicCatalog, verifySavedSession]);

  // Public Realtime sync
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

  // Live polling for Admin Orders & Notifications every 6 seconds while logged in
  useEffect(() => {
    if (!adminAuthed || !adminToken) return;
    const id = window.setInterval(() => {
      loadAdminDashboard(adminToken);
    }, 6000);
    return () => window.clearInterval(id);
  }, [adminAuthed, adminToken, loadAdminDashboard]);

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

  // Username + Password Login (bcrypt verified on Supabase server!)
  const loginAdmin = async (
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const { data: token, error } = await supabase.rpc('admin_login', {
      p_username: username.trim(),
      p_password: password,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    if (!token || typeof token !== 'string') {
      return {
        ok: false,
        error:
          lang === 'ar'
            ? 'اسم المستخدم أو كلمة المرور غير صحيحة'
            : 'Invalid username or password',
      };
    }
    saveToken(token);
    tokenRef.current = token;
    setAdminToken(token);
    setAdminAuthed(true);
    setAdminEmail(username.trim().toLowerCase());
    setAdminClaimed(true);
    firstAdminLoadRef.current = true;
    await loadAdminDashboard(token);
    return { ok: true };
  };

  // One-time Owner Setup: pick ANY username + password directly (zero email linking!)
  const setupInitialOwner = async (
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const { data: token, error } = await supabase.rpc('admin_setup', {
      p_username: username.trim(),
      p_password: password,
    });
    if (error || !token || typeof token !== 'string') {
      return { ok: false, error: error?.message || 'Setup failed' };
    }
    saveToken(token);
    tokenRef.current = token;
    setAdminToken(token);
    setAdminAuthed(true);
    setAdminEmail(username.trim().toLowerCase());
    setAdminClaimed(true);
    firstAdminLoadRef.current = true;
    await loadAdminDashboard(token);
    return { ok: true };
  };

  // Change username and/or password on Supabase server
  const changeAdminCredentials = async (
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const { data: ok, error } = await supabase.rpc('admin_change_credentials', {
      p_token: tokenRef.current,
      p_current_password: currentPassword,
      p_new_username: newUsername.trim(),
      p_new_password: newPassword.trim(),
    });
    if (error) return { ok: false, error: error.message };
    if (!ok) {
      return {
        ok: false,
        error:
          lang === 'ar' ? 'كلمة المرور الحالية غير صحيحة' : 'Current password is incorrect',
      };
    }
    setAdminEmail(newUsername.trim().toLowerCase());
    return { ok: true };
  };

  const logoutAdmin = async () => {
    if (tokenRef.current) {
      await supabase.rpc('admin_logout', { p_token: tokenRef.current });
    }
    saveToken('');
    tokenRef.current = '';
    setAdminToken('');
    setAdminAuthed(false);
    setAdminEmail(null);
  };

  // Safe remote order tracking RPC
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

  // Admin Mutations via token-gated RPCs
  const upsertProduct = (product: Product) => {
    setData((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      const products = exists
        ? prev.products.map((p) => (p.id === product.id ? product : p))
        : [product, ...prev.products];
      return { ...prev, products };
    });
    supabase
      .rpc('admin_upsert_product', {
        p_token: tokenRef.current,
        p_product: mapProductToDb(product),
      })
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
      .rpc('admin_delete_product', { p_token: tokenRef.current, p_id: id })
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
      updatedProducts.map((p) =>
        supabase.rpc('admin_upsert_product', {
          p_token: tokenRef.current,
          p_product: mapProductToDb(p),
        })
      )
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
      .rpc('admin_upsert_category', {
        p_token: tokenRef.current,
        p_cat: mapCategoryToDb(cat),
      })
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
      .rpc('admin_delete_category', { p_token: tokenRef.current, p_id: id })
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const updateSettings = (patch: Partial<StoreSettings>) => {
    setData((prev) => {
      const normalizedPatch: Partial<StoreSettings> = { ...patch };
      if (normalizedPatch.whatsappNumber !== undefined) {
        normalizedPatch.whatsappNumber = normalizeEgyptWhatsApp(normalizedPatch.whatsappNumber);
      }
      const merged = { ...prev.settings, ...normalizedPatch };
      const { adminPassword: _a, adminPasswordHash: _b, subscribers: _s, ...publicOnly } = merged;
      supabase
        .rpc('admin_update_settings', {
          p_token: tokenRef.current,
          p_data: publicOnly,
        })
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
    const current = data.orders.find((o) => o.id === id);
    if (!current) return;

    const history = Array.isArray(current.statusHistory)
      ? [...current.statusHistory]
      : [{ status: current.status, at: current.createdAt }];

    const nextCode =
      patch.trackingCode !== undefined ? patch.trackingCode.trim() : current.trackingCode || '';
    const nextNote =
      patch.trackingNote !== undefined ? patch.trackingNote.trim() : current.trackingNote || '';

    if (current.status !== patch.status || (nextNote && nextNote !== (current.trackingNote || ''))) {
      history.unshift({
        status: patch.status,
        note: nextNote || undefined,
        at: now,
      });
    }

    const updatedOrder: Order = {
      ...current,
      status: patch.status,
      trackingCode: nextCode,
      trackingNote: nextNote,
      statusHistory: history.slice(0, 30),
      updatedAt: now,
    };

    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === id ? updatedOrder : o)),
    }));

    supabase
      .rpc('admin_update_order_tracking', {
        p_token: tokenRef.current,
        p_id: id,
        p_status: updatedOrder.status,
        p_tracking_code: updatedOrder.trackingCode || '',
        p_tracking_note: updatedOrder.trackingNote || '',
        p_status_history: updatedOrder.statusHistory || [],
      })
      .then(({ error }) => {
        if (error) {
          notify(error.message, 'error');
          loadAdminDashboard(tokenRef.current);
        }
      });
  };

  const deleteOrder = (id: string) => {
    const prevOrders = data.orders;
    setData((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== id),
    }));
    supabase
      .rpc('admin_delete_order', { p_token: tokenRef.current, p_id: id })
      .then(({ error }) => {
        if (error) {
          setData((prev) => ({ ...prev, orders: prevOrders }));
          notify(error.message, 'error');
        }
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
    supabase
      .rpc('admin_manage_exchange', {
        p_token: tokenRef.current,
        p_id: id,
        p_action: 'status',
        p_status: nextStatus,
      })
      .then(({ error }) => {
        if (error) {
          notify(error.message, 'error');
          loadAdminDashboard(tokenRef.current);
        }
      });
  };

  const deleteExchangeRequest = (id: string) => {
    const prevList = data.exchangeRequests;
    setData((prev) => ({
      ...prev,
      exchangeRequests: prev.exchangeRequests.filter((r) => r.id !== id),
    }));
    supabase
      .rpc('admin_manage_exchange', {
        p_token: tokenRef.current,
        p_id: id,
        p_action: 'delete',
      })
      .then(({ error }) => {
        if (error) {
          setData((prev) => ({ ...prev, exchangeRequests: prevList }));
          notify(error.message, 'error');
        }
      });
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
      .rpc('admin_upsert_offer', { p_token: tokenRef.current, p_offer: mapOfferToDb(offer) })
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deleteOffer = (id: string) => {
    const prevOffers = data.offers;
    setData((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== id),
    }));
    supabase
      .rpc('admin_delete_offer', { p_token: tokenRef.current, p_id: id })
      .then(({ error }) => {
        if (error) {
          setData((prev) => ({ ...prev, offers: prevOffers }));
          notify(error.message, 'error');
        } else {
          notify(langRef.current === 'ar' ? 'تم حذف العرض نهائياً' : 'Offer deleted', 'success');
        }
      });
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
      .rpc('admin_upsert_public_alert', {
        p_token: tokenRef.current,
        p_alert: mapPublicAlertToDb(alert),
      })
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const deletePublicAlert = (id: string) => {
    const prevAlerts = data.publicAlerts;
    setData((prev) => ({
      ...prev,
      publicAlerts: prev.publicAlerts.filter((a) => a.id !== id),
    }));
    supabase
      .rpc('admin_delete_public_alert', { p_token: tokenRef.current, p_id: id })
      .then(({ error }) => {
        if (error) {
          setData((prev) => ({ ...prev, publicAlerts: prevAlerts }));
          notify(error.message, 'error');
        } else {
          notify(langRef.current === 'ar' ? 'تم حذف الإشعار نهائياً' : 'Alert deleted', 'success');
        }
      });
  };

  const markNotificationRead = (id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    supabase
      .rpc('admin_manage_notifications', {
        p_token: tokenRef.current,
        p_action: 'read_one',
        p_id: id,
      })
      .then(({ error }) => {
        if (error) console.warn(error.message);
      });
  };

  const markAllNotificationsRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    supabase
      .rpc('admin_manage_notifications', {
        p_token: tokenRef.current,
        p_action: 'read_all',
      })
      .then(({ error }) => {
        if (error) notify(error.message, 'error');
      });
  };

  const clearNotifications = () => {
    const prevNotifs = data.notifications;
    setData((prev) => ({ ...prev, notifications: [] }));
    supabase
      .rpc('admin_manage_notifications', {
        p_token: tokenRef.current,
        p_action: 'clear',
      })
      .then(({ error }) => {
        if (error) {
          setData((prev) => ({ ...prev, notifications: prevNotifs }));
          notify(error.message, 'error');
        }
      });
  };

  const addSubscriber = (email: string) => {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    supabase
      .from('subscribers')
      .insert({ email: clean })
      .then(({ error }) => {
        if (error && !error.message.includes('duplicate')) {
          console.warn('Subscriber error:', error.message);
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
        changeAdminCredentials,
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
