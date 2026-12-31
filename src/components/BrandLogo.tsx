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
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`${boxClass} shrink-0 bg-black border border-[#2A2A2A] flex items-center justify-center overflow-hidden`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="ASAWER WAX STOCK"
          className="h-full w-full object-contain block"
        />
      </div>

      {showText && (
        <div className="min-w-0 leading-tight">
          <div className="text-[13.5px] font-bold tracking-tight text-[#202124] truncate font-[var(--font-display)]">
            ASAWER
          </div>
          {subtitle ? (
            <div className="text-[10.5px] text-[#777777] truncate">{subtitle}</div>
          ) : (
            <div className="text-[10.5px] text-[#777777] truncate">Wax Stock</div>
          )}
        </div>
      )}
    </div>
  );
};
