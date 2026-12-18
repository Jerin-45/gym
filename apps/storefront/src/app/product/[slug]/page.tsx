import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { listPublicProducts } from '@ofs/demo-db';
import {
  StorefrontHeader,
  StorefrontFooter,
} from '../../../components/StorefrontChrome';
import { ProductDetailPage } from '../../../components/ProductDetailPage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  let products: Awaited<ReturnType<typeof listPublicProducts>> = [];
  try {
    products = await listPublicProducts();
  } catch (err) {
    console.error('[storefront/product] generateMetadata failed:', err);
  }
  const product = products.find((p) => p.slug === slug || p.id === slug);
  if (!product) {
    return { title: 'Product Not Found | Olympia Fitness Solution' };
  }
  return {
    title: `${product.name} | Olympia Fitness Solution (OFS) Madurai`,
    description: product.shortDesc,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let allProducts: Awaited<ReturnType<typeof listPublicProducts>> = [];
  try {
    allProducts = await listPublicProducts();
  } catch (err) {
    console.error('[storefront/product] Failed to load product data:', err);
  }
  const product = allProducts.find((p) => p.slug === slug || p.id === slug);
  if (!product) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <ProductDetailPage
          initialProduct={product}
          initialAllProducts={allProducts}
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
