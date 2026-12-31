export type Language = 'ar' | 'en';

export type PriceMode = 'hidden' | 'on_request' | 'show';

export type ThemePreset = 'obsidian-gold' | 'stone-navy';

export type WhatsAppMode = 'group' | 'number';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface ProductColor {
  nameAr: string;
  nameEn: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  descriptionAr: string;
  descriptionEn: string;
  price: number | null;
  compareAtPrice: number | null;
  images: string[];
  sizes: string[];
  colors: ProductColor[];
  stockStatus: 'in_stock' | 'sold_out' | 'low_stock';
  badge?: 'NEW' | 'SALE' | 'LIMITED' | 'PREMIUM' | '';
  promoRibbonAr?: string;
  promoRibbonEn?: string;
  featured: boolean;
  showOnHome: boolean;
  hasWarranty: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  showOnHome: boolean;
  order: number;
}

export interface Branch {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  mapsUrl: string;
}

export interface OrderItem {
  productId: string;
  nameAr: string;
  nameEn: string;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number | null;
  image: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note?: string;
  at: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number | null;
  hasUnpricedItems: boolean;
  status: OrderStatus;
  trackingCode?: string;
  trackingNote?: string;
  statusHistory?: OrderStatusEvent[];
  createdAt: string;
  updatedAt?: string;
}

export interface AdminNotification {
  id: string;
  type: 'order' | 'exchange' | 'subscriber' | 'whatsapp_click';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  refId?: string;
  read: boolean;
  createdAt: string;
}

export interface ExchangeRequest {
  id: string;
  orderNumber: string;
  phone: string;
  reason: string;
  createdAt: string;
  status: 'new' | 'done';
}

export interface OfferItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  badgeAr: string;
  badgeEn: string;
  code?: string;
  active: boolean;
  createdAt: string;
}

export interface PublicAlert {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  tag: 'offer' | 'drop' | 'info';
  active: boolean;
  createdAt: string;
}

export interface StoreSettings {
  brandName: string;
  taglineAr: string;
  taglineEn: string;
  logoImage: string;
  announcementAr: string;
  announcementEn: string;
  currency: string;
  priceMode: PriceMode;
  theme: ThemePreset;
  whatsappMode: WhatsAppMode;
  whatsappGroupUrl: string;
  whatsappNumber: string;
  soundNotifications: boolean;
  desktopNotifications: boolean;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  email: string;
  freeShippingThreshold: number;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  heroImage: string;
  warrantyTitleAr: string;
  warrantyTitleEn: string;
  warrantyDays: number;
  warrantyBodyAr: string;
  warrantyBodyEn: string;
  shippingPolicyAr: string;
  shippingPolicyEn: string;
  refundPolicyAr: string;
  refundPolicyEn: string;
  branches: Branch[];
  adminPassword?: string; // legacy fallback only — cleared on upgrade
  adminPasswordHash?: string; // SHA-256 hex digest
  subscribers: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  size: string;
  color?: string;
  quantity: number;
}

export interface StoreData {
  products: Product[];
  categories: Category[];
  orders: Order[];
  notifications: AdminNotification[];
  exchangeRequests: ExchangeRequest[];
  offers: OfferItem[];
  publicAlerts: PublicAlert[];
  settings: StoreSettings;
}

export type PolicyKey = 'shipping' | 'refund' | 'exchange' | 'contact' | null;
