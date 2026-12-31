import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, MessageSquareQuote, Save } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calcDiscountPercent } from '../../lib/storage';
import type { PriceMode } from '../../types';
import { SmartImage } from '../SmartImage';

export const BulkPriceManager: React.FC = () => {
  const { data, lang, bulkUpdatePrices, updateSettings, notify } = useStore();
  const isAr = lang === 'ar';

  const [drafts, setDrafts] = useState<Record<string, { price: string; compare: string }>>({});
  const [autoShow, setAutoShow] = useState(true);

  useEffect(() => {
    const next: Record<string, { price: string; compare: string }> = {};
    data.products.forEach((p) => {
      next[p.id] = {
        price: p.price !== null && p.price !== undefined ? String(p.price) : '',
        compare:
          p.compareAtPrice !== null && p.compareAtPrice !== undefined
            ? String(p.compareAtPrice)
            : '',
      };
    });
    setDrafts(next);
  }, [data.products]);

  const handleSaveAll = () => {
    const updates = data.products.map((p) => {
      const d = drafts[p.id] || { price: '', compare: '' };
      const pr = d.price.trim() === '' ? null : Number(d.price);
      const cp = d.compare.trim() === '' ? null : Number(d.compare);
      return {
        id: p.id,
        price: pr && !Number.isNaN(pr) && pr > 0 ? pr : null,
        compareAtPrice: cp && !Number.isNaN(cp) && cp > 0 ? cp : null,
      };
    });
    bulkUpdatePrices(updates);
    const hasAny = updates.some((u) => u.price !== null);
    if (autoShow && hasAny) {
      updateSettings({ priceMode: 'show' });
    }
    notify(
      isAr
        ? autoShow && hasAny
          ? 'تم حفظ الأسعار وتفعيل إظهارها في المتجر!'
          : 'تم حفظ جميع الأسعار بنجاح!'
        : 'All prices saved successfully!',
      'success'
    );
  };

  const modes: Array<{ id: PriceMode; labelAr: string; labelEn: string; icon: typeof Eye }> = [
    { id: 'hidden', labelAr: 'إخفاء الأسعار (قريباً)', labelEn: 'Hide Prices', icon: EyeOff },
    { id: 'on_request', labelAr: 'السعر عند الطلب', labelEn: 'Price on Request', icon: MessageSquareQuote },
    { id: 'show', labelAr: 'إظهار الأسعار للجميع', labelEn: 'Show Prices Live', icon: Eye },
  ];

  return (
    <div className="space-y-5">
      {/* Global Price Display Switch */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#111113] p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#e5c35b]">
            {isAr ? 'وضع عرض الأسعار في الموقع' : 'Storefront Price Display Mode'}
          </h3>
          <p className="text-xs text-[#a8a293]">
            {isAr
              ? 'يمكنك إخفاء الأسعار الآن، ثم تفعيلها بضغطة واحدة بعد ما تكتبها بالأسفل.'
              : 'Keep prices hidden while preparing, or reveal them across the store in one click.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {modes.map(({ id, labelAr, labelEn, icon: Icon }) => {
            const active = data.settings.priceMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  updateSettings({ priceMode: id });
                  notify(isAr ? `تم تغيير الوضع: ${labelAr}` : `Switched to: ${labelEn}`, 'gold');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition ${
                  active
                    ? 'border-[#d4af37] bg-[#d4af37] text-[#050505]'
                    : 'border-white/15 bg-[#0a0a0b] text-[#d6d1c4] hover:border-[#d4af37]/60'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{isAr ? labelAr : labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spreadsheet Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111113]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              {isAr ? 'جدول التسعير السريع لكل المنتجات' : 'Quick Bulk Price Table'}
            </h3>
            <p className="text-xs text-[#a8a293]">
              {isAr
                ? `العملة الحالية: ${data.settings.currency}`
                : `Current currency: ${data.settings.currency}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#d6d1c4]">
              <input
                type="checkbox"
                checked={autoShow}
                onChange={(e) => setAutoShow(e.target.checked)}
                className="h-4 w-4 accent-[#d4af37]"
              />
              <span>{isAr ? 'تفعيل عرض الأسعار تلقائياً' : 'Auto-enable live prices'}</span>
            </label>
            <button
              type="button"
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 rounded-full bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#050505] transition hover:bg-[#f7d825]"
            >
              <Save className="h-4 w-4" />
              <span>{isAr ? 'حفظ كل الأسعار' : 'Save All Prices'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#0a0a0b] text-[#e5c35b]">
              <tr>
                <th className="px-4 py-3 text-start">{isAr ? 'المنتج' : 'Product'}</th>
                <th className="px-4 py-3 text-start">SKU</th>
                <th className="px-4 py-3 text-start">
                  {isAr ? `السعر (${data.settings.currency})` : `Price (${data.settings.currency})`}
                </th>
                <th className="px-4 py-3 text-start">
                  {isAr ? 'السعر قبل الخصم' : 'Compare At'}
                </th>
                <th className="px-4 py-3 text-center">{isAr ? 'الخصم' : 'Discount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.products.map((p) => {
                const d = drafts[p.id] || { price: '', compare: '' };
                const pr = d.price ? Number(d.price) : null;
                const cp = d.compare ? Number(d.compare) : null;
                const disc = calcDiscountPercent(pr, cp);
                return (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          srcRef={p.images[0]}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-lg bg-[#050505] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-white">
                            {isAr ? p.nameAr : p.nameEn}
                          </p>
                          <p className="text-[10px] text-[#a8a293]">
                            {isAr ? p.nameEn : p.nameAr}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#a8a293]">{p.sku}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        dir="ltr"
                        value={d.price}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, price: e.target.value },
                          }))
                        }
                        placeholder="—"
                        className="w-28 rounded-lg border border-white/15 bg-[#09090a] px-3 py-2 font-mono text-xs text-[#f5dc82] focus:border-[#d4af37] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        dir="ltr"
                        value={d.compare}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...d, compare: e.target.value },
                          }))
                        }
                        placeholder="—"
                        className="w-28 rounded-lg border border-white/15 bg-[#09090a] px-3 py-2 font-mono text-xs text-[#a8a293] focus:border-[#d4af37] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      {disc > 0 ? (
                        <span className="rounded-full bg-[#f7d825] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#050505]">
                          -{disc}%
                        </span>
                      ) : (
                        <span className="text-[#a8a293]/50">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
