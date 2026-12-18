import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
} from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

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

export function isFirebaseAdminConfigured(): boolean {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(
    /\\n/g,
    '\n'
  );
  return Boolean(
    isConfiguredValue(projectId) &&
      isConfiguredValue(clientEmail) &&
      isConfiguredValue(privateKey) &&
      privateKey.includes('BEGIN PRIVATE KEY')
  );
}

function getAdminApp(): App | null {
  if (!isFirebaseAdminConfigured()) return null;
  try {
    if (getApps().length > 0) return getApp();

    const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(
      /\\n/g,
      '\n'
    );

    return initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey,
      }),
    });
  } catch (err) {
    console.warn('[firebase/server] Admin initialization failed:', err);
    return null;
  }
}

export function getAdminFirestore(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}
