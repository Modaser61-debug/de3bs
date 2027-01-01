import React, { useRef, useState } from 'react';
import { ImagePlus, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadImageToSupabase } from '../../lib/dbMappers';
import type { Product, ProductColor } from '../../types';
import { SmartImage } from '../SmartImage';

interface ProductEditorModalProps {
  initial?: Product | null;
  onClose: () => void;
  onSave: (p: Product) => void;
}

const SIZE_PRESETS = [
  { label: 'ملابس (S-XXL)', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { label: 'أحذية (37-45)', sizes: ['37', '38', '39', '40', '41', '42', '43', '44', '45'] },
  { label: 'نسائي (36-41)', sizes: ['36', '37', '38', '39', '40', '41'] },
  { label: 'أطفال (22-30)', sizes: ['22', '23', '24', '25', '26', '27', '28', '29', '30'] },
  { label: 'مقاس موحد (OS)', sizes: ['OS'] },
];

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const { data, lang, notify } = useStore();
  const isAr = lang === 'ar';
  const fileRef = useRef<HTMLInputElement>(null);

  const [nameAr, setNameAr] = useState(initial?.nameAr || '');
  const [nameEn, setNameEn] = useState(initial?.nameEn || '');
  const [sku, setSku] = useState(initial?.sku || `D3B-${Math.floor(100 + Math.random() * 900)}`);
  const [categoryId, setCategoryId] = useState(
    initial?.categoryId || data.categories[0]?.id || ''
  );
  const [descriptionAr, setDescriptionAr] = useState(initial?.descriptionAr || '');
  const [descriptionEn, setDescriptionEn] = useState(initial?.descriptionEn || '');
  const [priceStr, setPriceStr] = useState(
    initial?.price !== null && initial?.price !== undefined ? String(initial.price) : ''
  );
  const [compareStr, setCompareStr] = useState(
    initial?.compareAtPrice !== null && initial?.compareAtPrice !== undefined
      ? String(initial.compareAtPrice)
      : ''
  );
  const [sizesStr, setSizesStr] = useState((initial?.sizes || ['S', 'M', 'L', 'XL']).join(', '));
  const [images, setImages] = useState<string[]>(initial?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [colors, setColors] = useState<ProductColor[]>(initial?.colors || []);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#141414');
  const [stockStatus, setStockStatus] = useState<Product['stockStatus']>(
    initial?.stockStatus || 'in_stock'
  );
  const [badge, setBadge] = useState<Product['badge']>(initial?.badge || '');
  const [promoRibbonAr, setPromoRibbonAr] = useState(initial?.promoRibbonAr || '');
  const [promoRibbonEn, setPromoRibbonEn] = useState(initial?.promoRibbonEn || '');
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [hasWarranty, setHasWarranty] = useState(initial?.hasWarranty ?? true);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const refs: string[] = [];
      let failed = 0;
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        try {
          const publicUrl = await uploadImageToSupabase(file, 'products');
          refs.push(publicUrl);
        } catch (err) {
          failed += 1;
          notify(
            err instanceof Error
              ? err.message
              : isAr
                ? 'فشل رفع الصورة إلى السحابة'
                : 'Cloud upload failed',
            'error'
          );
        }
      }
      if (refs.length > 0) {
        setImages((prev) => [...prev, ...refs]);
        notify(
          isAr
            ? `تم رفع ${refs.length} صورة سحابياً وستظهر لكل العملاء!`
            : `Uploaded ${refs.length} cloud image(s)!`,
          'success'
        );
      } else if (failed > 0 && refs.length === 0) {
        // Error already toasted above
      }
    } finally {
      setUploading(false);
    }
  };

  const hasLocalOnlyImages = images.some((im) => im.startsWith('idb:'));

  const addColor = () => {
    if (!colorName.trim()) return;
    setColors((prev) => [...prev, { nameAr: colorName.trim(), nameEn: colorName.trim(), hex: colorHex }]);
    setColorName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameEn.trim()) {
      notify(isAr ? 'اكتب اسم المنتج أولاً' : 'Enter product name', 'error');
      return;
    }

    const parsedPrice = priceStr.trim() === '' ? null : Number(priceStr);
    const parsedCompare = compareStr.trim() === '' ? null : Number(compareStr);

    const product: Product = {
      id: initial?.id || `prod-${Date.now()}`,
      sku: sku.trim() || `D3B-${Date.now().toString().slice(-4)}`,
      nameAr: nameAr.trim() || nameEn.trim(),
      nameEn: (nameEn.trim() || nameAr.trim()).toUpperCase(),
      categoryId: categoryId || data.categories[0]?.id || '',
      descriptionAr: descriptionAr.trim(),
      descriptionEn: descriptionEn.trim(),
      price: parsedPrice && !Number.isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
      compareAtPrice:
        parsedCompare && !Number.isNaN(parsedCompare) && parsedCompare > 0 ? parsedCompare : null,
      images,
      sizes: sizesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors,
      stockStatus,
      badge,
      promoRibbonAr: promoRibbonAr.trim(),
      promoRibbonEn: promoRibbonEn.trim(),
      featured,
      showOnHome: true,
      hasWarranty,
      createdAt: initial?.createdAt || new Date().toISOString(),
    };

    onSave(product);
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#d4af37]/50 bg-[#0b0b0c] text-[#f5f1e4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 px-5 py-4">
          <h3 className="text-base font-bold text-[#e5c35b]">
            {initial
              ? isAr
                ? 'تعديل المنتج'
                : 'Edit Product'
              : isAr
                ? 'إضافة منتج جديد'
                : 'Add New Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d4af37]/30 text-[#e5c35b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Images uploader */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#e5c35b]">
              {isAr ? 'صور المنتج (الأولى هي الرئيسية)' : 'Product Images (First = Cover)'}
            </label>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d4af37]/35 bg-[#111113] p-5 text-center transition hover:border-[#d4af37]"
            >
              <Upload className="h-6 w-6 text-[#d4af37]" />
              <p className="text-xs text-[#cfcac0]">
                {uploading
                  ? isAr
                    ? 'جاري رفع الصور...'
                    : 'Uploading...'
                  : isAr
                    ? 'اسحب الصور هنا أو اضغط للرفع من جهازك / موبايلك'
                    : 'Drag & drop images here, or click to upload'}
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>

            {/* Optional URL input */}
            <div className="flex gap-2">
              <input
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder={isAr ? 'أو الصق رابط صورة مباشر...' : 'Or paste image URL...'}
                className="flex-1 rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!imageUrlInput.trim()) return;
                  setImages((prev) => [...prev, imageUrlInput.trim()]);
                  setImageUrlInput('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4af37]/50 px-3 py-2 text-xs font-semibold text-[#e5c35b] hover:bg-[#d4af37]/15"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>

            {hasLocalOnlyImages && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs text-amber-200 leading-relaxed">
                {isAr
                  ? 'تنبيه: بعض الصور الحالية محفوظة محلياً فقط ولا تظهر للعملاء. احذفها وأعد رفعها الآن ليتم حفظها سحابياً على Supabase وتظهر للجميع.'
                  : 'Warning: some images are local-only (idb:) and invisible to customers. Remove and re-upload them now to store them in the cloud.'}
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {images.map((im, idx) => (
                  <div
                    key={idx}
                    className={`group relative aspect-square overflow-hidden rounded-lg border-2 ${
                      idx === 0 ? 'border-[#d4af37]' : 'border-white/10'
                    }`}
                  >
                    <SmartImage srcRef={im} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/60 opacity-0 transition group-hover:opacity-100">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => [
                              prev[idx],
                              ...prev.filter((_, i) => i !== idx),
                            ])
                          }
                          title={isAr ? 'تعيين كرئيسية' : 'Set as cover'}
                          className="rounded-full bg-[#d4af37] p-1 text-black"
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-full bg-red-500 p-1 text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    {idx === 0 && (
                      <span className="absolute bottom-0 inset-x-0 bg-[#d4af37] py-0.5 text-center text-[9px] font-bold text-black">
                        {isAr ? 'رئيسية' : 'COVER'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Names */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'اسم المنتج (عربي) *' : 'Name (Arabic) *'}
              </label>
              <input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: هودي أسود أوفرسايز"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'اسم المنتج (إنجليزي)' : 'Name (English)'}
              </label>
              <input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. OVERSIZED BLACK HOODIE"
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Category, SKU, Badge, Stock */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'القسم' : 'Category'}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 font-mono text-xs focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'الشارة' : 'Badge'}</label>
              <select
                value={badge}
                onChange={(e) => setBadge(e.target.value as Product['badge'])}
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
              >
                <option value="">{isAr ? 'بدون' : 'None'}</option>
                <option value="NEW">NEW / جديد</option>
                <option value="PREMIUM">PREMIUM / بريميوم</option>
                <option value="LIMITED">LIMITED / محدود</option>
                <option value="SALE">SALE / تخفيض</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">{isAr ? 'التوفر' : 'Stock'}</label>
              <select
                value={stockStatus}
                onChange={(e) => setStockStatus(e.target.value as Product['stockStatus'])}
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2.5 text-xs focus:border-[#d4af37] focus:outline-none"
              >
                <option value="in_stock">{isAr ? 'متاح' : 'In Stock'}</option>
                <option value="low_stock">{isAr ? 'كمية محدودة' : 'Low Stock'}</option>
                <option value="sold_out">{isAr ? 'نفذت الكمية' : 'Sold Out'}</option>
              </select>
            </div>
          </div>

          {/* Prices (optional!) */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#d4af37]/25 bg-[#121210] p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e5c35b]">
                {isAr ? 'السعر (اختياري — اتركه فارغاً بدون سعر)' : 'Price (optional)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder={isAr ? 'مثال: 1299' : 'e.g. 1299'}
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#09090a] px-3 py-2 font-mono text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'السعر قبل الخصم (اختياري)' : 'Compare-at Price (optional)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={compareStr}
                onChange={(e) => setCompareStr(e.target.value)}
                placeholder={isAr ? 'مثال: 1599' : 'e.g. 1599'}
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#09090a] px-3 py-2 font-mono text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Sizes + presets */}
          <div className="space-y-2">
            <label className="block text-xs text-[#a8a293]">
              {isAr ? 'المقاسات (مفصولة بفاصلة)' : 'Sizes (comma-separated)'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSizesStr(preset.sizes.join(', '))}
                  className="rounded-full border border-[#d4af37]/30 px-2.5 py-1 text-[10px] font-semibold text-[#e5c35b] hover:bg-[#d4af37]/15"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              value={sizesStr}
              onChange={(e) => setSizesStr(e.target.value)}
              dir="ltr"
              className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2 font-mono text-xs focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          {/* Colors */}
          <div className="space-y-2">
            <label className="block text-xs text-[#a8a293]">{isAr ? 'الألوان' : 'Colors'}</label>
            <div className="flex flex-wrap items-center gap-2">
              {colors.map((c, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121215] px-2.5 py-1 text-xs"
                >
                  <span className="h-3 w-3 rounded-full border border-white/25" style={{ background: c.hex }} />
                  {c.nameAr}
                  <button
                    type="button"
                    onClick={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-white/50 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded border border-white/15 bg-transparent"
              />
              <input
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                placeholder={isAr ? 'اسم اللون...' : 'Color name...'}
                className="flex-1 rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
              />
              <button
                type="button"
                onClick={addColor}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4af37]/40 px-3 py-2 text-xs font-semibold text-[#e5c35b]"
              >
                <Plus className="h-3.5 w-3.5" />
                {isAr ? 'إضافة لون' : 'Add'}
              </button>
            </div>
          </div>

          {/* Promo Ribbon */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'شريط عرض على الكارت (عربي - اختياري)' : 'Card Promo Ribbon (AR)'}
              </label>
              <input
                value={promoRibbonAr}
                onChange={(e) => setPromoRibbonAr(e.target.value)}
                placeholder="مثال: اطلب قطعتين ووفر 10%"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'شريط عرض على الكارت (إنجليزي - اختياري)' : 'Card Promo Ribbon (EN)'}
              </label>
              <input
                value={promoRibbonEn}
                onChange={(e) => setPromoRibbonEn(e.target.value)}
                placeholder="BUY 2 & SAVE 10%"
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'الوصف (عربي)' : 'Description (AR)'}
              </label>
              <textarea
                rows={3}
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#a8a293]">
                {isAr ? 'الوصف (إنجليزي)' : 'Description (EN)'}
              </label>
              <textarea
                rows={3}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-[#121215] px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Checkboxes */}
          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#d4af37]"
              />
              <span>{isAr ? 'إظهار في قسم لا تفوّت الفرصة' : "Feature in Don't Miss It"}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hasWarranty}
                onChange={(e) => setHasWarranty(e.target.checked)}
                className="h-4 w-4 accent-[#d4af37]"
              />
              <span>{isAr ? 'إرفاق شهادة ضمان المنتج' : 'Include Guarantee Card'}</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-[#cfcac0]"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#d4af37] px-7 py-2.5 text-xs font-bold text-[#050505] transition hover:bg-[#f7d825]"
            >
              {isAr ? 'حفظ المنتج' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
