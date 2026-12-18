import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getAdminAuth, isFirebaseAdminConfigured } from '@ofs/firebase/server';
import { isAuthorizedAdminEmail } from '@ofs/firebase';
import { ADMIN_SESSION_COOKIE } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      idToken?: string;
      email?: string;
      passcode?: string;
    };

    if (body.idToken && isFirebaseAdminConfigured()) {
      const auth = getAdminAuth();
      if (!auth) {
        return NextResponse.json(
          { error: 'Firebase Admin unavailable' },
          { status: 500 }
        );
      }
      const decoded = await auth.verifyIdToken(body.idToken);
      if (!isAuthorizedAdminEmail(decoded.email)) {
        return NextResponse.json(
          { error: 'Email is not on the OFS Admin allowlist' },
          { status: 403 }
        );
      }
      const cookieStore = await cookies();
      cookieStore.set(ADMIN_SESSION_COOKIE, body.idToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 12,
      });
      return NextResponse.json({
        ok: true,
        email: decoded.email,
        mode: 'firebase',
      });
    }

    const expectedPasscode =
      process.env.ADMIN_DEMO_PASSCODE || 'OFS-MADURAI-2026';
    const email = (
      body.email ||
      process.env.NEXT_PUBLIC_ADMIN_DEMO_EMAIL ||
      'admin@olympiafitness.in'
    ).trim();

    if ((body.passcode || '').trim() !== expectedPasscode) {
      return NextResponse.json(
        { error: 'Invalid admin passcode.' },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, `demo:${email}`, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return NextResponse.json({ ok: true, email, mode: 'demo' });
  } catch (err) {
    console.error('[admin/api/auth/session] POST error:', err);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
