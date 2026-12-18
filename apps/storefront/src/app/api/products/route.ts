import { NextResponse } from 'next/server';
import { listPublicProducts } from '@ofs/demo-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const products = await listPublicProducts();
    return NextResponse.json({ products });
  } catch (err) {
    console.error('[storefront/api/products] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to load product catalog' },
      { status: 500 }
    );
  }
}
