import type { Product } from '@ofs/types';
import { listPublicProducts } from '@ofs/demo-db';
import { StorefrontApp } from '../components/StorefrontApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let initialProducts: Product[] = [];
  try {
    initialProducts = await listPublicProducts();
  } catch (err) {
    console.error('[storefront/page] Failed to load initial products:', err);
  }
  return <StorefrontApp initialProducts={initialProducts} />;
}
