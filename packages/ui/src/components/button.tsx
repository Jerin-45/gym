'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ofs/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
  {
    variants: {
      variant: {
        primary:
          'bg-[#D90429] text-white border border-[#D90429] hover:bg-[#B00320] hover:border-[#B00320] focus-visible:ring-[#D90429]',
        secondary:
          'bg-[#101010] text-white border border-[#101010] hover:bg-neutral-800 focus-visible:ring-[#101010]',
        outline:
          'bg-white text-[#101010] border border-[#101010] hover:bg-[#101010] hover:text-white focus-visible:ring-[#101010]',
        gold:
          'bg-[#FFB703] text-[#101010] border border-[#FFB703] hover:bg-[#e5a400] focus-visible:ring-[#FFB703]',
        ghost:
          'bg-transparent text-[#101010] border border-transparent hover:bg-[#F5F5F5] focus-visible:ring-[#101010]',
        destructive:
          'bg-[#D90429] text-white border border-[#D90429] hover:bg-[#B00320]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-11 px-5 text-xs sm:text-sm',
        lg: 'h-12 px-7 text-sm',
        icon: 'h-9 w-9 p-0',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, fullWidth, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
