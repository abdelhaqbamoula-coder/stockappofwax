import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { MACHINE_CATEGORIES } from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';
import { StockItem } from '../types';

interface StockViewProps {
  onOpenAddModal: (item?: StockItem) => void;
  onOpenConsumeModal: (item: StockItem) => void;
}

export const StockView: React.FC<StockViewProps> = ({
  onOpenAddModal,
  onOpenConsumeModal,
}) => {
  const { t } = useLanguage();
  const { stockItems, isLowStock, isMutating } = useStock();

  const bottleWord = (n: number) => (n === 1 ? t.common.bottle : t.common.bottles);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#777777] hidden sm:block">
          Flashforge 510 · Flashforge 410 · Project
        </p>
        <button
          type="button"
          id="stock-add-primary-btn"
          onClick={() => onOpenAddModal(undefined)}
          className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#9F7A16] text-[#202124] hover:text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202124]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t.stock.addStock}</span>
        </button>
      </div>

      {/* 3 Clearly Separated Machine Category Sections */}
      <div className="space-y-6">
        {MACHINE_CATEGORIES.map((cat) => {
          const catItems = stockItems.filter((item) => item.machineCategory === cat.id);
          const catTotal = catItems.reduce((sum, item) => sum + item.quantity, 0);

          return (
            <section
              key={cat.id}
              id={`stock-section-${cat.shortLabel.toLowerCase().replace(/\s+/g, '-')}`}
              className="bg-white border border-[#EAE8E1] rounded-2xl overflow-hidden"
            >
              {/* Category Header */}
              <div className="px-5 py-4 border-b border-[#EAE8E1] flex items-center justify-between gap-4 bg-[#FAF9F6]">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2 className="text-base font-bold text-[#202124] truncate">{cat.label}</h2>
                  <span className="text-xs text-[#777777] whitespace-nowrap tabular-nums">
                    {cat.machineCount}{' '}
                    {cat.machineCount === 1 ? t.common.machine : t.common.machines}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums text-[#202124] whitespace-nowrap">
                  {catTotal} {bottleWord(catTotal)}
                </span>
              </div>

              {/* Support & Part Groups */}
              <div className="divide-y divide-[#F0EEE8]">
                {cat.materials.map((mat) => {
                  const matItems = catItems.filter(
                    (item) => item.materialType === mat.materialType
                  );

                  return (
                    <div key={mat.materialType} className="px-5 py-4 space-y-3">
                      {/* Material Label */}
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-xs border border-[#CFCFC8] shrink-0"
                          style={{ backgroundColor: mat.hexColor }}
                          aria-hidden="true"
                        />
                        <h3 className="text-xs font-bold tracking-wide text-[#333330] uppercase">
                          {t.common.colors[mat.color]} —{' '}
                          {mat.materialType === 'Support' ? t.common.support : t.common.part}
                        </h3>
                      </div>

                      {/* Bottle Sizes Rows */}
                      <div className="divide-y divide-[#F0EFEA]">
                        {matItems.map((item) => {
                          const low = isLowStock(item);
                          const out = item.quantity === 0;

                          return (
                            <div
                              key={item.id}
                              id={`stock-item-${item.id}`}
                              className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                            >
                              {/* Left: Size + Warning */}
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#202124] font-mono tabular-nums">
                                  {item.bottleSize}
                                </div>
                                {out ? (
                                  <div className="text-xs font-medium text-[#991B1B]">
                                    {t.common.outOfStock}
                                  </div>
                                ) : low ? (
                                  <div className="text-xs font-medium text-[#9F7A16]">
                                    {t.common.lowStock}
                                  </div>
                                ) : (
                                  <div className="text-xs text-[#777777]">
                                    {t.common.colors[item.color]} ·{' '}
                                    {item.materialType === 'Support'
                                      ? t.common.support
                                      : t.common.part}
                                  </div>
                                )}
                              </div>

                              {/* Right: Quantity + Actions */}
                              <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
                                <div className="text-right rtl:text-left min-w-[56px]">
                                  <span
                                    className={`text-xl font-bold font-mono tabular-nums leading-none ${
                                      out
                                        ? 'text-[#991B1B]'
                                        : low
                                        ? 'text-[#9F7A16]'
                                        : 'text-[#202124]'
                                    }`}
                                  >
                                    {item.quantity}
                                  </span>
                                  <span className="block text-[11px] text-[#777777] leading-tight mt-0.5">
                                    {bottleWord(item.quantity)}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {/* Quick Add (+) */}
                                  <button
                                    type="button"
                                    id={`quick-add-${item.id}`}
                                    disabled={isMutating}
                                    onClick={() => onOpenAddModal(item)}
                                    aria-label={`${t.stock.addStock}: ${cat.label} ${item.color} ${item.materialType} ${item.bottleSize}`}
                                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#EAE8E1] bg-white hover:bg-[#F7F7F5] text-[#202124] flex items-center justify-center transition-colors duration-150 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>

                                  {/* Prominent Consumption (-) */}
                                  <button
                                    type="button"
                                    id={`consume-${item.id}`}
                                    disabled={out || isMutating}
                                    onClick={() => onOpenConsumeModal(item)}
                                    aria-label={`${t.stock.consume}: ${cat.label} ${item.color} ${item.materialType} ${item.bottleSize}`}
                                    className="min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#202124] hover:bg-[#33353A] disabled:bg-[#EAE8E1] disabled:text-[#8E8E88] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
                                  >
                                    <Minus className="w-4 h-4 stroke-[2.5]" />
                                    <span className="hidden sm:inline">{t.stock.consume}</span>
                                  </button>
                                </div>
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
          );
        })}
      </div>
    </div>
  );
};
