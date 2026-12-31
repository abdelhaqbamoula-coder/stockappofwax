import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../i18n';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#202124] text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b border-[#33353A]"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E6D28A] shrink-0" aria-hidden="true" />
      <span>{t.pwa.offlineBanner}</span>
    </div>
  );
};
