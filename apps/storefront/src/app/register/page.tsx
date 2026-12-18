import { Suspense } from 'react';
import type { Metadata } from 'next';
import { StorefrontHeader, StorefrontFooter } from '../../components/StorefrontChrome';
import { RegisterPageView } from '../../components/AuthPages';

export const metadata: Metadata = {
  title: 'Create Account | Olympia Fitness Solution (OFS) Madurai',
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
          <RegisterPageView />
        </Suspense>
      </main>
      <StorefrontFooter />
    </div>
  );
}
