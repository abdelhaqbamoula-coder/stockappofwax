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
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border text-sm font-medium shadow-md transition-opacity duration-150 ${
              isSuccess
                ? 'bg-[#202124] text-[#FFFFFF] border-[#33353A]'
                : isError
                ? 'bg-[#991B1B] text-[#FFFFFF] border-[#7F1D1D]'
                : 'bg-[#FFFFFF] text-[#202124] border-[#EAE8E1]'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-[#C9A227] shrink-0 mt-0.5" />
            ) : isError ? (
              <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#9F7A16] shrink-0 mt-0.5" />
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
