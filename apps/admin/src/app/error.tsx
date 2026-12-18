'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Eyebrow, Heading } from '@ofs/ui';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[admin/error]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#101010] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full border-2 border-[#101010] bg-white p-8 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#D90429] text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <Eyebrow>OFS Private Admin Portal</Eyebrow>
            <Heading as="h1" size="md">
              Portal Recovery
            </Heading>
          </div>
        </div>
        <p className="text-sm text-[#525252]">
          An error occurred while rendering the admin dashboard. Retry or refresh
          your local demo backend.
        </p>
        {error?.digest && (
          <p className="text-xs font-mono text-[#737373] bg-[#F5F5F5] px-3 py-2 border border-[#E5E5E5]">
            Reference: {error.digest}
          </p>
        )}
        <Button variant="primary" size="md" onClick={reset}>
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </Button>
      </div>
    </div>
  );
}
