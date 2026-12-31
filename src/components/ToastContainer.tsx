import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStock } from '../context/StockContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStock();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-[76px] lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 flex flex-col gap-2 sm:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border text-sm font-medium shadow-xl transition-opacity duration-150 ${
              isSuccess
                ? 'bg-[#151518] text-white border-[#C9A227]/45'
                : isError
                ? 'bg-[#241315] text-[#FCA5A5] border-[#7F2F36]'
                : 'bg-[#151518] text-white border-[#29292D]'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-[#D8B45A] shrink-0 mt-0.5" />
            ) : isError ? (
              <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#E8D69C] shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
