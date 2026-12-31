import React from 'react';
import { RefreshCw, Settings } from 'lucide-react';
import { NavTab } from '../types';
import { useLanguage } from '../i18n';
import { useStock } from '../context/StockContext';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  currentTab: NavTab;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, onOpenSettings }) => {
  const { t } = useLanguage();
  const { sheetsConnected, isSyncing, lastSyncTime, refreshFromSheets } = useStock();

  const title =
    currentTab === 'dashboard'
      ? t.dashboard.title
      : currentTab === 'analytics'
      ? t.analytics.title
      : currentTab === 'stock'
      ? t.stock.title
      : t.notes.title;

  const formattedSync = lastSyncTime
    ? new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <header className="sticky top-0 z-20 h-14 lg:h-[68px] bg-white/95 backdrop-blur-md border-b border-[#EAE8E1] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 pt-safe">
      {/* Left: Mobile Logo + Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="lg:hidden shrink-0">
          <BrandLogo size="sm" showText={false} />
        </div>
        <h1 className="text-[17px] lg:text-[20px] font-bold tracking-tight text-[#202124] whitespace-nowrap truncate">
          {title}
        </h1>
      </div>

      {/* Right: Install (when supported) + Sync Refresh + Mobile Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="lg:hidden">
          <PWAInstallButton variant="header" />
        </div>

        {sheetsConnected && (
          <button
            type="button"
            id="header-refresh-btn"
            onClick={() => refreshFromSheets(false)}
            disabled={isSyncing}
            title={formattedSync ? `${t.dashboard.lastSynced} ${formattedSync}` : t.common.refresh}
            className="min-h-[40px] min-w-[40px] sm:px-3.5 rounded-lg border border-[#EAE8E1] bg-white hover:bg-[#F7F7F5] text-[#202124] text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#9F7A16] ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">
              {isSyncing ? t.common.syncing : t.common.refresh}
            </span>
          </button>
        )}

        <button
          type="button"
          id="header-settings-btn"
          onClick={onOpenSettings}
          aria-label={t.nav.settings}
          className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg border border-[#EAE8E1] bg-white hover:bg-[#F7F7F5] text-[#202124] flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
        >
          <Settings className="w-4 h-4 text-[#777777]" />
        </button>
      </div>
    </header>
  );
};
