import type { Metadata } from 'next';
import { StorefrontFooter, StorefrontHeader } from '../../components/StorefrontChrome';
import { CheckoutPageView } from '../../components/CheckoutPageView';

export const metadata: Metadata = {
  title: 'Secure Checkout | Olympia Fitness Solution (OFS) Madurai',
  description:
    'Step-by-step secure checkout for Olympia Fitness Solution with saved delivery addresses, demo shipping rules, and server-verified pricing.',
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <CheckoutPageView />
      </main>
      <StorefrontFooter />
    </div>
  );
}
