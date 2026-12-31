import React, { useEffect, useState } from 'react';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import { PhysicalMachineId, StockItem } from '../types';
import {
  getCategoryMeta,
  getMachinesForCategory,
  getMaterialHexColor,
  sanitizePositiveInteger,
} from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';

interface ConsumeStockModalProps {
  item: StockItem | null;
  onClose: () => void;
}

export const ConsumeStockModal: React.FC<ConsumeStockModalProps> = ({ item, onClose }) => {
  const { t } = useLanguage();
  const { consumeStock, isMutating } = useStock();
  const [quantityInput, setQuantityInput] = useState<string>('1');
  const [selectedMachineId, setSelectedMachineId] = useState<PhysicalMachineId | ''>('');

  useEffect(() => {
    if (item) {
      setQuantityInput('1');
      const availableMachines = getMachinesForCategory(item.machineCategory);
      // Pre-select automatically only when there is a single physical machine (Flashforge 410 -> M4)
      setSelectedMachineId(availableMachines.length === 1 ? availableMachines[0].id : '');
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isMutating) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, isMutating, onClose]);

  if (!item) return null;

  const catMeta = getCategoryMeta(item.machineCategory);
  const machines = getMachinesForCategory(item.machineCategory);
  const colorHex = getMaterialHexColor(item.machineCategory, item.materialType);
  const parsedQty = sanitizePositiveInteger(quantityInput);
  const isInsufficient = parsedQty !== null && parsedQty > item.quantity;
  const remaining = parsedQty !== null ? Math.max(0, item.quantity - parsedQty) : item.quantity;
  const canConfirm =
    Boolean(selectedMachineId) &&
    parsedQty !== null &&
    parsedQty <= item.quantity &&
    !isMutating;

  const stepQuantity = (delta: number) => {
    const base = parsedQty ?? 0;
    const next = Math.max(1, base + delta);
    setQuantityInput(String(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm || !parsedQty || !selectedMachineId) return;

    const ok = await consumeStock({
      machineId: selectedMachineId,
      machineCategory: item.machineCategory,
      materialType: item.materialType,
      bottleSize: item.bottleSize,
      quantityConsumed: parsedQty,
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consume-stock-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isMutating) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#29292D] px-6 py-4">
          <h2
            id="consume-stock-modal-title"
            className="text-lg font-semibold tracking-tight text-white"
          >
            {t.stock.consumeModalTitle}
          </h2>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#B9B9BD] transition-colors hover:bg-[#1F1F24] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 pb-safe">
          {/* Selected Shared Stock Item */}
          <div className="rounded-xl bg-[#0F0F12] p-4 border border-[#29292D]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#D8B45A]">
              {catMeta.label}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                  style={{
                    backgroundColor:
                      item.color === 'Pink'
                        ? '#E91E63'
                        : item.color === 'Purple'
                        ? '#9D6BFF'
                        : colorHex,
                  }}
                  aria-hidden="true"
                />
                <div className="truncate font-semibold text-white">
                  {item.materialType === 'Support' ? t.common.support : t.common.part} ·{' '}
                  {t.common.colors[item.color]}
                </div>
              </div>
              <span className="shrink-0 text-sm font-semibold font-mono tabular-nums text-[#E8D69C]">
                {item.bottleSize}
              </span>
            </div>
          </div>

          {/* Physical Machine Selector */}
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]">
                {t.stock.physicalMachine}
              </label>
              {!selectedMachineId && (
                <span className="text-[11px] font-medium text-[#D8B45A]">
                  {t.stock.selectMachineHint}
                </span>
              )}
            </div>
            <div className={`grid gap-2 ${machines.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {machines.map((m) => {
                const active = selectedMachineId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    id={`consume-machine-${m.id}`}
                    onClick={() => setSelectedMachineId(m.id)}
                    className={`min-h-[48px] rounded-xl border px-3.5 py-2 text-left rtl:text-right transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A227] bg-[#1D1910] text-white'
                        : 'border-[#29292D] bg-[#0F0F12] text-[#B9B9BD] hover:border-[#C9A227]/40 hover:text-white'
                    } ${machines.length === 3 ? 'sm:last:col-span-2' : ''}`}
                  >
                    <div className={`text-xs font-bold leading-snug ${active ? 'text-[#E8D69C]' : 'text-white'}`}>
                      {m.shortName}
                    </div>
                    <div className="text-[11px] text-[#B9B9BD] leading-snug">
                      {m.modelLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Stepper */}
          <div>
            <label
              htmlFor="consume-stock-qty"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
            >
              {t.stock.quantityToConsume}
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepQuantity(-1)}
                aria-label="-1"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#29292D] bg-[#0F0F12] text-white transition-colors hover:border-[#C9A227]/50 cursor-pointer"
              >
                <Minus className="h-5 w-5" />
              </button>
              <input
                id="consume-stock-qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={Math.max(1, item.quantity)}
                step={1}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] text-center text-xl font-semibold font-mono tabular-nums text-white focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
              />
              <button
                type="button"
                onClick={() => stepQuantity(1)}
                aria-label="+1"
                disabled={parsedQty !== null && parsedQty >= item.quantity}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#29292D] bg-[#0F0F12] text-white transition-colors hover:border-[#C9A227]/50 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Live Stock Preview */}
          <div className="flex items-center justify-between rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 py-3 text-sm">
            <div>
              <span className="text-[#B9B9BD]">{t.stock.currentQuantity}: </span>
              <span className="font-semibold font-mono tabular-nums text-white">
                {item.quantity}
              </span>
            </div>
            <div className="text-[#6F6F76]" aria-hidden="true">
              →
            </div>
            <div>
              <span className="text-[#B9B9BD]">{t.stock.afterDeduction}: </span>
              <span
                className={`font-semibold font-mono tabular-nums ${
                  isInsufficient ? 'text-[#F87171]' : 'text-[#E8D69C]'
                }`}
              >
                {isInsufficient
                  ? '—'
                  : `${remaining} ${remaining === 1 ? t.common.bottle : t.common.bottles}`}
              </span>
            </div>
          </div>

          {!parsedQty && (
            <p className="text-xs font-medium text-[#F87171]">{t.stock.invalidQuantity}</p>
          )}
          {isInsufficient && (
            <p className="text-xs font-medium text-[#F87171]">{t.stock.insufficientStock}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={onClose}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#29292D] bg-[#0F0F12] px-5 text-sm font-medium text-[#B9B9BD] transition-colors hover:text-white hover:border-[#404048] disabled:opacity-50 cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={!canConfirm}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] hover:bg-[#D8B45A] px-6 text-sm font-semibold text-[#0B0B0D] transition-colors disabled:bg-[#242429] disabled:text-[#6F6F76] cursor-pointer disabled:cursor-not-allowed"
            >
              {isMutating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.stock.confirmConsume}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
