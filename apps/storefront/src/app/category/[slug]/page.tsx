import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES } from '@ofs/utils';
import { StorefrontHeader, StorefrontFooter } from '../../../components/StorefrontChrome';
import { CatalogueBrowser } from '../../../components/CatalogueBrowser';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) {
    return { title: 'Category Not Found | Olympia Fitness Solution' };
  }
  return {
    title: `${cat.label} | Olympia Fitness Solution (OFS) Madurai`,
    description: `${cat.shortDesc} — Authentic batch-verified ${cat.label} at OFS Madurai.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <CatalogueBrowser
          eyebrow="OFS Category Catalogue"
          title={cat.label}
          subtitle={cat.shortDesc}
          breadcrumbLabel={cat.label}
          initialCategory={cat.id}
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
