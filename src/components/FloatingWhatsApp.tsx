import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../lib/storage';

export const FloatingWhatsApp: React.FC = () => {
  const { data, lang, adminOpen } = useStore();
  const { settings } = data;
  if (adminOpen) return null;

  const isGroup =
    settings.whatsappMode !== 'number' &&
    Boolean(settings.whatsappGroupUrl && settings.whatsappGroupUrl.trim().startsWith('http'));

  const url = isGroup
    ? settings.whatsappGroupUrl.trim()
    : buildWhatsAppOrderUrl(
        settings.whatsappNumber,
        lang === 'ar'
          ? `أهلاً ${settings.brandName} 👋 عاوز أستفسر عن المنتجات والأسعار.`
          : `Hello ${settings.brandName} 👋 I'd like to inquire about your collection.`
      );

  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={isGroup ? (lang === 'ar' ? 'جروب الواتساب لتأكيد الحجز' : 'WhatsApp Group') : 'WhatsApp'}
      aria-label="WhatsApp"
      className="fixed bottom-5 end-5 z-30 flex items-center justify-center rounded-full bg-[#25d366] text-white shadow-xl shadow-black/40 transition-transform hover:scale-110 active:scale-95"
      style={{ width: 54, height: 54 }}
    >
      <MessageCircle className="h-7 w-7 fill-white text-[#25d366]" />
    </a>
  );
};
