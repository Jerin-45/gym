import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getAdminAuth, isFirebaseAdminConfigured } from '@ofs/firebase/server';
import {
  authenticateDemoCustomer,
  getOrCreateCustomerProfile,
  mergeGuestCartWithCustomer,
  registerDemoCustomer,
  resetDemoCustomerPassword,
  saveCustomerCartState,
} from '@ofs/demo-db';
import {
  CUSTOMER_SESSION_COOKIE,
  GUEST_CART_COOKIE,
  GUEST_WISHLIST_COOKIE,
  signDemoSessionToken,
  verifyCustomerSession,
} from '../../../../lib/customer-auth';

export const dynamic = 'force-dynamic';

function parseGuestWishlistCookie(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((v): v is string => typeof v === 'string')))
      : [];
  } catch {
    return [];
  }
}

async function mergeGuestStateIntoAccount(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  uid: string
): Promise<string[]> {
  const guestId = cookieStore.get(GUEST_CART_COOKIE)?.value;
  const guestWishlist = parseGuestWishlistCookie(
    cookieStore.get(GUEST_WISHLIST_COOKIE)?.value
  );

  const merged = await mergeGuestCartWithCustomer(guestId, uid);
  if (guestWishlist.length > 0) {
    const combinedWishlist = Array.from(new Set([...merged.wishlist, ...guestWishlist]));
    await saveCustomerCartState(uid, { wishlist: combinedWishlist });
  }

  if (guestId) cookieStore.delete(GUEST_CART_COOKIE);
  if (guestWishlist.length > 0) cookieStore.delete(GUEST_WISHLIST_COOKIE);
  return merged.warnings;
}

export async function GET() {
  const session = await verifyCustomerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, customer: null });
  }
  const customer = await getOrCreateCustomerProfile({
    uid: session.uid,
    email: session.email,
    name: session.name,
  });
  return NextResponse.json({
    authenticated: true,
    mode: session.mode,
    customer,
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: 'firebase' | 'demo-login' | 'demo-register' | 'demo-forgot-password';
      idToken?: string;
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      newPassword?: string;
    };

    const action = body.action || (body.idToken ? 'firebase' : 'demo-login');
    const cookieStore = await cookies();

    if (action === 'firebase') {
      if (!body.idToken || !isFirebaseAdminConfigured()) {
        return NextResponse.json(
          { error: 'Firebase verification is unavailable on server.' },
          { status: 400 }
        );
      }
      const auth = getAdminAuth();
      if (!auth) {
        return NextResponse.json(
          { error: 'Firebase Admin SDK unavailable.' },
          { status: 500 }
        );
      }
      const decoded = await auth.verifyIdToken(body.idToken);
      if (!decoded.email) {
        return NextResponse.json(
          { error: 'Firebase account must include a verified email address.' },
          { status: 400 }
        );
      }
      const customer = await getOrCreateCustomerProfile({
        uid: decoded.uid,
        email: decoded.email,
        name: body.name || decoded.name,
        phone: body.phone,
      });
      const mergedCartWarnings = await mergeGuestStateIntoAccount(
        cookieStore,
        customer.uid
      );
      cookieStore.set(CUSTOMER_SESSION_COOKIE, body.idToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return NextResponse.json({
        ok: true,
        mode: 'firebase',
        customer,
        mergedCartWarnings,
      });
    }

    if (action === 'demo-register') {
      const name = (body.name || '').trim();
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      if (!name || !email || password.length < 6) {
        return NextResponse.json(
          {
            error:
              'Name, valid email, and a password of at least 6 characters are required.',
          },
          { status: 400 }
        );
      }
      const reg = await registerDemoCustomer({
        name,
        email,
        phone: body.phone,
        password,
      });
      if (!reg.ok) {
        return NextResponse.json({ error: reg.error }, { status: 409 });
      }
      const token = signDemoSessionToken({
        uid: reg.customer.uid,
        email: reg.customer.email,
        name: reg.customer.name,
        mode: 'demo',
      });
      const mergedCartWarnings = await mergeGuestStateIntoAccount(
        cookieStore,
        reg.customer.uid
      );
      cookieStore.set(CUSTOMER_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return NextResponse.json(
        { ok: true, mode: 'demo', customer: reg.customer, mergedCartWarnings },
        { status: 201 }
      );
    }

    if (action === 'demo-forgot-password') {
      const email = (body.email || '').trim().toLowerCase();
      if (!email) {
        return NextResponse.json(
          { error: 'Please enter your registered email address.' },
          { status: 400 }
        );
      }
      if (body.newPassword && body.newPassword.length >= 6) {
        await resetDemoCustomerPassword(email, body.newPassword);
      }
      return NextResponse.json({
        ok: true,
        mode: 'demo',
        message:
          'Demo Mode: If an account exists for this email, password reset instructions have been simulated locally.',
      });
    }

    // Default: demo-login
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }
    const customer = await authenticateDemoCustomer(email, password);
    if (!customer) {
      return NextResponse.json(
        {
          error:
            'Invalid email or password. In Demo Mode try customer@olympiafitness.in / OFS-DEMO-1234 or register a new account.',
        },
        { status: 401 }
      );
    }
    const token = signDemoSessionToken({
      uid: customer.uid,
      email: customer.email,
      name: customer.name,
      mode: 'demo',
    });
    const mergedCartWarnings = await mergeGuestStateIntoAccount(
      cookieStore,
      customer.uid
    );
    cookieStore.set(CUSTOMER_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return NextResponse.json({ ok: true, mode: 'demo', customer, mergedCartWarnings });
  } catch (err) {
    console.error('[storefront/api/auth/session] POST failed:', err);
    return NextResponse.json(
      { error: 'Authentication request failed' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(CUSTOMER_SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
