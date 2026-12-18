import { cookies } from 'next/headers';
import { getAdminAuth, isFirebaseAdminConfigured } from '@ofs/firebase/server';

const SESSION_COOKIE = 'ofs_admin_session';

export async function verifyAdminRequest(): Promise<{
  authenticated: boolean;
  email?: string;
  mode: 'firebase' | 'demo';
}> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return {
      authenticated: false,
      mode: isFirebaseAdminConfigured() ? 'firebase' : 'demo',
    };
  }

  if (isFirebaseAdminConfigured() && !token.startsWith('demo:')) {
    try {
      const auth = getAdminAuth();
      if (auth) {
        const decoded = await auth.verifyIdToken(token);
        return {
          authenticated: true,
          email: decoded.email,
          mode: 'firebase',
        };
      }
    } catch {
      return { authenticated: false, mode: 'firebase' };
    }
  }

  if (token.startsWith('demo:')) {
    const email = token.slice(5);
    return { authenticated: true, email, mode: 'demo' };
  }

  return { authenticated: false, mode: 'demo' };
}

export const ADMIN_SESSION_COOKIE = SESSION_COOKIE;
