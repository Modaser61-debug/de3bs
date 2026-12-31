import React from 'react';
import { Banknote, PackageCheck, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';

export const TrustStrip: React.FC = () => {
  const { lang } = useStore();
  const t = TEXT[lang];

  const items = [
    { icon: Banknote, title: t.codTitle, sub: t.codSub },
    { icon: PackageCheck, title: t.tryTitle, sub: t.trySub },
    { icon: ShieldCheck, title: t.guaranteeBadgeTitle, sub: t.guaranteeBadgeSub },
  ];

  return (
    <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
        {items.map(({ icon: Icon, title, sub }, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-6 text-center transition hover:border-[var(--border-strong)]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-accent)]">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="text-xs font-bold tracking-[0.12em] uppercase text-[var(--text-primary)]">
              {title}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
