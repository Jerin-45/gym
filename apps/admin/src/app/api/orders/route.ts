import { NextResponse } from 'next/server';
import { updateOrderStatus } from '@ofs/demo-db';
import type { OrderStatus } from '@ofs/types';
import { verifyAdminRequest } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { orderId?: string; status?: OrderStatus };
  if (!body.orderId || !body.status) {
    return NextResponse.json(
      { error: 'orderId and status are required' },
      { status: 400 }
    );
  }
  const order = await updateOrderStatus(body.orderId, body.status);
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }
  return NextResponse.json({ order });
}
