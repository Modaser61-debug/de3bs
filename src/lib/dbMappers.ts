import type {
  AdminNotification,
  Category,
  ExchangeRequest,
  OfferItem,
  Order,
  OrderStatus,
  Product,
  PublicAlert,
} from '../types';
import { MEDIA_BUCKET, supabase } from './supabase';

export function mapCategoryFromDb(row: Record<string, any>): Category {
  return {
    id: row.id,
    slug: row.slug || row.id,
    nameAr: row.name_ar || '',
    nameEn: row.name_en || '',
    subtitleAr: row.subtitle_ar || '',
    subtitleEn: row.subtitle_en || '',
    showOnHome: Boolean(row.show_on_home),
    order: Number(row.sort_order ?? 0),
  };
}

export function mapCategoryToDb(c: Category) {
  return {
    id: c.id,
    slug: c.slug,
    name_ar: c.nameAr,
    name_en: c.nameEn,
    subtitle_ar: c.subtitleAr || '',
    subtitle_en: c.subtitleEn || '',
    show_on_home: c.showOnHome,
    sort_order: c.order,
  };
}

export function mapProductFromDb(row: Record<string, any>): Product {
  return {
    id: row.id,
    sku: row.sku || '',
    nameAr: row.name_ar || '',
    nameEn: row.name_en || '',
    categoryId: row.category_id || '',
    descriptionAr: row.description_ar || '',
    descriptionEn: row.description_en || '',
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    compareAtPrice:
      row.compare_at_price !== null && row.compare_at_price !== undefined
        ? Number(row.compare_at_price)
        : null,
    images: Array.isArray(row.images) ? row.images : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    stockStatus: row.stock_status || 'in_stock',
    badge: row.badge || '',
    promoRibbonAr: row.promo_ribbon_ar || '',
    promoRibbonEn: row.promo_ribbon_en || '',
    featured: Boolean(row.featured),
    showOnHome: Boolean(row.show_on_home),
    hasWarranty: Boolean(row.has_warranty),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapProductToDb(p: Product) {
  return {
    id: p.id,
    sku: p.sku,
    name_ar: p.nameAr,
    name_en: p.nameEn,
    category_id: p.categoryId,
    description_ar: p.descriptionAr || '',
    description_en: p.descriptionEn || '',
    price: p.price,
    compare_at_price: p.compareAtPrice,
    images: p.images || [],
    sizes: p.sizes || [],
    colors: p.colors || [],
    stock_status: p.stockStatus,
    badge: p.badge || '',
    promo_ribbon_ar: p.promoRibbonAr || '',
    promo_ribbon_en: p.promoRibbonEn || '',
    featured: p.featured,
    show_on_home: p.showOnHome,
    has_warranty: p.hasWarranty,
  };
}

export function mapOfferFromDb(row: Record<string, any>): OfferItem {
  return {
    id: row.id,
    titleAr: row.title_ar || '',
    titleEn: row.title_en || '',
    descriptionAr: row.description_ar || '',
    descriptionEn: row.description_en || '',
    badgeAr: row.badge_ar || '',
    badgeEn: row.badge_en || '',
    code: row.code || '',
    active: Boolean(row.active),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapOfferToDb(o: OfferItem) {
  return {
    id: o.id,
    title_ar: o.titleAr,
    title_en: o.titleEn || o.titleAr,
    description_ar: o.descriptionAr || '',
    description_en: o.descriptionEn || o.descriptionAr || '',
    badge_ar: o.badgeAr || 'عرض خاص',
    badge_en: o.badgeEn || 'OFFER',
    code: o.code || '',
    active: o.active,
  };
}

export function mapPublicAlertFromDb(row: Record<string, any>): PublicAlert {
  return {
    id: row.id,
    titleAr: row.title_ar || '',
    titleEn: row.title_en || '',
    bodyAr: row.body_ar || '',
    bodyEn: row.body_en || '',
    tag: row.tag || 'info',
    active: Boolean(row.active),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapPublicAlertToDb(a: PublicAlert) {
  return {
    id: a.id,
    title_ar: a.titleAr,
    title_en: a.titleEn || a.titleAr,
    body_ar: a.bodyAr || '',
    body_en: a.bodyEn || a.bodyAr || '',
    tag: a.tag,
    active: a.active,
  };
}

export function mapOrderFromDb(row: Record<string, any>): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name || row.customer_first_name || '',
    phone: row.phone || '',
    governorate: row.governorate || '',
    address: row.address || '',
    notes: row.notes || '',
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: row.subtotal !== null && row.subtotal !== undefined ? Number(row.subtotal) : null,
    hasUnpricedItems: Boolean(row.has_unpriced_items),
    status: (row.status || 'pending') as OrderStatus,
    trackingCode: row.tracking_code || '',
    trackingNote: row.tracking_note || '',
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
  };
}

export function mapNotificationFromDb(row: Record<string, any>): AdminNotification {
  return {
    id: row.id,
    type: row.type || 'order',
    titleAr: row.title_ar || '',
    titleEn: row.title_en || '',
    bodyAr: row.body_ar || '',
    bodyEn: row.body_en || '',
    refId: row.ref_id || '',
    read: Boolean(row.read),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapExchangeFromDb(row: Record<string, any>): ExchangeRequest {
  return {
    id: row.id,
    orderNumber: row.order_number || '',
    phone: row.phone || '',
    reason: row.reason || '',
    status: row.status || 'new',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

/**
 * Uploads an image file via the secure `upload-media` Edge Function (validates admin session token)
 * and stores it in Supabase Storage (`de3bs-media`), returning a public HTTPS URL visible on ALL devices.
 */
export async function uploadImageToSupabase(
  file: File,
  folder = 'products',
  adminToken?: string
): Promise<string> {
  const token = adminToken || (() => {
    try {
      return localStorage.getItem('de3bs_admin_token_v1') || '';
    } catch {
      return '';
    }
  })();

  if (!token) {
    throw new Error('يجب تسجيل الدخول للأدمن أولاً لرفع الصور');
  }

  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  form.append('token', token);

  const supabaseUrl =
    import.meta.env.VITE_SUPABASE_URL || 'https://cnqvzlrrvaravfqmcbwr.supabase.co';
  const res = await fetch(`${supabaseUrl}/functions/v1/upload-media`, {
    method: 'POST',
    headers: {
      'x-admin-token': token,
    },
    body: form,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload?.url) {
    throw new Error(payload?.error || `Upload failed (${res.status})`);
  }
  return String(payload.url);
}
