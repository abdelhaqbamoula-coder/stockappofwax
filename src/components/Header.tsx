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
    <header className="sticky top-0 z-20 h-16 lg:h-[76px] bg-[#0B0B0D]/90 backdrop-blur-md border-b border-[#29292D] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 pt-safe">
      {/* Left: Mobile Logo + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="lg:hidden shrink-0">
          <BrandLogo size="sm" showText={false} />
        </div>
        <h1 className="text-[17px] lg:text-[21px] font-bold tracking-tight text-white whitespace-nowrap truncate">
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
            className="min-h-[40px] min-w-[40px] sm:px-3.5 rounded-xl border border-[#29292D] bg-[#151518] hover:border-[#C9A227]/50 hover:bg-[#1B1B1F] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#D8B45A] ${isSyncing ? 'animate-spin' : ''}`} />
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
          className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border border-[#29292D] bg-[#151518] hover:border-[#C9A227]/50 hover:bg-[#1B1B1F] text-white flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
        >
          <Settings className="w-4 h-4 text-[#D8B45A]" />
        </button>
      </div>
    </header>
  );
};
