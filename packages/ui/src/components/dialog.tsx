'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@ofs/utils';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'md' | 'lg' | 'xl' | '2xl';
  children: React.ReactNode;
}

const maxWidthCls: Record<NonNullable<DialogProps['maxWidth']>, string> = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-5xl',
};

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'lg',
  children,
}) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#101010]/75" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-1.5rem)] max-h-[92vh] flex flex-col bg-white border-2 border-[#101010] shadow-2xl overflow-hidden focus:outline-none',
          maxWidthCls[maxWidth]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 bg-[#101010] text-white shrink-0">
          <div>
            {subtitle && (
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFB703] mb-0.5">
                {subtitle}
              </p>
            )}
            <DialogPrimitive.Title className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide">
              {title}
            </DialogPrimitive.Title>
          </div>
          <DialogPrimitive.Close
            className="p-1.5 text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </DialogPrimitive.Close>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  side?: 'left' | 'right';
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  side = 'right',
  children,
}) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#101010]/70" />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-0 bottom-0 z-50 w-full max-w-md bg-white flex flex-col border-[#101010] shadow-2xl focus:outline-none',
          side === 'right' ? 'right-0 border-l-2' : 'left-0 border-r-2'
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 bg-[#101010] text-white shrink-0">
          <div>
            {subtitle && (
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFB703] mb-0.5">
                {subtitle}
              </p>
            )}
            <DialogPrimitive.Title className="font-heading text-xl font-bold uppercase tracking-wide">
              {title}
            </DialogPrimitive.Title>
          </div>
          <DialogPrimitive.Close
            className="p-1.5 text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto flex flex-col">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
