import type { PriceMode, StoreData } from '../types';

const STORE_KEY = 'de3bs_store_v2';
const CART_KEY = 'de3bs_cart_v1';
const LANG_KEY = 'de3bs_lang_v1';
const IDB_NAME = 'de3bs_media_db';
const IDB_STORE = 'images';

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveImageToDB(dataUrl: string): Promise<string> {
  const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return `idb:${id}`;
  } catch {
    return dataUrl;
  }
}

export async function loadImageFromDB(ref: string): Promise<string> {
  if (!ref || !ref.startsWith('idb:')) return ref;
  const id = ref.slice(4);
  try {
    const db = await openMediaDB();
    return await new Promise<string>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : '');
      req.onerror = () => resolve('');
    });
  } catch {
    return '';
  }
}

export async function deleteImageFromDB(ref: string): Promise<void> {
  if (!ref || !ref.startsWith('idb:')) return;
  const id = ref.slice(4);
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function readFileAsCompressedDataUrl(file: File, maxDim = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/webp';
        const dataUrl = canvas.toDataURL(mime, 0.86);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function loadStoreData(): StoreData | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoreData;
  } catch {
    return null;
  }
}

export function saveStoreData(data: StoreData): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to persist store data:', err);
  }
}

export function loadCart(): string | null {
  try {
    return localStorage.getItem(CART_KEY);
  } catch {
    return null;
  }
}

export function saveCart(json: string): void {
  try {
    localStorage.setItem(CART_KEY, json);
  } catch {
    // ignore
  }
}

export function loadLang(): 'ar' | 'en' {
  try {
    const val = localStorage.getItem(LANG_KEY);
    return val === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLang(lang: 'ar' | 'en'): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function formatMoney(amount: number, currency = 'LE'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currency} ${formatted}`;
}

export function shouldShowPrice(price: number | null | undefined, priceMode: PriceMode): boolean {
  return priceMode === 'show' && typeof price === 'number' && !Number.isNaN(price) && price > 0;
}

export function calcDiscountPercent(price: number | null, compareAt: number | null): number {
  if (!price || !compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function getDeliveryWindow(minDays: number, maxDays: number, lang: 'ar' | 'en'): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const now = new Date();
  const d1 = new Date(now);
  d1.setDate(now.getDate() + Math.max(1, minDays));
  const d2 = new Date(now);
  d2.setDate(now.getDate() + Math.max(minDays + 1, maxDays));
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${fmt.format(d1)} — ${fmt.format(d2)}`;
}

export function normalizeEgyptWhatsApp(phone: string): string {
  let clean = (phone || '').replace(/[^\d]/g, '');
  if (!clean) return '';
  if (clean.startsWith('00')) clean = clean.slice(2);
  // Local Egyptian mobile format like 01090063687 -> 201090063687
  if (clean.startsWith('0') && clean.length === 11) {
    clean = `2${clean}`;
  } else if (clean.startsWith('1') && clean.length === 10) {
    clean = `20${clean}`;
  }
  return clean;
}

export function buildWhatsAppOrderUrl(
  phone: string,
  message: string
): string {
  const clean = normalizeEgyptWhatsApp(phone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function isRealWhatsAppGroupUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  // Must have an actual invite code after chat.whatsapp.com/ (not just the empty placeholder!)
  return /^https?:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]{8,}/i.test(trimmed);
}

export async function openWhatsAppDestination(
  settings: { whatsappMode?: 'group' | 'number'; whatsappGroupUrl?: string; whatsappNumber?: string },
  message: string
): Promise<{ mode: 'group' | 'number'; copied: boolean; url: string }> {
  const useGroup =
    settings.whatsappMode !== 'number' && isRealWhatsAppGroupUrl(settings.whatsappGroupUrl);

  if (useGroup) {
    const url = settings.whatsappGroupUrl!.trim();
    // Copy asynchronously without blocking the user gesture popup!
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await Promise.race([
          navigator.clipboard.writeText(message),
          new Promise((_, rej) => setTimeout(rej, 250)),
        ]);
        copied = true;
      }
    } catch {
      copied = false;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      // Fallback for strict mobile/WhatsApp in-app browsers that block popups
      window.location.href = url;
    }
    return { mode: 'group', copied, url };
  }

  // Open wa.me synchronously inside user gesture so WhatsApp Business opens immediately!
  const url = buildWhatsAppOrderUrl(settings.whatsappNumber || '201090063687', message);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    window.location.href = url;
  }
  return { mode: 'number', copied: false, url };
}

export function playNotificationChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [587.33, 880, 1174.66]; // crisp D5-A5-D6 luxury chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.45);
    });
  } catch {
    // ignore autoplay restriction
  }
}

export function triggerDesktopNotification(title: string, body: string): void {
  try {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    // ignore
  }
}

export function sanitizeExternalUrl(raw: string | undefined | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

export async function sha256Hex(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const bytes = new TextEncoder().encode(`de3bs_salt_v1::${input}`);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  // Lightweight deterministic fallback if subtle crypto is unavailable on insecure origin
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '').replace(/^20/, '').replace(/^0+/, '');
}

export async function exportStoreBackup(data: StoreData): Promise<string> {
  // Resolve idb images into backup JSON so export is completely portable
  const resolvedProducts = await Promise.all(
    data.products.map(async (p) => ({
      ...p,
      images: await Promise.all(p.images.map((img) => loadImageFromDB(img))),
    }))
  );
  const resolvedLogo = data.settings.logoImage
    ? await loadImageFromDB(data.settings.logoImage)
    : '';
  const resolvedHero = data.settings.heroImage
    ? await loadImageFromDB(data.settings.heroImage)
    : '';

  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    data: {
      ...data,
      products: resolvedProducts,
      settings: {
        ...data.settings,
        logoImage: resolvedLogo,
        heroImage: resolvedHero,
      },
    },
  };
  return JSON.stringify(payload, null, 2);
}

export async function importStoreBackup(jsonText: string): Promise<StoreData> {
  const parsed = JSON.parse(jsonText);
  const raw: StoreData = parsed.data ? parsed.data : parsed;
  if (!raw || !Array.isArray(raw.products) || !Array.isArray(raw.categories) || !raw.settings) {
    throw new Error('Invalid backup format');
  }
  const products = await Promise.all(
    raw.products.map(async (p) => ({
      ...p,
      images: await Promise.all(
        (p.images || []).map(async (img) =>
          img.startsWith('data:') ? await saveImageToDB(img) : img
        )
      ),
    }))
  );
  const logoImage = raw.settings.logoImage?.startsWith('data:')
    ? await saveImageToDB(raw.settings.logoImage)
    : raw.settings.logoImage || '';
  const heroImage = raw.settings.heroImage?.startsWith('data:')
    ? await saveImageToDB(raw.settings.heroImage)
    : raw.settings.heroImage || '';

  return {
    ...raw,
    products,
    settings: {
      ...raw.settings,
      logoImage,
      heroImage,
    },
  };
}
