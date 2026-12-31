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
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 z-30 bg-[#0F0F12] border-[#29292D] ${
          isRTL ? 'lg:right-0 lg:border-l' : 'lg:left-0 lg:border-r'
        }`}
      >
        {/* Official Brand Header */}
        <div className="h-[76px] px-5 flex items-center border-b border-[#29292D]">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="w-full text-left rtl:text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-xl p-1 -m-1 transition-opacity hover:opacity-95"
          >
            <BrandLogo size="md" subtitle="Stock & Analytics" />
          </button>
        </div>

        {/* 4 Clean Primary Sections */}
        <nav className="flex-1 px-3.5 py-6 space-y-1.5" aria-label="Main navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-desktop-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] border ${
                  active
                    ? 'bg-[#1A1812] border-[#C9A227]/35 text-white font-semibold shadow-[inset_0_1px_0_rgba(232,214,156,0.08)]'
                    : 'border-transparent text-[#B9B9BD] font-medium hover:bg-[#151518] hover:text-white'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 bottom-2.5 w-[2.5px] rounded-full bg-[#C9A227] ${
                      isRTL ? 'right-1.5' : 'left-1.5'
                    }`}
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? 'text-[#D8B45A]' : 'text-[#8A8A90]'
                  }`}
                />
                <span className="whitespace-nowrap truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Utilities: PWA Install + Settings */}
        <div className="p-3.5 space-y-2 border-t border-[#29292D]">
          <PWAInstallButton variant="sidebar" />

          <button
            type="button"
            id="sidebar-settings-btn"
            onClick={onOpenSettings}
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-transparent hover:border-[#29292D] flex items-center justify-between gap-2 text-left rtl:text-right hover:bg-[#151518] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {t.nav.settings}
              </div>
              <div className="text-[11px] text-[#B9B9BD] truncate tabular-nums">
                {sheetsConnected
                  ? formattedSync
                    ? `${t.dashboard.lastSynced} ${formattedSync}`
                    : t.settings.connected
                  : t.settings.notConnected}
              </div>
            </div>
            <Settings className="w-4 h-4 text-[#D8B45A]/80 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation (4 evenly spaced tabs, 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F0F12]/95 backdrop-blur-md border-t border-[#29292D] pb-safe"
      >
        <div className="grid grid-cols-4 h-[64px] items-center">
          {items.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-mobile-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9A227] ${
                  active ? 'text-white' : 'text-[#8A8A90]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-full bg-[#C9A227]"
                  />
                )}
                <div
                  className={`flex items-center justify-center rounded-lg px-2.5 py-0.5 transition-colors ${
                    active ? 'bg-[#C9A227]/12' : ''
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] ${
                      active ? 'text-[#D8B45A]' : 'text-[#8A8A90]'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10.5px] leading-none whitespace-nowrap truncate max-w-[78px] ${
                    active ? 'font-semibold text-[#E8D69C]' : 'font-medium text-[#B9B9BD]'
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
