import type { Metadata } from 'next';
import { StorefrontHeader, StorefrontFooter } from '../../components/StorefrontChrome';
import { CatalogueBrowser } from '../../components/CatalogueBrowser';

export const metadata: Metadata = {
  title: 'Search Supplements | Olympia Fitness Solution (OFS) Madurai',
  description:
    'Search across whey protein, creatine, mass gainers, pre-workouts, amino acids, fish oil, and gym accessories.',
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q || '').trim();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader initialSearchQuery={query} />
      <main className="flex-1">
        <CatalogueBrowser
          eyebrow="Catalogue Search"
          title={query ? `Search Results: "${query}"` : 'Search All Supplements'}
          subtitle="Instant keyword, brand, flavour, and weight filtering across the live OFS inventory."
          breadcrumbLabel={query ? `Search: ${query}` : 'Search'}
          initialSearchQuery={query}
          showSearchHero
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
