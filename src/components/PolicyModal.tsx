import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TEXT } from '../lib/i18n';
import { openWhatsAppDestination } from '../lib/storage';

export const PolicyModal: React.FC = () => {
  const { data, lang, activePolicy, setActivePolicy, addExchangeRequest, notify } = useStore();
  const t = TEXT[lang];
  const { settings } = data;

  const [orderNum, setOrderNum] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  if (!activePolicy) return null;

  const titleMap = {
    shipping: t.shippingPolicy,
    refund: t.refundPolicy,
    exchange: t.exchangeRequest,
    contact: t.contact,
  };

  const handleExchangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addExchangeRequest({ orderNumber: orderNum.trim(), phone: phone.trim(), reason: reason.trim() });
    const msg =
      lang === 'ar'
        ? `طلب استبدال — ${settings.brandName}\n• رقم الطلب: ${orderNum}\n• رقم الهاتف: ${phone}\n• التفاصيل / السبب: ${reason}`
        : `Exchange Request — ${settings.brandName}\n• Order #: ${orderNum}\n• Phone: ${phone}\n• Reason: ${reason}`;
    openWhatsAppDestination(settings, msg).then((res) => {
      notify(
        res.mode === 'group' && res.copied
          ? lang === 'ar'
            ? 'تم إرسال إشعار للأدمن ونسخ الطلب للجروب!'
            : 'Admin notified & request copied for group!'
          : lang === 'ar'
            ? 'تم إرسال طلب الاستبدال للأدمن!'
            : 'Exchange request sent to admin!',
        'success'
      );
    });
    setOrderNum('');
    setPhone('');
    setReason('');
    setActivePolicy(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn"
      onClick={() => setActivePolicy(null)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-page)] p-6 shadow-2xl animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <h3 className="font-display text-xl font-bold tracking-wider uppercase text-[var(--text-accent)]">
            {titleMap[activePolicy]}
          </h3>
          <button
            type="button"
            onClick={() => setActivePolicy(null)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activePolicy === 'shipping' && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
            {lang === 'ar' ? settings.shippingPolicyAr : settings.shippingPolicyEn}
          </p>
        )}

        {activePolicy === 'refund' && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
            {lang === 'ar' ? settings.refundPolicyAr : settings.refundPolicyEn}
          </p>
        )}

        {activePolicy === 'exchange' && (
          <form onSubmit={handleExchangeSubmit} className="space-y-3.5">
            <p className="text-xs text-[var(--text-secondary)]">{t.exchangeFormSub}</p>
            <input
              required
              value={orderNum}
              onChange={(e) => setOrderNum(e.target.value)}
              placeholder={t.orderNumber}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.phone}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t.reason}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] py-3 text-xs font-bold text-[#050505]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.sendWhatsApp}</span>
            </button>
          </form>
        )}

        {activePolicy === 'contact' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)] space-y-2">
              <p>
                <strong className="text-[var(--text-primary)]">WhatsApp: </strong>
                <span className="font-mono" dir="ltr">+{settings.whatsappNumber}</span>
              </p>
              {settings.email && (
                <p>
                  <strong className="text-[var(--text-primary)]">Email: </strong>
                  <span className="font-mono">{settings.email}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                openWhatsAppDestination(
                  settings,
                  lang === 'ar'
                    ? `أهلاً ${settings.brandName}، عندي استفسار.`
                    : `Hello ${settings.brandName}, I have a question.`
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] py-3 text-xs font-bold text-[#050505]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.orderWhatsApp}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
