import React, { useMemo, useState } from 'react';
import { ArrowRight, AlertTriangle, Package, Flame } from 'lucide-react';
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
        <div className="bg-[#151518] border border-[#C9A227]/30 rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#B9B9BD]">{t.dashboard.localModeNotice}</p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] px-4 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C]"
          >
            {t.dashboard.connectSheetsBtn}
          </button>
        </div>
      )}

      {/* Quick Stock Summary — 3 crisp figures */}
      <section aria-label="Quick stock summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-[0.02em] text-[#B9B9BD]">
              {t.dashboard.totalAvailable}
            </span>
            <Package className="w-4 h-4 text-[#D8B45A]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#E8D69C]">
              {totalBottlesAvailable}
            </span>
            <span className="text-sm text-[#B9B9BD]">{bottleWord(totalBottlesAvailable)}</span>
          </div>
        </div>

        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-[0.02em] text-[#B9B9BD]">
              {t.dashboard.consumedThisMonth}
            </span>
            <Flame className="w-4 h-4 text-[#E91E63]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-white">
              {currentMonthConsumed}
            </span>
            <span className="text-sm text-[#B9B9BD]">{bottleWord(currentMonthConsumed)}</span>
          </div>
        </div>

        <div
          className={`bg-[#151518] rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)] border ${
            lowStockItems.length > 0 ? 'border-[#C9A227]/45' : 'border-[#29292D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium tracking-[0.02em] text-[#B9B9BD]">
              {t.dashboard.lowStockAlerts}
            </span>
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                lowStockItems.length > 0 ? 'text-[#D8B45A]' : 'text-[#8A8A90]'
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-3xl font-bold font-mono tabular-nums ${
                lowStockItems.length > 0 ? 'text-[#D8B45A]' : 'text-white'
              }`}
            >
              {lowStockItems.length}
            </span>
            <span className="text-sm text-[#B9B9BD]">
              {lowStockItems.length === 0 ? t.dashboard.allHealthy : `/ ${stockItems.length}`}
            </span>
          </div>
        </div>
      </section>

      {/* Total Stock Overview — 3 Machine Categories */}
      <section aria-labelledby="stock-overview-heading" className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="stock-overview-heading" className="text-base font-bold tracking-tight text-white">
            {t.dashboard.stockOverview}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="min-h-[36px] text-xs font-semibold text-[#D8B45A] hover:text-[#E8D69C] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-md px-1"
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
                className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 flex flex-col shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-[#29292D]">
                  <div>
                    <h3 className="text-sm font-bold text-white">{cat.label}</h3>
                    <p className="text-xs text-[#B9B9BD] tabular-nums mt-0.5">
                      {cat.machineCount}{' '}
                      {cat.machineCount === 1 ? t.common.machine : t.common.machines}
                    </p>
                  </div>
                  <div className="text-right rtl:text-left">
                    <span className="text-xl font-bold font-mono tabular-nums text-[#E8D69C]">
                      {catTotal}
                    </span>
                    <span className="block text-[11px] text-[#B9B9BD]">
                      {bottleWord(catTotal)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[#222226] flex-1">
                  {cat.materials.map((mat) => {
                    const matItems = catItems.filter(
                      (item) => item.materialType === mat.materialType
                    );
                    const swatchColor =
                      mat.color === 'Pink' ? '#E91E63' : mat.color === 'Purple' ? '#9D6BFF' : '#F4F4F1';

                    return (
                      <div key={mat.materialType} className="py-3.5 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-white">
                          <span
                            className="w-3 h-3 rounded-xs border border-white/20 shrink-0"
                            style={{ backgroundColor: swatchColor }}
                            aria-hidden="true"
                          />
                          <span>{t.common.colors[mat.color]}</span>
                          <span className="text-[#8A8A90]" aria-hidden="true">·</span>
                          <span className="text-[#B9B9BD]">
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
                                  <span className="text-[#B9B9BD] font-mono tabular-nums whitespace-nowrap">
                                    {item.bottleSize}
                                  </span>
                                  {out ? (
                                    <span className="text-[11px] font-medium text-[#F87171] whitespace-nowrap">
                                      {t.common.outOfStock}
                                    </span>
                                  ) : low ? (
                                    <span
                                      className="text-[11px] font-medium text-[#D8B45A] whitespace-nowrap"
                                      title={`Min: ${minT}`}
                                    >
                                      {t.common.lowStock}
                                    </span>
                                  ) : null}
                                </div>
                                <span
                                  className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                                    out
                                      ? 'text-[#F87171]'
                                      : low
                                      ? 'text-[#D8B45A]'
                                      : 'text-white'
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
        className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div>
            <h2 id="monthly-consumption-heading" className="text-base font-bold text-white">
              {t.dashboard.monthlyConsumption}
            </h2>
            <p className="text-xs text-[#B9B9BD] mt-0.5">{t.dashboard.monthlySubtitle}</p>
          </div>
          <div className="flex items-center gap-4">
            {selectedMonth && (
              <span className="text-xs text-[#E8D69C] font-mono tabular-nums whitespace-nowrap">
                {selectedMonth.label} · {selectedMonth.totalBottles} {bottleWord(selectedMonth.totalBottles)}
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="min-h-[32px] text-xs font-semibold text-[#D8B45A] hover:text-[#E8D69C] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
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
                      isSelected ? 'text-[#E8D69C]' : 'text-[#B9B9BD]'
                    }`}
                  >
                    {month.totalBottles}
                  </span>

                  <div className="w-full max-w-[52px] h-28 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-md transition-all duration-200 ${
                        month.totalBottles === 0
                          ? 'bg-[#25252A]'
                          : isSelected
                          ? 'bg-[#C9A227] shadow-[0_0_16px_rgba(201,162,39,0.28)]'
                          : isCurrent
                          ? 'bg-[#E91E63]/85'
                          : 'bg-[#3A3A40] group-hover:bg-[#D8B45A]/80'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <span
                    className={`text-[11px] leading-none whitespace-nowrap ${
                      isSelected ? 'font-bold text-white' : 'font-medium text-[#B9B9BD]'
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
        <div className="pt-4 border-t border-[#29292D]">
          {totalConsumptionAllMonths === 0 ? (
            <p className="text-xs text-[#B9B9BD]">{t.dashboard.noConsumptionYet}</p>
          ) : selectedMonth ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[#B9B9BD]">
                {t.dashboard.selectedMonth}{' '}
                <span className="text-white">{selectedMonth.label}</span>:
              </span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono tabular-nums text-white">
                {MACHINE_CATEGORIES.map((cat) => (
                  <span key={cat.id} className="whitespace-nowrap">
                    <span className="font-sans text-[#B9B9BD]">{cat.shortLabel}: </span>
                    <strong className="text-[#E8D69C]">{selectedMonth.byCategory[cat.id] || 0}</strong>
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
