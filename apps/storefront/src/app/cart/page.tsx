import type { Metadata } from 'next';
import { StorefrontFooter, StorefrontHeader } from '../../components/StorefrontChrome';
import { CartPageView } from '../../components/CartPageView';

export const metadata: Metadata = {
  title: 'Shopping Cart | Olympia Fitness Solution (OFS) Madurai',
  description:
    'Review supplements, switch variants, apply OFS sample coupon codes, move items to wishlist, and checkout cleanly.',
};

export default function CartPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <CartPageView />
      </main>
      <StorefrontFooter />
    </div>
  );
}
