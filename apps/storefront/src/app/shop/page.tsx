import type { Metadata } from 'next';
import { StorefrontHeader, StorefrontFooter } from '../../components/StorefrontChrome';
import { CatalogueBrowser } from '../../components/CatalogueBrowser';

export const metadata: Metadata = {
  title: 'Shop All Supplements | Olympia Fitness Solution (OFS) Madurai',
  description:
    'Browse authentic whey protein, creatine, mass gainers, pre-workouts, BCAAs, vitamins, fish oil, gym accessories, and combo stacks at OFS Madurai.',
};

export default function ShopPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <CatalogueBrowser
          eyebrow="Complete Performance Storefront"
          title="Shop All Supplements & Gear"
          subtitle="Filter by category, authorized brand, price range, pack weight, flavour, stock availability, and discount percentage."
          breadcrumbLabel="All Products"
          showSearchHero
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
