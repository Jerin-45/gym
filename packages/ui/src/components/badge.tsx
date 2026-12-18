import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ofs/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] rounded-[2px] border',
  {
    variants: {
      variant: {
        black: 'bg-[#101010] text-white border-[#101010]',
        red: 'bg-[#D90429] text-white border-[#D90429]',
        gold: 'bg-[#FFB703] text-[#101010] border-[#FFB703]',
        grey: 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5]',
      },
    },
    defaultVariants: {
      variant: 'black',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  ...props
}) => <span className={cn(badgeVariants({ variant }), className)} {...props} />;
