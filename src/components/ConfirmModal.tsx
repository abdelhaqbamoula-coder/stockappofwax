import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '../i18n';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  destructive = false,
  busy = false,
  onCancel,
  onConfirm,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, busy, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] p-6 shadow-2xl">
        <h2
          id="confirm-modal-title"
          className="text-lg font-semibold tracking-tight text-white"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#B9B9BD]">{message}</p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 text-sm font-medium text-[#B9B9BD] transition-colors hover:text-white hover:border-[#404048] disabled:opacity-50 cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
              destructive
                ? 'bg-[#B91C1C] text-white hover:bg-[#DC2626]'
                : 'bg-[#C9A227] text-[#0B0B0D] hover:bg-[#D8B45A]'
            }`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
