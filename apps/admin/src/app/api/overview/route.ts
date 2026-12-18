import { NextResponse } from 'next/server';
import {
  getDashboardMetrics,
  getPersistenceMode,
  listBatches,
  listConsultations,
  listOrders,
  listProducts,
  resolveDemoDbPath,
} from '@ofs/demo-db';
import { verifyAdminRequest } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [metrics, products, orders, batches, consultations] = await Promise.all(
    [
      getDashboardMetrics(),
      listProducts(),
      listOrders(),
      listBatches(),
      listConsultations(),
    ]
  );

  return NextResponse.json({
    mode: getPersistenceMode(),
    dbPath: resolveDemoDbPath(),
    metrics,
    products,
    orders,
    batches,
    consultations,
  });
}
