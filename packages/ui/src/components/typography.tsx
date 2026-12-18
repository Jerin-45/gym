import * as React from 'react';
import { cn, formatINR } from '@ofs/utils';

interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  size?: 'hero' | 'xl' | 'lg' | 'md' | 'sm';
}

const headingSizes: Record<NonNullable<HeadingProps['size']>, string> = {
  hero: 'text-4xl sm:text-5xl lg:text-[4.25rem] leading-[0.95] font-extrabold tracking-[0.02em]',
  xl: 'text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.0] font-bold tracking-[0.02em]',
  lg: 'text-2xl sm:text-3xl leading-[1.05] font-bold tracking-[0.02em]',
  md: 'text-xl sm:text-2xl leading-[1.1] font-bold tracking-[0.015em]',
  sm: 'text-lg leading-[1.15] font-bold tracking-[0.015em]',
};

export const Heading: React.FC<HeadingProps> = ({
  as: Tag = 'h2',
  size = 'lg',
  className,
  children,
  ...props
}) => (
  <Tag
    className={cn('font-heading uppercase', headingSizes[size], className)}
    {...props}
  >
    {children}
  </Tag>
);

export const Eyebrow: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  children,
  ...props
}) => (
  <p
    className={cn(
      'text-[11px] font-bold uppercase tracking-[0.16em] text-[#D90429]',
      className
    )}
    {...props}
  >
    {children}
  </p>
);

interface PriceDisplayProps {
  price: number;
  mrp?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  price,
  mrp,
  size = 'md',
  className,
}) => {
  const discount =
    mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const priceCls =
    size === 'lg'
      ? 'font-heading text-3xl font-extrabold'
      : size === 'md'
        ? 'font-heading text-2xl font-bold'
        : 'font-heading text-lg font-bold';

  return (
    <div
      className={cn(
        'flex items-baseline flex-wrap gap-2 tabular-nums',
        className
      )}
    >
      <span className={cn(priceCls, 'text-[#101010]')}>
        {formatINR(price)}
      </span>
      {mrp && mrp > price && (
        <>
          <span className="text-sm text-[#737373] line-through">
            {formatINR(mrp)}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-[#FFB703] text-[#101010]">
            Save {discount}%
          </span>
        </>
      )}
    </div>
  );
};
