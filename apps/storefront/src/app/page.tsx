import { listPublicProducts } from '@ofs/demo-db';
import { StorefrontApp } from '../components/StorefrontApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialProducts = await listPublicProducts();
  return <StorefrontApp initialProducts={initialProducts} />;
}
