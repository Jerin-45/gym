'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Eyebrow, Heading } from '@ofs/ui';

export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[storefront/error]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white text-[#101010] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full border-2 border-[#101010] bg-white p-8 shadow-xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-[#D90429] text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <Eyebrow>Olympia Fitness Solution · Madurai</Eyebrow>
            <Heading as="h1" size="md" className="mt-0.5">
              Unable to Load This Page
            </Heading>
          </div>
        </div>

        <p className="text-sm text-[#525252] leading-relaxed">
          We encountered a temporary problem while loading storefront data. Your
          cart and saved supplements remain intact.
        </p>

        {error?.digest && (
          <p className="text-xs font-mono text-[#737373] bg-[#F5F5F5] px-3 py-2 border border-[#E5E5E5]">
            Reference: {error.digest}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <Button variant="primary" size="md" onClick={reset}>
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>
          <Link
            href="/"
            className="inline-flex items-center justify-center h-11 px-5 border border-[#101010] text-xs font-bold uppercase tracking-wider text-[#101010] hover:bg-[#101010] hover:text-white transition-colors rounded-[2px]"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
