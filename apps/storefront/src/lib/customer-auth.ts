import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getAdminAuth, isFirebaseAdminConfigured } from '@ofs/firebase/server';

export const CUSTOMER_SESSION_COOKIE = 'ofs_customer_session';
export const GUEST_CART_COOKIE = 'ofs_guest_cart_id';
export const GUEST_WISHLIST_COOKIE = 'ofs_guest_wishlist';

export interface CustomerSessionPayload {
  uid: string;
  email: string;
  name: string;
  mode: 'firebase' | 'demo';
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.ADMIN_DEMO_PASSCODE ||
    'ofs-madurai-demo-customer-signing-key-2026'
  );
}

export function signDemoSessionToken(
  payload: Omit<CustomerSessionPayload, 'exp'>
): string {
  const full: CustomerSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  return `demo.${body}.${sig}`;
}

export function verifyDemoSessionToken(
  token: string
): CustomerSessionPayload | null {
  if (!token.startsWith('demo.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as CustomerSessionPayload;
    if (!parsed.uid || !parsed.email || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function verifyCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  if (!token) return null;

  if (token.startsWith('demo.')) {
    return verifyDemoSessionToken(token);
  }

  if (isFirebaseAdminConfigured()) {
    try {
      const auth = getAdminAuth();
      if (!auth) return null;
      const decoded = await auth.verifyIdToken(token);
      if (!decoded.email) return null;
      return {
        uid: decoded.uid,
        email: decoded.email.toLowerCase(),
        name:
          (typeof decoded.name === 'string' && decoded.name) ||
          decoded.email.split('@')[0],
        mode: 'firebase',
        exp: (decoded.exp || 0) * 1000,
      };
    } catch {
      return null;
    }
  }

  return null;
}
