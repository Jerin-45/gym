import { NextResponse } from 'next/server';
import { getPersistenceMode, resolveDemoDbPath } from '@ofs/demo-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: 'storefront',
    mode: getPersistenceMode(),
    demoDbPath: resolveDemoDbPath(),
  });
}
