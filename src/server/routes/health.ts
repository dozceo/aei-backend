import { Router } from 'express';
import { DEFAULT_SCHOOL } from '../../lib/claims';
import { FIRESTORE_DATABASE_ID, getFirestoreDb } from '../../lib/firebase';
import { asyncHandler } from '../middleware/error-handler';

const router = Router();

function healthPayload() {
  return {
    ok: true,
    service: 'sankalp-backend',
    version: process.env.API_VERSION || '1.0.0',
    timestamp: new Date().toISOString(),
    firestoreDatabase: FIRESTORE_DATABASE_ID,
  };
}

router.get('/', (_req, res) => {
  res.json(healthPayload());
});

router.get('/health', (_req, res) => {
  res.json(healthPayload());
});

router.get(
  '/firestore',
  asyncHandler(async (_req, res) => {
    const db = getFirestoreDb();
    const schools = await db.collection('schools').limit(1).get();

    res.json({
      ok: true,
      projectId: process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || null,
      databaseId: FIRESTORE_DATABASE_ID,
      defaultSchool: DEFAULT_SCHOOL,
      reachable: true,
      sample: {
        schools: schools.size,
      },
      timestamp: new Date().toISOString(),
    });
  }),
);

export default router;
