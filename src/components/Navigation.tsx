import React from 'react';
import { BarChart3, LayoutDashboard, Package, StickyNote, Settings } from 'lucide-react';
import { NavTab } from '../types';
import { useLanguage } from '../i18n';
import { useStock } from '../context/StockContext';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentTab,
  onSelectTab,
  onOpenSettings,
}) => {
  const { t, isRTL } = useLanguage();
  const { sheetsConnected, lastSyncTime } = useStock();

  const items: {
    id: NavTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: t.nav.dashboard, mobileLabel: t.nav.dashboard, icon: LayoutDashboard },
    {
      id: 'analytics',
      label: t.nav.analytics,
      mobileLabel: 'Analytics',
      icon: BarChart3,
    },
    { id: 'stock', label: t.nav.stock, mobileLabel: t.nav.stock, icon: Package },
    { id: 'notes', label: t.nav.notes, mobileLabel: t.nav.notes, icon: StickyNote },
  ];

  const formattedSync = lastSyncTime
    ? new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 z-30 bg-white border-[#EAE8E1] ${
          isRTL ? 'lg:right-0 lg:border-l' : 'lg:left-0 lg:border-r'
        }`}
      >
        {/* Official Brand Header */}
        <div className="h-[68px] px-5 flex items-center border-b border-[#EAE8E1]">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="w-full text-left rtl:text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-lg p-1 -m-1"
          >
            <BrandLogo size="md" subtitle="Stock & Analytics" />
          </button>
        </div>

        {/* 4 Clean Primary Sections */}
        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Main navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-desktop-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] ${
                  active
                    ? 'bg-[#202124] text-white'
                    : 'text-[#555555] hover:bg-[#F7F7F5] hover:text-[#202124]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? 'text-[#E6D28A]' : 'text-[#777777]'
                  }`}
                />
                <span className="whitespace-nowrap truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Utilities: PWA Install + Settings */}
        <div className="p-3 space-y-2 border-t border-[#EAE8E1]">
          <PWAInstallButton variant="sidebar" />

          <button
            type="button"
            id="sidebar-settings-btn"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left rtl:text-right hover:bg-[#F7F7F5] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#202124] truncate">
                {t.nav.settings}
              </div>
              <div className="text-[11px] text-[#777777] truncate tabular-nums">
                {sheetsConnected
                  ? formattedSync
                    ? `${t.dashboard.lastSynced} ${formattedSync}`
                    : t.settings.connected
                  : t.settings.notConnected}
              </div>
            </div>
            <Settings className="w-4 h-4 text-[#777777] shrink-0" />
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation (4 evenly spaced tabs, 62px height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE8E1] pb-safe"
      >
        <div className="grid grid-cols-4 h-[62px] items-center">
          {items.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-mobile-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9A227] ${
                  active ? 'text-[#202124]' : 'text-[#777777]'
                }`}
              >
                <div
                  className={`flex items-center justify-center rounded-lg px-2.5 py-0.5 transition-colors ${
                    active ? 'bg-[#FBF8EE]' : ''
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] ${
                      active ? 'text-[#9F7A16]' : 'text-[#777777]'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10.5px] leading-none whitespace-nowrap truncate max-w-[78px] ${
                    active ? 'font-bold text-[#202124]' : 'font-medium'
                  }`}
                >
                  {item.id === 'analytics' ? (item.label.length > 10 ? item.mobileLabel : item.label) : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
