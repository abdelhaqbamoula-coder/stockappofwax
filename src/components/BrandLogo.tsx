import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  showText?: boolean;
  subtitle?: string;
}

const OFFICIAL_LOGO_SRC =
  '/assets/aistudio/4c073b6e-fe80-4122-bb13-fe3c861878b6_b603bf3e.png';

/**
 * Displays the exact official black-background ASAWER WAX STOCK logo
 * with original proportions, colors, text, and background preserved.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
}) => {
  const boxClass = size === 'sm' ? 'h-10 w-10 rounded-lg' : 'h-12 w-12 rounded-xl';

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`${boxClass} shrink-0 bg-black border border-[#C9A227]/35 shadow-[0_0_18px_rgba(201,162,39,0.08)] flex items-center justify-center overflow-hidden`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="ASAWER WAX STOCK"
          className="h-full w-full object-contain block"
        />
      </div>

      {showText && (
        <div className="min-w-0 leading-tight">
          <div className="text-[13.5px] font-bold tracking-[0.06em] text-white truncate font-[var(--font-display)]">
            ASAWER
          </div>
          {subtitle ? (
            <div className="text-[10.5px] text-[#B9B9BD] tracking-[0.02em] truncate">{subtitle}</div>
          ) : (
            <div className="text-[10.5px] text-[#D8B45A] tracking-[0.04em] truncate">Wax Stock</div>
          )}
        </div>
      )}
    </div>
  );
};
