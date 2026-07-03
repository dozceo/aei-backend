import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { logger } from './logger';

const FIRESTORE_DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || 'zero2dev';
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;

let app: App;
let auth: Auth;
let db: Firestore;

function parseServiceAccount(): Record<string, unknown> | undefined {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    logger.warn('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON');
    return undefined;
  }
}

function initFirebase(): App {
  if (getApps().length) {
    return getApps()[0];
  }

  const serviceAccount = parseServiceAccount();
  const options: Parameters<typeof initializeApp>[0] = serviceAccount
    ? { credential: cert(serviceAccount as Parameters<typeof cert>[0]) }
    : {};

  if (FIREBASE_PROJECT_ID) {
    options.projectId = FIREBASE_PROJECT_ID;
  }

  const initialized = initializeApp(options);
  logger.info('Firebase Admin initialized', {
    projectId: FIREBASE_PROJECT_ID || 'adc',
    databaseId: FIRESTORE_DATABASE_ID,
  });
  return initialized;
}

export function getFirebaseApp(): App {
  if (!app) app = initFirebase();
  return app;
}

export function getFirebaseAuth(): Auth {
  if (!auth) auth = getAuth(getFirebaseApp());
  return auth;
}

export function getFirestoreDb(): Firestore {
  if (!db) db = getFirestore(getFirebaseApp(), FIRESTORE_DATABASE_ID);
  return db;
}

export { FIRESTORE_DATABASE_ID };
