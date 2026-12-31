import React, { useEffect, useState } from 'react';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import { BottleSizeValue, MachineCategory, MaterialType, StockItem } from '../types';
import {
  MACHINE_CATEGORIES,
  getAllowedBottleSizes,
  getMaterialColor,
  getMaterialHexColor,
  sanitizePositiveInteger,
} from '../data/catalog';
import { useStock } from '../context/StockContext';
import { useLanguage } from '../i18n';

interface AddStockModalProps {
  isOpen: boolean;
  initialItem?: StockItem;
  onClose: () => void;
}

export const AddStockModal: React.FC<AddStockModalProps> = ({
  isOpen,
  initialItem,
  onClose,
}) => {
  const { t } = useLanguage();
  const { addStock, isMutating } = useStock();

  const [category, setCategory] = useState<MachineCategory>('FLASHFORGE 510');
  const [material, setMaterial] = useState<MaterialType>('Support');
  const [bottleSize, setBottleSize] = useState<BottleSizeValue>('1.5 kg');
  const [quantityInput, setQuantityInput] = useState<string>('1');

  useEffect(() => {
    if (!isOpen) return;
    if (initialItem) {
      setCategory(initialItem.machineCategory);
      setMaterial(initialItem.materialType);
      const allowed = getAllowedBottleSizes(
        initialItem.machineCategory,
        initialItem.materialType
      );
      setBottleSize(
        allowed.includes(initialItem.bottleSize) ? initialItem.bottleSize : allowed[0]
      );
    } else {
      setCategory('FLASHFORGE 510');
      setMaterial('Support');
      setBottleSize('1.5 kg');
    }
    setQuantityInput('1');
  }, [isOpen, initialItem]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isMutating) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isMutating, onClose]);

  if (!isOpen) return null;

  const allowedSizes = getAllowedBottleSizes(category, material);
  const effectiveSize = allowedSizes.includes(bottleSize) ? bottleSize : allowedSizes[0];
  const colorName = getMaterialColor(category, material);
  const colorHex = getMaterialHexColor(category, material);
  const parsedQty = sanitizePositiveInteger(quantityInput);

  const handleCategoryChange = (nextCat: MachineCategory) => {
    setCategory(nextCat);
    const nextAllowed = getAllowedBottleSizes(nextCat, material);
    if (!nextAllowed.includes(bottleSize)) {
      setBottleSize(nextAllowed[0]);
    }
  };

  const handleMaterialChange = (nextMat: MaterialType) => {
    setMaterial(nextMat);
    const nextAllowed = getAllowedBottleSizes(category, nextMat);
    if (!nextAllowed.includes(bottleSize)) {
      setBottleSize(nextAllowed[0]);
    }
  };

  const stepQuantity = (delta: number) => {
    const base = parsedQty ?? 0;
    const next = Math.max(1, base + delta);
    setQuantityInput(String(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedQty) return;

    const ok = await addStock({
      machineCategory: category,
      materialType: material,
      bottleSize: effectiveSize,
      quantity: parsedQty,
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
      aria-labelledby="add-stock-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isMutating) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-[#EAE8E1] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EAE8E1] px-6 py-4">
          <h2
            id="add-stock-modal-title"
            className="text-lg font-semibold tracking-tight text-[#202124]"
          >
            {t.stock.addModalTitle}
          </h2>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#777777] transition-colors hover:bg-[#F7F7F5] hover:text-[#202124]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 pb-safe">
          {/* Machine Category */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777777]">
              {t.stock.category}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MACHINE_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                      active
                        ? 'border-[#202124] bg-[#202124] text-white'
                        : 'border-[#EAE8E1] bg-[#F7F7F5] text-[#202124] hover:border-[#D4D3CD]'
                    }`}
                  >
                    <span className="hidden sm:inline">{cat.label}</span>
                    <span className="sm:hidden">{cat.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Material Type */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777777]">
              {t.stock.material}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Support', 'Part'] as MaterialType[]).map((mat) => {
                const active = material === mat;
                const matColorName = getMaterialColor(category, mat);
                const matHex = getMaterialHexColor(category, mat);
                return (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => handleMaterialChange(mat)}
                    className={`min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#9F7A16] bg-[#C9A227]/12 text-[#202124]'
                        : 'border-[#EAE8E1] bg-white text-[#202124] hover:border-[#D4D3CD]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-[#D4D3CD]"
                      style={{ backgroundColor: matHex }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold">
                      {mat === 'Support' ? t.common.support : t.common.part}
                    </span>
                    <span className="text-xs text-[#777777]">
                      {t.common.colors[matColorName]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottle Size — NEVER shows 3 kg for PROJECT */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777777]">
              {t.stock.bottleSize}
            </label>
            <div
              className={`grid gap-2.5 ${
                allowedSizes.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {allowedSizes.map((size) => {
                const active = effectiveSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setBottleSize(size)}
                    className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-[#202124] bg-[#202124] text-white'
                        : 'border-[#EAE8E1] bg-white text-[#202124] hover:border-[#D4D3CD]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            {category === 'PROJECT' && (
              <p className="mt-2 text-xs text-[#777777]">{t.stock.projectSizeNote}</p>
            )}
          </div>

          {/* Selected Summary */}
          <div className="flex items-center justify-between rounded-xl border border-[#EAE8E1] bg-[#F7F7F5] px-4 py-3 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#D4D3CD]"
                style={{ backgroundColor: colorHex }}
                aria-hidden="true"
              />
              <span className="truncate font-medium text-[#202124]">
                {material === 'Support' ? t.common.support : t.common.part} ·{' '}
                {t.common.colors[colorName]}
              </span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-[#777777]">
              {effectiveSize}
            </span>
          </div>

          {/* Quantity Stepper */}
          <div>
            <label
              htmlFor="add-stock-qty"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777777]"
            >
              {t.stock.quantityToAdd}
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepQuantity(-1)}
                aria-label="-1"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAE8E1] bg-white text-[#202124] transition-colors hover:bg-[#F7F7F5]"
              >
                <Minus className="h-5 w-5" />
              </button>
              <input
                id="add-stock-qty"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#EAE8E1] bg-white text-center text-xl font-semibold tabular-nums text-[#202124] focus:border-[#9F7A16] focus:outline-none focus:ring-2 focus:ring-[#E6D28A]"
              />
              <button
                type="button"
                onClick={() => stepQuantity(1)}
                aria-label="+1"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAE8E1] bg-white text-[#202124] transition-colors hover:bg-[#F7F7F5]"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            {!parsedQty && (
              <p className="mt-1.5 text-xs font-medium text-[#991B1B]">
                {t.stock.invalidQuantity}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={onClose}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#EAE8E1] bg-white px-5 text-sm font-medium text-[#202124] transition-colors hover:bg-[#F7F7F5] disabled:opacity-50"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isMutating || !parsedQty}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-6 text-sm font-semibold text-[#202124] transition-colors hover:bg-[#9F7A16] hover:text-white disabled:opacity-50"
            >
              {isMutating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.stock.confirmAdd}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
