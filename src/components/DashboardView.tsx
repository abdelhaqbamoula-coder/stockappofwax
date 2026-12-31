import React, { useMemo, useState } from 'react';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { MACHINE_CATEGORIES } from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';
import { NavTab } from '../types';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  onOpenSettings: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenSettings,
}) => {
  const { t } = useLanguage();
  const {
    stockItems,
    totalBottlesAvailable,
    currentMonthKey,
    currentMonthConsumed,
    lowStockItems,
    monthlyConsumptionStats,
    sheetsConnected,
    isLowStock,
    getMinThreshold,
  } = useStock();

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);

  const selectedMonth = useMemo(() => {
    return (
      monthlyConsumptionStats.find((m) => m.monthKey === selectedMonthKey) ||
      monthlyConsumptionStats[monthlyConsumptionStats.length - 1]
    );
  }, [monthlyConsumptionStats, selectedMonthKey]);

  const maxBarValue = useMemo(() => {
    const peak = Math.max(...monthlyConsumptionStats.map((m) => m.totalBottles), 0);
    return peak > 0 ? peak : 1;
  }, [monthlyConsumptionStats]);

  const totalConsumptionAllMonths = useMemo(
    () => monthlyConsumptionStats.reduce((sum, m) => sum + m.totalBottles, 0),
    [monthlyConsumptionStats]
  );

  const bottleWord = (n: number) => (n === 1 ? t.common.bottle : t.common.bottles);

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Honest local-mode notice when Google Sheets isn't configured yet */}
      {!sheetsConnected && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#555555]">{t.dashboard.localModeNotice}</p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] px-4 rounded-xl bg-[#202124] hover:bg-[#33353A] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
          >
            {t.dashboard.connectSheetsBtn}
          </button>
        </div>
      )}

      {/* Quick Stock Summary — 3 crisp figures */}
      <section aria-label="Quick stock summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#777777]">{t.dashboard.totalAvailable}</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#202124]">
              {totalBottlesAvailable}
            </span>
            <span className="text-sm text-[#777777]">{bottleWord(totalBottlesAvailable)}</span>
          </div>
        </div>

        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#777777]">{t.dashboard.consumedThisMonth}</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#202124]">
              {currentMonthConsumed}
            </span>
            <span className="text-sm text-[#777777]">{bottleWord(currentMonthConsumed)}</span>
          </div>
        </div>

        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#777777]">{t.dashboard.lowStockAlerts}</span>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span
                className={`text-3xl font-bold font-mono tabular-nums ${
                  lowStockItems.length > 0 ? 'text-[#9F7A16]' : 'text-[#202124]'
                }`}
              >
                {lowStockItems.length}
              </span>
              <span className="text-sm text-[#777777]">
                {lowStockItems.length === 0 ? t.dashboard.allHealthy : `/ ${stockItems.length}`}
              </span>
            </div>
            {lowStockItems.length > 0 && (
              <AlertTriangle className="w-5 h-5 text-[#9F7A16] shrink-0" aria-hidden="true" />
            )}
          </div>
        </div>
      </section>

      {/* Total Stock Overview — 3 Machine Categories */}
      <section aria-labelledby="stock-overview-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="stock-overview-heading" className="text-base font-bold text-[#202124]">
            {t.dashboard.stockOverview}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="min-h-[36px] text-xs font-semibold text-[#202124] hover:text-[#9F7A16] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-md px-1"
          >
            <span>{t.dashboard.openStock}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {MACHINE_CATEGORIES.map((cat) => {
            const catItems = stockItems.filter((item) => item.machineCategory === cat.id);
            const catTotal = catItems.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <div
                key={cat.id}
                className="bg-white border border-[#EAE8E1] rounded-2xl p-5 flex flex-col"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#F0EEE8]">
                  <div>
                    <h3 className="text-sm font-bold text-[#202124]">{cat.label}</h3>
                    <p className="text-xs text-[#777777] tabular-nums">
                      {cat.machineCount}{' '}
                      {cat.machineCount === 1 ? t.common.machine : t.common.machines}
                    </p>
                  </div>
                  <div className="text-right rtl:text-left">
                    <span className="text-lg font-bold font-mono tabular-nums text-[#202124]">
                      {catTotal}
                    </span>
                    <span className="block text-[11px] text-[#777777]">
                      {bottleWord(catTotal)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[#F0EEE8] flex-1">
                  {cat.materials.map((mat) => {
                    const matItems = catItems.filter(
                      (item) => item.materialType === mat.materialType
                    );

                    return (
                      <div key={mat.materialType} className="py-3 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#333330]">
                          <span
                            className="w-3 h-3 rounded-xs border border-[#D4D3CE] shrink-0"
                            style={{ backgroundColor: mat.hexColor }}
                            aria-hidden="true"
                          />
                          <span>{t.common.colors[mat.color]}</span>
                          <span className="text-[#999992]" aria-hidden="true">·</span>
                          <span>
                            {mat.materialType === 'Support' ? t.common.support : t.common.part}
                          </span>
                        </div>

                        <div className="space-y-1.5 pl-5 rtl:pl-0 rtl:pr-5">
                          {matItems.map((item) => {
                            const low = isLowStock(item);
                            const out = item.quantity === 0;
                            const minT = getMinThreshold(item.id);
                            return (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-2 text-sm"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[#555550] font-mono tabular-nums whitespace-nowrap">
                                    {item.bottleSize}
                                  </span>
                                  {out ? (
                                    <span className="text-[11px] font-medium text-[#991B1B] whitespace-nowrap">
                                      {t.common.outOfStock}
                                    </span>
                                  ) : low ? (
                                    <span
                                      className="text-[11px] font-medium text-[#9F7A16] whitespace-nowrap"
                                      title={`Min: ${minT}`}
                                    >
                                      {t.common.lowStock}
                                    </span>
                                  ) : null}
                                </div>
                                <span
                                  className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                                    out
                                      ? 'text-[#991B1B]'
                                      : low
                                      ? 'text-[#9F7A16]'
                                      : 'text-[#202124]'
                                  }`}
                                >
                                  {item.quantity}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Consumption Bar Chart */}
      <section
        aria-labelledby="monthly-consumption-heading"
        className="bg-white border border-[#EAE8E1] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div>
            <h2 id="monthly-consumption-heading" className="text-base font-bold text-[#202124]">
              {t.dashboard.monthlyConsumption}
            </h2>
            <p className="text-xs text-[#777777] mt-0.5">{t.dashboard.monthlySubtitle}</p>
          </div>
          <div className="flex items-center gap-4">
            {selectedMonth && (
              <span className="text-xs text-[#777777] font-mono tabular-nums whitespace-nowrap">
                {selectedMonth.label} · {selectedMonth.totalBottles} {bottleWord(selectedMonth.totalBottles)}
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="min-h-[32px] text-xs font-semibold text-[#9F7A16] hover:text-[#202124] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t.dashboard.openAnalytics}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Simple Accessible Bar Chart */}
        <div className="pt-2">
          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44">
            {monthlyConsumptionStats.map((month) => {
              const isSelected = selectedMonth?.monthKey === month.monthKey;
              const isCurrent = month.monthKey === currentMonthKey;
              const heightPct =
                month.totalBottles > 0
                  ? Math.max(12, Math.round((month.totalBottles / maxBarValue) * 100))
                  : 3;

              return (
                <button
                  key={month.monthKey}
                  type="button"
                  onClick={() => setSelectedMonthKey(month.monthKey)}
                  aria-label={`${month.label}: ${month.totalBottles} ${bottleWord(month.totalBottles)}`}
                  aria-pressed={isSelected}
                  className="h-full flex flex-col items-center justify-end gap-2 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-lg px-1"
                >
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums leading-none ${
                      isSelected ? 'text-[#202124]' : 'text-[#777777]'
                    }`}
                  >
                    {month.totalBottles}
                  </span>

                  <div className="w-full max-w-[52px] h-28 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-md transition-all duration-200 ${
                        month.totalBottles === 0
                          ? 'bg-[#F0EEE8]'
                          : isSelected
                          ? 'bg-[#C9A227]'
                          : isCurrent
                          ? 'bg-[#202124]'
                          : 'bg-[#C8C7C0] group-hover:bg-[#9F7A16]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <span
                    className={`text-[11px] leading-none whitespace-nowrap ${
                      isSelected ? 'font-bold text-[#202124]' : 'font-medium text-[#777777]'
                    }`}
                  >
                    {month.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Month Category Breakdown or Empty Message */}
        <div className="pt-4 border-t border-[#F0EEE8]">
          {totalConsumptionAllMonths === 0 ? (
            <p className="text-xs text-[#777777]">{t.dashboard.noConsumptionYet}</p>
          ) : selectedMonth ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[#555550]">
                {t.dashboard.selectedMonth} {selectedMonth.label}:
              </span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono tabular-nums text-[#202124]">
                {MACHINE_CATEGORIES.map((cat) => (
                  <span key={cat.id} className="whitespace-nowrap">
                    <span className="font-sans text-[#777777]">{cat.shortLabel}: </span>
                    <strong>{selectedMonth.byCategory[cat.id] || 0}</strong>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
