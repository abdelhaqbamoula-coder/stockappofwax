import React, { useEffect, useState } from 'react';
import { Download, Share, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'header' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
}) => {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#166534]">
          <Check className="h-4 w-4" />
          <span>{t.pwa.installedLabel}</span>
        </div>
      );
    }
    return null;
  }

  const canShowIOS = isIOS && !isInstallable;
  if (!isInstallable && !canShowIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowIOSGuide(true);
    }
  };

  const label = isInstallable ? t.pwa.installApp : t.pwa.installOnIOS;

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label={label}
          className="min-h-[40px] min-w-[40px] sm:px-3 rounded-xl border border-[#C9A227]/40 bg-[#151518] hover:border-[#D8B45A] hover:bg-[#1D1910] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
        >
          <Download className="h-4 w-4 text-[#D8B45A] shrink-0" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ) : variant === 'settings' ? (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C]"
        >
          <Download className="h-4 w-4" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C9A227]/40 bg-[#1B1810] hover:bg-[#C9A227] text-[#E8D69C] hover:text-[#0B0B0D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C]"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
        >
          <div className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] p-6 pb-safe shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="ios-install-title"
                  className="text-base font-bold text-white"
                >
                  {t.pwa.iosTitle}
                </h2>
                <p className="mt-1 text-sm text-[#B9B9BD]">{t.pwa.iosSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.common.close}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#B9B9BD] hover:bg-[#1F1F24] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-white">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B1810] border border-[#C9A227]/50 text-xs font-bold text-[#E8D69C]">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap leading-snug text-[#B9B9BD]">
                  {t.pwa.iosStep1}
                  <Share className="h-4 w-4 text-[#D8B45A] inline shrink-0" />
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B1810] border border-[#C9A227]/50 text-xs font-bold text-[#E8D69C]">
                  2
                </span>
                <span className="leading-snug text-[#B9B9BD]">{t.pwa.iosStep2}</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B1810] border border-[#C9A227]/50 text-xs font-bold text-[#E8D69C]">
                  3
                </span>
                <span className="leading-snug text-[#B9B9BD]">{t.pwa.iosStep3}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
