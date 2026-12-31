import React from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2 px-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[#0c0c0d]/95 px-4 py-2.5 text-xs font-semibold text-[#f5f1e4] shadow-2xl backdrop-blur-md animate-slideUp"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#4be384]" />
          ) : toast.tone === 'error' ? (
            <XCircle className="h-4 w-4 text-red-400" />
          ) : (
            <Info className="h-4 w-4 text-[#e5c35b]" />
          )}
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
};
