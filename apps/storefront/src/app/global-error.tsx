'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-white text-[#101010] antialiased">
        <div className="min-h-screen flex items-center justify-center px-4 py-16">
          <div className="max-w-lg w-full border-2 border-[#101010] bg-white p-8 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D90429]">
              Olympia Fitness Solution · Madurai
            </p>
            <h1 className="text-2xl font-extrabold uppercase tracking-wide text-[#101010]">
              Storefront Recovery
            </h1>
            <p className="text-sm text-[#525252]">
              An unexpected error interrupted rendering. Click below to reload
              the storefront.
            </p>
            {error?.digest && (
              <p className="text-xs font-mono text-[#737373] bg-[#F5F5F5] px-3 py-2 border border-[#E5E5E5]">
                Reference: {error.digest}
              </p>
            )}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={reset}
                className="h-11 px-5 bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] cursor-pointer"
              >
                Reload Storefront
              </button>
              <a
                href="/"
                className="h-11 px-5 inline-flex items-center border border-[#101010] text-xs font-bold uppercase tracking-wider text-[#101010] rounded-[2px]"
              >
                Homepage
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
