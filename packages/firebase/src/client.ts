import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

function isConfiguredValue(val?: string): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  return !(
    upper.includes('YOUR_') ||
    upper.includes('REPLACE_ME') ||
    upper.includes('EXAMPLE') ||
    upper === 'UNDEFINED' ||
    upper === 'NULL'
  );
}

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    isConfiguredValue(firebaseConfig.apiKey) &&
      isConfiguredValue(firebaseConfig.authDomain) &&
      isConfiguredValue(firebaseConfig.projectId) &&
      isConfiguredValue(firebaseConfig.appId)
  );
}

let cachedApp: FirebaseApp | null = null;

export async function getFirebaseClientApp(): Promise<FirebaseApp | null> {
  if (typeof window === 'undefined' || !isFirebaseClientConfigured()) {
    return null;
  }
  if (cachedApp) return cachedApp;
  try {
    const { initializeApp, getApps, getApp } = await import('firebase/app');
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    return cachedApp;
  } catch (err) {
    console.warn('[firebase/client] Initialization skipped:', err);
    return null;
  }
}

export async function getFirebaseClientAuth(): Promise<Auth | null> {
  const app = await getFirebaseClientApp();
  if (!app) return null;
  const { getAuth } = await import('firebase/auth');
  return getAuth(app);
}

export async function getFirebaseClientDb(): Promise<Firestore | null> {
  const app = await getFirebaseClientApp();
  if (!app) return null;
  const { getFirestore } = await import('firebase/firestore');
  return getFirestore(app);
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const allowlist = (
    process.env.NEXT_PUBLIC_ADMIN_EMAILS || 'admin@olympiafitness.in'
  )
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.trim().toLowerCase());
}
