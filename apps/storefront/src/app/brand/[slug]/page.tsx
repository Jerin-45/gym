import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PARTNER_BRANDS, slugifyBrand } from '@ofs/utils';
import { StorefrontHeader, StorefrontFooter } from '../../../components/StorefrontChrome';
import { CatalogueBrowser } from '../../../components/CatalogueBrowser';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = PARTNER_BRANDS.find((b) => slugifyBrand(b.name) === slug);
  if (!brand) {
    return { title: 'Brand Not Found | Olympia Fitness Solution' };
  }
  return {
    title: `${brand.name} | Authorized Stock — Olympia Fitness Solution Madurai`,
    description: `${brand.origin} · ${brand.specialty}`,
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = PARTNER_BRANDS.find((b) => slugifyBrand(b.name) === slug);
  if (!brand) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <CatalogueBrowser
          eyebrow={brand.origin}
          title={brand.name}
          subtitle={`${brand.specialty} — 100% genuine authorized distributor stock at 231H Kamarajar Salai, Madurai.`}
          breadcrumbLabel={brand.name}
          initialBrand={brand.name}
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
