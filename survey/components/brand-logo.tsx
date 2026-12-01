import React from 'react';
import { cn } from '../lib/utils';

interface BrandLogoProps {
  isDark?: boolean;
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

const SMALL_SYMBOL_PATH =
  'M18 36 H116.6 L109.63 62 H46 V110 H96.77 L89.81 136 H46 V194 H100.66 L143 36 H189 L238.3 220 H210.3 L199.05 178 H132.95 L121.7 220 H18 Z M165.37 57 L139.38 154 H192.62 L166.63 57 Z';

const WHITE_SYMBOL_PATH =
  'M19.9 36.55 H120.89 L114.49 60.45 H45.8 V110.55 H101.06 L94.66 134.45 H45.8 V195.55 H101.17 L143.77 36.55 H186.93 L235.94 219.45 H210.07 L198.02 174.45 H132.68 L120.63 219.45 H19.9 Z M163.63 58.95 L139.09 150.55 H191.61 L167.07 58.95 Z';

export function BrandLogo({
  isDark,
  size = 22,
  showWordmark = false,
  className,
}: BrandLogoProps) {
  const symbolSize = Math.max(20, size);
  const clearSpace = Math.max(3, Math.round(symbolSize * 0.147));

  return (
    <span
      className={cn('inline-flex items-center select-none', className)}
      style={{ gap: `${clearSpace * 2}px` }}
    >
      <span
        className="inline-flex items-center justify-center shrink-0"
        style={{ padding: `${clearSpace}px` }}
      >
        {isDark === undefined ? (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 256 256"
              width={symbolSize}
              height={symbolSize}
              aria-hidden="true"
              className="block dark:hidden shrink-0"
            >
              <path fill="#1A1A1A" fillRule="evenodd" d={SMALL_SYMBOL_PATH} />
            </svg>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 256 256"
              width={symbolSize}
              height={symbolSize}
              aria-hidden="true"
              className="hidden dark:block shrink-0"
            >
              <path fill="#F4F4F0" fillRule="evenodd" d={WHITE_SYMBOL_PATH} />
            </svg>
          </>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            width={symbolSize}
            height={symbolSize}
            aria-hidden="true"
            className="block shrink-0"
          >
            <path
              fill={isDark ? '#F4F4F0' : '#1A1A1A'}
              fillRule="evenodd"
              d={isDark ? WHITE_SYMBOL_PATH : SMALL_SYMBOL_PATH}
            />
          </svg>
        )}
      </span>
      {showWordmark && (
        <span className="font-sans font-medium text-sm tracking-[-0.01em] text-foreground whitespace-nowrap">
          Efe Arabacı
        </span>
      )}
    </span>
  );
}
