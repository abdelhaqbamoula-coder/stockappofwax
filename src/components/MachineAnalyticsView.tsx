import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import {
  MACHINE_CHART_COLORS,
  PHYSICAL_MACHINES,
  getTodayYmd,
} from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';
import {
  AnalyticsDateFilter,
  ConsumptionRecord,
  NavTab,
  PhysicalMachineId,
} from '../types';

interface MachineAnalyticsViewProps {
  onNavigate: (tab: NavTab) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function getMonthRangeBounds(filter: AnalyticsDateFilter, customFrom: string, customTo: string): {
  from: string;
  to: string;
} {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (filter) {
    case 'this_month': {
      const start = `${y}-${pad2(m + 1)}-01`;
      const end = new Date(y, m + 1, 0);
      return { from: start, to: `${end.getFullYear()}-${pad2(end.getMonth() + 1)}-${pad2(end.getDate())}` };
    }
    case 'previous_month': {
      const prevStart = new Date(y, m - 1, 1);
      const prevEnd = new Date(y, m, 0);
      return {
        from: `${prevStart.getFullYear()}-${pad2(prevStart.getMonth() + 1)}-01`,
        to: `${prevEnd.getFullYear()}-${pad2(prevEnd.getMonth() + 1)}-${pad2(prevEnd.getDate())}`,
      };
    }
    case 'last_3_months': {
      const start = new Date(y, m - 2, 1);
      return {
        from: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-01`,
        to: getTodayYmd(),
      };
    }
    case 'last_6_months': {
      const start = new Date(y, m - 5, 1);
      return {
        from: `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-01`,
        to: getTodayYmd(),
      };
    }
    case 'this_year': {
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    }
    case 'custom': {
      return {
        from: customFrom || '0000-01-01',
        to: customTo || '9999-12-31',
      };
    }
  }
}

function getMonthDisplayLabel(monthKey: string, language: 'en' | 'fr' | 'ar', short: boolean): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  const locale = language === 'ar' ? 'ar-MA' : language === 'fr' ? 'fr-FR' : 'en-US';
  return d.toLocaleDateString(
    locale,
    short ? { month: 'short' } : { month: 'short', year: 'numeric' }
  );
}

interface MachineStats {
  total: number;
  size15: number;
  size3: number;
  support: number;
  part: number;
}

function emptyMachineStats(): MachineStats {
  return { total: 0, size15: 0, size3: 0, support: 0, part: 0 };
}

export const MachineAnalyticsView: React.FC<MachineAnalyticsViewProps> = ({
  onNavigate,
}) => {
  const { t, language } = useLanguage();
  const { consumptions, currentMonthKey } = useStock();

  const [filter, setFilter] = useState<AnalyticsDateFilter>('last_6_months');
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-01`;
  });
  const [customTo, setCustomTo] = useState<string>(getTodayYmd());
  const [selectedChartMonth, setSelectedChartMonth] = useState<string | null>(null);

  const bottleWord = (n: number) => (n === 1 ? t.common.bottle : t.common.bottles);

  const filterBounds = useMemo(
    () => getMonthRangeBounds(filter, customFrom, customTo),
    [filter, customFrom, customTo]
  );

  const isCustomRangeInvalid = filter === 'custom' && Boolean(customFrom && customTo && customFrom > customTo);

  // Records inside selected date range
  const filteredRecords = useMemo<ConsumptionRecord[]>(() => {
    if (isCustomRangeInvalid) return [];
    return consumptions.filter((rec) => {
      const d = (rec.date || '').slice(0, 10);
      if (!d) return false;
      return d >= filterBounds.from && d <= filterBounds.to;
    });
  }, [consumptions, filterBounds, isCustomRangeInvalid]);

  // Split assigned vs unassigned historical (NEVER invent machine assignments)
  const { assignedRecords, unassignedBottles } = useMemo(() => {
    const assigned: ConsumptionRecord[] = [];
    let unassigned = 0;
    for (const rec of filteredRecords) {
      if (rec.machineId) {
        assigned.push(rec);
      } else {
        unassigned += rec.quantityConsumed;
      }
    }
    return { assignedRecords: assigned, unassignedBottles: unassigned };
  }, [filteredRecords]);

  // Per-machine aggregated statistics
  const machineStatsMap = useMemo<Record<PhysicalMachineId, MachineStats>>(() => {
    const map: Record<PhysicalMachineId, MachineStats> = {
      M1: emptyMachineStats(),
      M2: emptyMachineStats(),
      M3: emptyMachineStats(),
      M4: emptyMachineStats(),
      M5: emptyMachineStats(),
      M6: emptyMachineStats(),
    };

    for (const rec of assignedRecords) {
      if (!rec.machineId || !map[rec.machineId]) continue;
      const bucket = map[rec.machineId];
      const qty = rec.quantityConsumed;
      bucket.total += qty;
      if (rec.bottleSize === '1.5 kg') bucket.size15 += qty;
      if (rec.bottleSize === '3 kg') bucket.size3 += qty;
      if (rec.materialType === 'Support') bucket.support += qty;
      if (rec.materialType === 'Part') bucket.part += qty;
    }

    return map;
  }, [assignedRecords]);

  const totalAssigned = useMemo(
    () => assignedRecords.reduce((sum, r) => sum + r.quantityConsumed, 0),
    [assignedRecords]
  );

  const totalPeriodAll = totalAssigned + unassignedBottles;

  // This month & previous month totals (across all real deductions)
  const previousMonthKey = useMemo(() => {
    const now = new Date();
    return formatMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  }, []);

  const { thisMonthTotal, prevMonthTotal } = useMemo(() => {
    let curr = 0;
    let prev = 0;
    for (const rec of consumptions) {
      const mk = (rec.date || '').slice(0, 7);
      if (mk === currentMonthKey) curr += rec.quantityConsumed;
      if (mk === previousMonthKey) prev += rec.quantityConsumed;
    }
    return { thisMonthTotal: curr, prevMonthTotal: prev };
  }, [consumptions, currentMonthKey, previousMonthKey]);

  const trendDelta = thisMonthTotal - prevMonthTotal;
  const trendPercent =
    prevMonthTotal > 0 ? Math.round((trendDelta / prevMonthTotal) * 100) : null;

  // Most consuming machine in selected period
  const topMachine = useMemo(() => {
    let bestId: PhysicalMachineId | null = null;
    let bestQty = 0;
    for (const m of PHYSICAL_MACHINES) {
      const qty = machineStatsMap[m.id].total;
      if (qty > bestQty) {
        bestQty = qty;
        bestId = m.id;
      }
    }
    if (!bestId || bestQty === 0) return null;
    const meta = PHYSICAL_MACHINES.find((m) => m.id === bestId)!;
    return { meta, qty: bestQty };
  }, [machineStatsMap]);

  const maxMachineTotal = useMemo(
    () => Math.max(...PHYSICAL_MACHINES.map((m) => machineStatsMap[m.id].total), 0),
    [machineStatsMap]
  );

  // Totals by bottle size & material (for selected range, all real records so totals reconcile with KPI)
  const breakdownTotals = useMemo(() => {
    let size15 = 0;
    let size3 = 0;
    let support = 0;
    let part = 0;

    for (const rec of filteredRecords) {
      if (rec.bottleSize === '1.5 kg') size15 += rec.quantityConsumed;
      if (rec.bottleSize === '3 kg') size3 += rec.quantityConsumed;
      if (rec.materialType === 'Support') support += rec.quantityConsumed;
      if (rec.materialType === 'Part') part += rec.quantityConsumed;
    }

    return { size15, size3, support, part };
  }, [filteredRecords]);

  // Monthly stacked chart buckets (always show 6 months cleanly for readability)
  const monthlySeries = useMemo(() => {
    const monthKeys: string[] = [];
    const now = new Date();
    const count = filter === 'this_year' ? now.getMonth() + 1 : 6;
    for (let i = count - 1; i >= 0; i--) {
      monthKeys.push(formatMonthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    }

    return monthKeys.map((mk) => {
      const byMachine: Record<PhysicalMachineId, number> = {
        M1: 0,
        M2: 0,
        M3: 0,
        M4: 0,
        M5: 0,
        M6: 0,
      };
      let total = 0;
      for (const rec of consumptions) {
        if (!rec.machineId) continue;
        if ((rec.date || '').slice(0, 7) !== mk) continue;
        byMachine[rec.machineId] += rec.quantityConsumed;
        total += rec.quantityConsumed;
      }
      return {
        monthKey: mk,
        label: getMonthDisplayLabel(mk, language, false),
        shortLabel: getMonthDisplayLabel(mk, language, true),
        byMachine,
        total,
      };
    });
  }, [consumptions, filter, language]);

  const maxMonthlyTotal = useMemo(
    () => Math.max(...monthlySeries.map((m) => m.total), 0),
    [monthlySeries]
  );

  const activeMonth = useMemo(() => {
    if (selectedChartMonth) {
      const found = monthlySeries.find((m) => m.monthKey === selectedChartMonth);
      if (found) return found;
    }
    return monthlySeries[monthlySeries.length - 1];
  }, [monthlySeries, selectedChartMonth]);

  const filterButtons: { id: AnalyticsDateFilter; label: string }[] = [
    { id: 'this_month', label: t.analytics.filters.thisMonth },
    { id: 'previous_month', label: t.analytics.filters.previousMonth },
    { id: 'last_3_months', label: t.analytics.filters.last3Months },
    { id: 'last_6_months', label: t.analytics.filters.last6Months },
    { id: 'this_year', label: t.analytics.filters.thisYear },
    { id: 'custom', label: t.analytics.filters.custom },
  ];

  const sizeTotal = breakdownTotals.size15 + breakdownTotals.size3;
  const size15Pct = sizeTotal > 0 ? Math.round((breakdownTotals.size15 / sizeTotal) * 100) : 0;
  const size3Pct = sizeTotal > 0 ? 100 - size15Pct : 0;

  const matTotal = breakdownTotals.support + breakdownTotals.part;
  const supportPct = matTotal > 0 ? Math.round((breakdownTotals.support / matTotal) * 100) : 0;
  const partPct = matTotal > 0 ? 100 - supportPct : 0;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Subtitle & Date Range Filter Bar */}
      <div className="space-y-3">
        <p className="text-sm text-[#B9B9BD]">{t.analytics.subtitle}</p>

        <div className="flex flex-wrap items-center gap-2">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                id={`analytics-filter-${btn.id}`}
                onClick={() => setFilter(btn.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#C9A227] border-[#C9A227] text-[#0B0B0D]'
                    : 'bg-[#151518] border-[#29292D] text-[#B9B9BD] hover:text-white hover:border-[#C9A227]/40'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        {filter === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 bg-[#151518] border border-[#29292D] rounded-2xl p-4">
            <div className="flex-1 min-w-[140px]">
              <label
                htmlFor="analytics-custom-from"
                className="block text-[11px] font-semibold uppercase tracking-wide text-[#B9B9BD] mb-1"
              >
                {t.analytics.filters.from}
              </label>
              <input
                id="analytics-custom-from"
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3 text-sm tabular-nums text-white focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
              />
            </div>
            <div className="flex-1 min-w-[140px]">
              <label
                htmlFor="analytics-custom-to"
                className="block text-[11px] font-semibold uppercase tracking-wide text-[#B9B9BD] mb-1"
              >
                {t.analytics.filters.to}
              </label>
              <input
                id="analytics-custom-to"
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] px-3 text-sm tabular-nums text-white focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
              />
            </div>
            {isCustomRangeInvalid && (
              <p role="alert" className="w-full text-xs font-medium text-[#F87171]">
                {t.analytics.invalidDateRange}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Top 4 KPI Summary Cards */}
      <section aria-label="Machine consumption KPIs" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <span className="text-xs font-medium text-[#B9B9BD]">
            {t.analytics.kpis.totalConsumed}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#E8D69C]">
              {totalPeriodAll}
            </span>
            <span className="text-xs text-[#B9B9BD]">{bottleWord(totalPeriodAll)}</span>
          </div>
        </div>

        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <span className="text-xs font-medium text-[#B9B9BD]">
            {t.analytics.kpis.thisMonth}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
              {thisMonthTotal}
            </span>
            <span className="text-xs text-[#B9B9BD]">{bottleWord(thisMonthTotal)}</span>
          </div>
        </div>

        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <span className="text-xs font-medium text-[#B9B9BD]">
            {t.analytics.kpis.topMachine}
          </span>
          {topMachine ? (
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-[#D8B45A] truncate">
                {topMachine.meta.shortName}
              </div>
              <div className="text-[11px] text-[#B9B9BD] truncate tabular-nums">
                {topMachine.meta.modelLabel} · {topMachine.qty} {bottleWord(topMachine.qty)}
              </div>
            </div>
          ) : (
            <div className="text-sm font-semibold text-[#8A8A90]">—</div>
          )}
        </div>

        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <span className="text-xs font-medium text-[#B9B9BD]">
            {t.analytics.kpis.trend}
          </span>
          <div className="flex items-center gap-1.5">
            {trendDelta > 0 ? (
              <TrendingUp className="w-4 h-4 text-[#E91E63] shrink-0" />
            ) : trendDelta < 0 ? (
              <TrendingDown className="w-4 h-4 text-[#4ADE80] shrink-0" />
            ) : (
              <Minus className="w-4 h-4 text-[#8A8A90] shrink-0" />
            )}
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-white">
              {trendDelta === 0
                ? '0'
                : trendDelta > 0
                ? `+${trendDelta}`
                : String(trendDelta)}
            </span>
            {trendPercent !== null && trendDelta !== 0 && (
              <span className="text-[11px] font-mono text-[#B9B9BD]">
                ({trendPercent > 0 ? `+${trendPercent}` : trendPercent}%)
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#B9B9BD]">
            {trendDelta === 0 ? t.analytics.kpis.stable : t.analytics.kpis.vsPreviousMonth}
          </span>
        </div>
      </section>

      {/* Honest Empty State if no machine-assigned records exist in this period */}
      {totalAssigned === 0 && (
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl px-6 py-10 text-center space-y-3">
          <BarChart3 className="w-8 h-8 text-[#D8B45A] mx-auto opacity-85" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">
              {t.analytics.emptyTitle}
            </h2>
            <p className="text-sm text-[#B9B9BD] max-w-md mx-auto leading-relaxed">
              {t.analytics.emptySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="mt-1 min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{t.analytics.goToStock}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      )}

      {/* Individual Machine Statistics — Exact 6 Physical Machines */}
      <section aria-labelledby="individual-machines-heading" className="space-y-3.5">
        <h2 id="individual-machines-heading" className="text-base font-bold text-white">
          {t.analytics.individualMachines}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {PHYSICAL_MACHINES.map((machine) => {
            const stats = machineStatsMap[machine.id];
            const sharePct =
              totalAssigned > 0 ? Math.round((stats.total / totalAssigned) * 100) : 0;
            const color = MACHINE_CHART_COLORS[machine.id];

            return (
              <article
                key={machine.id}
                id={`machine-card-${machine.id}`}
                className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 flex flex-col gap-4 shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <h3 className="text-sm font-bold text-white truncate">
                        {machine.name}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#B9B9BD] pl-4.5 rtl:pl-0 rtl:pr-4.5">
                      {machine.supports3kg
                        ? '1.5 kg · 3 kg'
                        : t.analytics.projectOnly15}
                    </p>
                  </div>
                  <div className="text-right rtl:text-left shrink-0">
                    <div className="text-2xl font-bold font-mono tabular-nums text-white leading-none">
                      {stats.total}
                    </div>
                    <div className="text-[11px] text-[#D8B45A] mt-0.5 tabular-nums">
                      {sharePct}%
                    </div>
                  </div>
                </div>

                {/* Proportional usage bar */}
                <div className="h-1.5 w-full rounded-full bg-[#242429] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${maxMachineTotal > 0 ? (stats.total / maxMachineTotal) * 100 : 0}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>

                {/* Breakdown grid — never shows 3 kg for Project machines */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-2 border-t border-[#232328]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#B9B9BD]">{t.analytics.size15}</span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {stats.size15}
                    </span>
                  </div>

                  {machine.supports3kg ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#B9B9BD]">{t.analytics.size3}</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {stats.size3}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#6F6F76] text-right rtl:text-left">
                      —
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#B9B9BD]">{t.common.support}</span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {stats.support}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#B9B9BD]">{t.common.part}</span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {stats.part}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
        {/* Chart 1: Monthly Consumption per Machine (Stacked Bar) */}
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 sm:p-6 flex flex-col gap-4 lg:col-span-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <div>
              <h2 className="text-base font-bold text-white">
                {t.analytics.charts.monthlyPerMachine}
              </h2>
              <p className="text-xs text-[#B9B9BD] mt-0.5">
                {t.analytics.charts.monthlyPerMachineSub}
              </p>
            </div>
            {activeMonth && (
              <span className="text-xs font-mono tabular-nums text-[#E8D69C]">
                {activeMonth.label} · {activeMonth.total} {bottleWord(activeMonth.total)}
              </span>
            )}
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="min-w-[300px] grid gap-2 sm:gap-3 items-end h-48 pt-4"
              style={{ gridTemplateColumns: `repeat(${monthlySeries.length}, minmax(0, 1fr))` }}
            >
              {monthlySeries.map((ms) => {
                const isSelected = activeMonth?.monthKey === ms.monthKey;
                const heightPct =
                  maxMonthlyTotal > 0 && ms.total > 0
                    ? Math.max(12, Math.round((ms.total / maxMonthlyTotal) * 100))
                    : 3;

                return (
                  <button
                    key={ms.monthKey}
                    type="button"
                    onClick={() => setSelectedChartMonth(ms.monthKey)}
                    className="h-full flex flex-col items-center justify-end gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] rounded-lg px-0.5"
                    aria-label={`${ms.label}: ${ms.total} ${bottleWord(ms.total)}`}
                  >
                    <span
                      className={`text-[11px] font-mono font-semibold tabular-nums leading-none ${
                        isSelected ? 'text-[#E8D69C]' : 'text-[#B9B9BD]'
                      }`}
                    >
                      {ms.total}
                    </span>

                    <div className="w-full max-w-[48px] h-32 flex flex-col justify-end">
                      <div
                        className="w-full flex flex-col-reverse rounded-t-md overflow-hidden"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: ms.total === 0 ? '#242429' : undefined,
                        }}
                      >
                        {ms.total > 0 &&
                          PHYSICAL_MACHINES.map((m) => {
                            const mQty = ms.byMachine[m.id];
                            if (mQty <= 0) return null;
                            return (
                              <div
                                key={m.id}
                                style={{
                                  height: `${(mQty / ms.total) * 100}%`,
                                  backgroundColor: MACHINE_CHART_COLORS[m.id],
                                }}
                                title={`${m.name}: ${mQty}`}
                              />
                            );
                          })}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] leading-none whitespace-nowrap ${
                        isSelected ? 'font-bold text-white' : 'font-medium text-[#B9B9BD]'
                      }`}
                    >
                      {ms.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Legend + Active Month Breakdown */}
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-3 border-t border-[#29292D] text-xs">
            {PHYSICAL_MACHINES.map((m) => (
              <div key={m.id} className="inline-flex items-center gap-1.5 text-[#B9B9BD]">
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: MACHINE_CHART_COLORS[m.id] }}
                  aria-hidden="true"
                />
                <span>{m.shortName}</span>
                {activeMonth && (
                  <span className="font-mono font-semibold tabular-nums text-white">
                    {activeMonth.byMachine[m.id]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: Comparison Across the 6 Machines */}
        <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
          <div>
            <h2 className="text-base font-bold text-white">
              {t.analytics.charts.machineComparison}
            </h2>
            <p className="text-xs text-[#B9B9BD] mt-0.5">
              {t.analytics.charts.machineComparisonSub}
            </p>
          </div>

          <div className="space-y-3.5">
            {PHYSICAL_MACHINES.map((m) => {
              const qty = machineStatsMap[m.id].total;
              const widthPct = maxMachineTotal > 0 ? (qty / maxMachineTotal) * 100 : 0;
              return (
                <div key={m.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-white truncate">{m.name}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#E8D69C] shrink-0">
                      {qty}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#242429] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: MACHINE_CHART_COLORS[m.id],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 3 & 4 Stacked: By Bottle Size + By Material */}
        <div className="grid grid-cols-1 gap-4">
          {/* By Bottle Size */}
          <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
            <div>
              <h2 className="text-base font-bold text-white">
                {t.analytics.charts.bySize}
              </h2>
              <p className="text-xs text-[#B9B9BD] mt-0.5">
                {t.analytics.charts.bySizeSub}
                {unassignedBottles > 0 ? ` · ${t.analytics.includesHistorical}` : ''}
              </p>
            </div>

            <div className="h-4 w-full rounded-full bg-[#242429] overflow-hidden flex">
              {sizeTotal > 0 && (
                <>
                  <div
                    className="h-full transition-all duration-300 bg-[#C9A227]"
                    style={{ width: `${size15Pct}%` }}
                    title={`1.5 kg: ${breakdownTotals.size15}`}
                  />
                  <div
                    className="h-full transition-all duration-300 bg-[#E91E63]"
                    style={{ width: `${size3Pct}%` }}
                    title={`3 kg: ${breakdownTotals.size3}`}
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0F0F12] border border-[#29292D] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#B9B9BD]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#C9A227]" aria-hidden="true" />
                  1.5 kg
                </span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {breakdownTotals.size15}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0F0F12] border border-[#29292D] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#B9B9BD]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#E91E63]" aria-hidden="true" />
                  3 kg
                </span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {breakdownTotals.size3}
                </span>
              </div>
            </div>
          </div>

          {/* By Material */}
          <div className="bg-[#151518] border border-[#29292D] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.22)]">
            <div>
              <h2 className="text-base font-bold text-white">
                {t.analytics.charts.byMaterial}
              </h2>
              <p className="text-xs text-[#B9B9BD] mt-0.5">
                {t.analytics.charts.byMaterialSub}
                {unassignedBottles > 0 ? ` · ${t.analytics.includesHistorical}` : ''}
              </p>
            </div>

            <div className="h-4 w-full rounded-full bg-[#242429] overflow-hidden flex">
              {matTotal > 0 && (
                <>
                  <div
                    className="h-full transition-all duration-300 bg-[#E8D69C]"
                    style={{ width: `${supportPct}%` }}
                    title={`${t.common.support}: ${breakdownTotals.support}`}
                  />
                  <div
                    className="h-full transition-all duration-300 bg-[#C9A227]"
                    style={{ width: `${partPct}%` }}
                    title={`${t.common.part}: ${breakdownTotals.part}`}
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0F0F12] border border-[#29292D] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#B9B9BD]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#E8D69C]" aria-hidden="true" />
                  {t.common.support}
                </span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {breakdownTotals.support}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0F0F12] border border-[#29292D] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#B9B9BD]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#C9A227]" aria-hidden="true" />
                  {t.common.part}
                </span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {breakdownTotals.part}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Notice for Historical Unassigned Records */}
      {unassignedBottles > 0 && (
        <div className="rounded-2xl border border-[#29292D] bg-[#151518] px-5 py-3.5 text-xs text-[#B9B9BD] flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#E8D69C]">{t.analytics.unassignedNote}:</span>
          <span className="font-mono font-semibold tabular-nums text-white">
            {unassignedBottles}
          </span>
          <span>{t.analytics.historicalCount}</span>
        </div>
      )}
    </div>
  );
};
