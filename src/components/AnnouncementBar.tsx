import React from 'react';
import { useStore } from '../context/StoreContext';

export const AnnouncementBar: React.FC = () => {
  const { data, lang } = useStore();
  const text = lang === 'ar' ? data.settings.announcementAr : data.settings.announcementEn;
  if (!text) return null;

  const chunks = Array.from({ length: 6 }, (_, i) => (
    <span
      key={i}
      className="inline-flex items-center gap-6 px-6 text-[11px] font-medium tracking-[0.16em] uppercase whitespace-nowrap text-[var(--text-accent)]"
    >
      <span>{text}</span>
      <span className="inline-block w-1.5 h-1.5 rotate-45 bg-[var(--accent)] opacity-70" />
    </span>
  ));

  return (
    <div
      className="marquee-wrapper relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2"
      dir="ltr"
    >
      <div className="marquee-track animate-marquee">
        <div className="flex shrink-0">{chunks}</div>
        <div className="flex shrink-0" aria-hidden="true">
          {chunks}
        </div>
      </div>
    </div>
  );
};
