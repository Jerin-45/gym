import * as React from 'react';
import { cn } from '@ofs/utils';

interface OFSLogoProps {
  variant?: 'light' | 'dark';
  showTagline?: boolean;
  portalLabel?: string;
  className?: string;
}

/**
 * OFS Brand Logo Placeholder.
 * Replace the geometric SVG mark below with the official Olympia Fitness Solution logo asset when provided.
 */
export const OFSLogo: React.FC<OFSLogoProps> = ({
  variant = 'light',
  showTagline = false,
  portalLabel = 'Madurai',
  className,
}) => {
  const isLightText = variant === 'light';

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center w-10 h-10 shrink-0 border',
          isLightText
            ? 'bg-[#D90429] border-[#D90429] text-white'
            : 'bg-[#101010] border-[#101010] text-white'
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none">
          <path d="M6 10H18V14H10V26H18V30H6V10Z" fill="currentColor" />
          <path d="M21 10H34V14H25V18H32V22H25V30H21V10Z" fill="currentColor" />
          <rect
            x="16"
            y="18"
            width="4"
            height="4"
            fill={isLightText ? '#FFB703' : '#D90429'}
          />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'font-heading text-xl sm:text-2xl font-extrabold tracking-wider uppercase',
              isLightText ? 'text-white' : 'text-[#101010]'
            )}
          >
            OFS
          </span>
          <span
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5',
              isLightText
                ? 'bg-white/10 text-[#FFB703]'
                : 'bg-[#F5F5F5] text-[#525252] border border-[#E5E5E5]'
            )}
          >
            {portalLabel}
          </span>
        </div>
        <span
          className={cn(
            'text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase mt-0.5',
            isLightText ? 'text-neutral-300' : 'text-[#525252]'
          )}
        >
          Olympia Fitness Solution
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[10px] font-medium tracking-wide mt-1',
              isLightText ? 'text-neutral-400' : 'text-[#737373]'
            )}
          >
            Fuel Your Muscle. Elevate Your Performance.
          </span>
        )}
      </div>
    </div>
  );
};
