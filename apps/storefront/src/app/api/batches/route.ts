import { NextResponse } from 'next/server';
import { verifyBatchCode } from '@ofs/demo-db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code') || '';
  const record = await verifyBatchCode(code);
  return NextResponse.json({ record });
}
