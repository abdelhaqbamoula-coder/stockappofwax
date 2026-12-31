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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-stock-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isMutating) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#151518] border border-[#29292D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#29292D] px-6 py-4">
          <h2
            id="add-stock-modal-title"
            className="text-lg font-semibold tracking-tight text-white"
          >
            {t.stock.addModalTitle}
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
          {/* Machine Category */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]">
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
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A227] bg-[#C9A227] text-[#0B0B0D]'
                        : 'border-[#29292D] bg-[#0F0F12] text-[#B9B9BD] hover:border-[#C9A227]/40 hover:text-white'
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
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]">
              {t.stock.material}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['Support', 'Part'] as MaterialType[]).map((mat) => {
                const active = material === mat;
                const matColorName = getMaterialColor(category, mat);
                const matHex =
                  matColorName === 'Pink'
                    ? '#E91E63'
                    : matColorName === 'Purple'
                    ? '#9D6BFF'
                    : '#F4F4F1';
                return (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => handleMaterialChange(mat)}
                    className={`min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A227] bg-[#1D1910] text-white'
                        : 'border-[#29292D] bg-[#0F0F12] text-[#B9B9BD] hover:border-[#C9A227]/40 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: matHex }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold">
                      {mat === 'Support' ? t.common.support : t.common.part}
                    </span>
                    <span className="text-xs text-[#B9B9BD]">
                      {t.common.colors[matColorName]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottle Size — NEVER shows 3 kg for PROJECT */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]">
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
                    className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A227] bg-[#C9A227] text-[#0B0B0D]'
                        : 'border-[#29292D] bg-[#0F0F12] text-white hover:border-[#C9A227]/40'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            {category === 'PROJECT' && (
              <p className="mt-2 text-xs text-[#B9B9BD]">{t.stock.projectSizeNote}</p>
            )}
          </div>

          {/* Selected Summary */}
          <div className="flex items-center justify-between rounded-xl border border-[#29292D] bg-[#0F0F12] px-4 py-3 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                style={{
                  backgroundColor:
                    colorName === 'Pink'
                      ? '#E91E63'
                      : colorName === 'Purple'
                      ? '#9D6BFF'
                      : colorHex,
                }}
                aria-hidden="true"
              />
              <span className="truncate font-medium text-white">
                {material === 'Support' ? t.common.support : t.common.part} ·{' '}
                {t.common.colors[colorName]}
              </span>
            </div>
            <span className="shrink-0 font-semibold font-mono tabular-nums text-[#E8D69C]">
              {effectiveSize}
            </span>
          </div>

          {/* Quantity Stepper */}
          <div>
            <label
              htmlFor="add-stock-qty"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.06em] text-[#B9B9BD]"
            >
              {t.stock.quantityToAdd}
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
                id="add-stock-qty"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#29292D] bg-[#0F0F12] text-center text-xl font-semibold font-mono tabular-nums text-white focus:border-[#C9A227] focus:outline-none focus:ring-2 focus:ring-[#C9A227]/25"
              />
              <button
                type="button"
                onClick={() => stepQuantity(1)}
                aria-label="+1"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#29292D] bg-[#0F0F12] text-white transition-colors hover:border-[#C9A227]/50 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
            {!parsedQty && (
              <p className="mt-1.5 text-xs font-medium text-[#F87171]">
                {t.stock.invalidQuantity}
              </p>
            )}
          </div>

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
              disabled={isMutating || !parsedQty}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-6 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#D8B45A] disabled:opacity-50 cursor-pointer"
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
