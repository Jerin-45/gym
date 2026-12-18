import type { Metadata } from 'next';
import { StorefrontHeader, StorefrontFooter } from '../../components/StorefrontChrome';
import { ForgotPasswordPageView } from '../../components/AuthPages';

export const metadata: Metadata = {
  title: 'Reset Password | Olympia Fitness Solution (OFS) Madurai',
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <ForgotPasswordPageView />
      </main>
      <StorefrontFooter />
    </div>
  );
}
