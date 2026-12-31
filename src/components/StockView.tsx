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
        <p className="text-sm text-[#B9B9BD] hidden sm:block">
          Flashforge 510 · Flashforge 410 · Project
        </p>
        <button
          type="button"
          id="stock-add-primary-btn"
          onClick={() => onOpenAddModal(undefined)}
          className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] text-[#0B0B0D] text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C] shadow-[0_6px_18px_rgba(201,162,39,0.18)]"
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
              className="bg-[#151518] border border-[#29292D] rounded-2xl overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
            >
              {/* Category Header */}
              <div className="px-5 py-4 border-b border-[#29292D] flex items-center justify-between gap-4 bg-[#19191D]">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2 className="text-base font-bold text-white truncate">{cat.label}</h2>
                  <span className="text-xs text-[#B9B9BD] whitespace-nowrap tabular-nums">
                    {cat.machineCount}{' '}
                    {cat.machineCount === 1 ? t.common.machine : t.common.machines}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums text-[#E8D69C] whitespace-nowrap">
                  {catTotal} {bottleWord(catTotal)}
                </span>
              </div>

              {/* Support & Part Groups */}
              <div className="divide-y divide-[#232328]">
                {cat.materials.map((mat) => {
                  const matItems = catItems.filter(
                    (item) => item.materialType === mat.materialType
                  );
                  const swatchColor =
                    mat.color === 'Pink' ? '#E91E63' : mat.color === 'Purple' ? '#9D6BFF' : '#F4F4F1';

                  return (
                    <div key={mat.materialType} className="px-5 py-4 space-y-3">
                      {/* Material Label */}
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-xs border border-white/25 shrink-0"
                          style={{ backgroundColor: swatchColor }}
                          aria-hidden="true"
                        />
                        <h3 className="text-xs font-bold tracking-[0.06em] text-[#E8D69C] uppercase">
                          {t.common.colors[mat.color]} —{' '}
                          {mat.materialType === 'Support' ? t.common.support : t.common.part}
                        </h3>
                      </div>

                      {/* Bottle Sizes Rows */}
                      <div className="divide-y divide-[#202025]">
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
                                <div className="text-sm font-semibold text-white font-mono tabular-nums">
                                  {item.bottleSize}
                                </div>
                                {out ? (
                                  <div className="text-xs font-medium text-[#F87171]">
                                    {t.common.outOfStock}
                                  </div>
                                ) : low ? (
                                  <div className="text-xs font-medium text-[#D8B45A]">
                                    {t.common.lowStock}
                                  </div>
                                ) : (
                                  <div className="text-xs text-[#B9B9BD]">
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
                                        ? 'text-[#F87171]'
                                        : low
                                        ? 'text-[#D8B45A]'
                                        : 'text-white'
                                    }`}
                                  >
                                    {item.quantity}
                                  </span>
                                  <span className="block text-[11px] text-[#B9B9BD] leading-tight mt-0.5">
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
                                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#C9A227]/45 bg-[#1B1810] hover:bg-[#C9A227] text-[#E8D69C] hover:text-[#0B0B0D] flex items-center justify-center transition-colors duration-150 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D69C]"
                                  >
                                    <Plus className="w-4 h-4 stroke-[2.25]" />
                                  </button>

                                  {/* Prominent Consumption (-) */}
                                  <button
                                    type="button"
                                    id={`consume-${item.id}`}
                                    disabled={out || isMutating}
                                    onClick={() => onOpenConsumeModal(item)}
                                    aria-label={`${t.stock.consume}: ${cat.label} ${item.color} ${item.materialType} ${item.bottleSize}`}
                                    className="min-h-[44px] px-3 sm:px-4 rounded-xl border border-[#29292D] bg-[#0F0F12] hover:border-[#E91E63]/60 hover:bg-[#221218] disabled:bg-[#1A1A1E] disabled:border-[#242429] disabled:text-[#5F5F66] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]"
                                  >
                                    <Minus className="w-4 h-4 stroke-[2.5] text-[#E91E63]" />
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
