import { NextResponse } from 'next/server';
import { addBatchRecord } from '@ofs/demo-db';
import type { BatchRecord } from '@ofs/types';
import { verifyAdminRequest } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { record?: BatchRecord };
  if (!body.record?.code || !body.record?.productName) {
    return NextResponse.json(
      { error: 'Batch code and product name required' },
      { status: 400 }
    );
  }
  const saved = await addBatchRecord(body.record);
  return NextResponse.json({ record: saved }, { status: 201 });
}
