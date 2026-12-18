import { NextResponse } from 'next/server';
import { deleteProduct, listProducts, upsertProduct } from '@ofs/demo-db';
import type { Product } from '@ofs/types';
import { verifyAdminRequest } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const products = await listProducts();
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { product?: Product };
  if (!body.product || !body.product.id || !body.product.name) {
    return NextResponse.json(
      { error: 'Valid product payload is required.' },
      { status: 400 }
    );
  }
  const saved = await upsertProduct(body.product);
  return NextResponse.json({ product: saved });
}

export async function DELETE(req: Request) {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id') || '';
  if (!id) {
    return NextResponse.json({ error: 'Product id required' }, { status: 400 });
  }
  const deleted = await deleteProduct(id);
  return NextResponse.json({ deleted });
}
