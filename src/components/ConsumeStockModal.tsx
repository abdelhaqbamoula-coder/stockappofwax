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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202124]/50 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consume-stock-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isMutating) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-[#EAE8E1] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EAE8E1] px-6 py-4">
          <h2
            id="consume-stock-modal-title"
            className="text-lg font-semibold tracking-tight text-[#202124]"
          >
            {t.stock.consumeModalTitle}
          </h2>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#777777] transition-colors hover:bg-[#F7F7F5] hover:text-[#202124]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 pb-safe">
          {/* Selected Shared Stock Item */}
          <div className="rounded-xl bg-[#F7F7F5] p-4 border border-[#EAE8E1]">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#777777]">
              {catMeta.label}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-[#D4D3CE]"
                  style={{ backgroundColor: colorHex }}
                  aria-hidden="true"
                />
                <div className="truncate font-semibold text-[#202124]">
                  {item.materialType === 'Support' ? t.common.support : t.common.part} ·{' '}
                  {t.common.colors[item.color]}
                </div>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-[#202124]">
                {item.bottleSize}
              </span>
            </div>
          </div>

          {/* Physical Machine Selector */}
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#777777]">
                {t.stock.physicalMachine}
              </label>
              {!selectedMachineId && (
                <span className="text-[11px] font-medium text-[#9F7A16]">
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
                    className={`min-h-[46px] rounded-xl border px-3.5 py-2 text-left rtl:text-right transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A227] bg-[#FBF8EE] text-[#202124]'
                        : 'border-[#EAE8E1] bg-white text-[#202124] hover:border-[#D0CEC4] hover:bg-[#FAF9F6]'
                    } ${machines.length === 3 ? 'sm:last:col-span-2' : ''}`}
                  >
                    <div className="text-xs font-bold leading-snug">{m.shortName}</div>
                    <div className="text-[11px] text-[#777777] leading-snug">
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
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777777]"
            >
              {t.stock.quantityToConsume}
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepQuantity(-1)}
                aria-label="-1"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAE8E1] bg-white text-[#202124] transition-colors hover:bg-[#F7F7F5] cursor-pointer"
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
                className="h-12 w-full rounded-xl border border-[#EAE8E1] bg-white text-center text-xl font-semibold font-mono tabular-nums text-[#202124] focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#E6D28A]"
              />
              <button
                type="button"
                onClick={() => stepQuantity(1)}
                aria-label="+1"
                disabled={parsedQty !== null && parsedQty >= item.quantity}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAE8E1] bg-white text-[#202124] transition-colors hover:bg-[#F7F7F5] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Live Stock Preview */}
          <div className="flex items-center justify-between rounded-xl border border-[#EAE8E1] px-4 py-3 text-sm">
            <div>
              <span className="text-[#777777]">{t.stock.currentQuantity}: </span>
              <span className="font-semibold font-mono tabular-nums text-[#202124]">
                {item.quantity}
              </span>
            </div>
            <div className="text-[#AAAAAA]" aria-hidden="true">
              →
            </div>
            <div>
              <span className="text-[#777777]">{t.stock.afterDeduction}: </span>
              <span
                className={`font-semibold font-mono tabular-nums ${
                  isInsufficient ? 'text-[#991B1B]' : 'text-[#202124]'
                }`}
              >
                {isInsufficient
                  ? '—'
                  : `${remaining} ${remaining === 1 ? t.common.bottle : t.common.bottles}`}
              </span>
            </div>
          </div>

          {!parsedQty && (
            <p className="text-xs font-medium text-[#991B1B]">{t.stock.invalidQuantity}</p>
          )}
          {isInsufficient && (
            <p className="text-xs font-medium text-[#991B1B]">{t.stock.insufficientStock}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={onClose}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#EAE8E1] bg-white px-5 text-sm font-medium text-[#202124] transition-colors hover:bg-[#F7F7F5] disabled:opacity-50 cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={!canConfirm}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#202124] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#33353A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
