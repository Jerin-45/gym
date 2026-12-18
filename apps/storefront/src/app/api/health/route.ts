import { NextResponse } from 'next/server';
import { getPersistenceMode, resolveDemoDbPath } from '@ofs/demo-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mode = getPersistenceMode();
  const onVercel = Boolean(process.env.VERCEL);
  const ok = !onVercel || mode === 'firestore';

  return NextResponse.json(
    {
      ok,
      app: 'storefront',
      environment: onVercel ? 'vercel' : 'local',
      mode,
      storage:
        mode === 'firestore'
          ? 'cloud-firestore'
          : onVercel
            ? 'missing-firebase-admin-credentials'
            : resolveDemoDbPath(),
    },
    { status: ok ? 200 : 503 }
  );
}
