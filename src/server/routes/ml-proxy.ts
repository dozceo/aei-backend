import { Router, Request, Response } from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { auth, db } from '../../lib/firebase';
import { verifyAuth } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();
const CACHE_TTL_MS = 45 * 60 * 1000;
export const FEATURE_SCHEMA_VERSION = 1;

function hashFeatures(features: Record<string, unknown>): string {
  const keys = Object.keys(features || {}).sort();
  const s = keys.map((k) => features[k]).join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

async function callMlPredict(learnerId: string, features: Record<string, unknown>) {
  const base = (process.env.ML_SERVICE_URL || 'https://ml-training-production-a139.up.railway.app').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ learner_id: learnerId, features }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`ML API ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

router.use(verifyAuth);

router.post('/predict', async (req: Request, res: Response) => {
  try {
    const { learnerId, features, featureSchemaVersion } = req.body || {};
    if (!learnerId || !features) {
      res.status(400).json({ error: 'learnerId and features required' });
      return;
    }
    if (featureSchemaVersion != null && featureSchemaVersion !== FEATURE_SCHEMA_VERSION) {
      res.status(412).json({ error: `Feature schema mismatch: client=${featureSchemaVersion} server=${FEATURE_SCHEMA_VERSION}` });
      return;
    }

    const featureHash = hashFeatures(features);
    const cacheRef = db.doc(`student_predictions/${learnerId}`);
    const cached = await cacheRef.get();
    if (cached.exists) {
      const data = cached.data() as { featureHash?: string; expiresAt?: Timestamp };
      if (data.featureHash === featureHash && data.expiresAt && data.expiresAt.toMillis() > Date.now()) {
        res.json({ ...cached.data(), cached: true });
        return;
      }
    }

    const prediction = (await callMlPredict(learnerId, features)) as Record<string, unknown>;
    const payload = {
      learnerId,
      featureHash,
      featureSchemaVersion: FEATURE_SCHEMA_VERSION,
      prediction,
      source: (prediction.source as string) || 'ensemble',
      expiresAt: Timestamp.fromMillis(Date.now() + CACHE_TTL_MS),
      updatedAt: FieldValue.serverTimestamp(),
    };
    await cacheRef.set(payload, { merge: true });
    res.json({ ...payload, cached: false });
  } catch (error) {
    logger.error('ML predict error', error);
    res.status(502).json({ error: (error as Error).message });
  }
});

router.post('/feedback', async (req: Request, res: Response) => {
  try {
    const base = (process.env.ML_SERVICE_URL || 'https://ml-training-production-a139.up.railway.app').replace(/\/+$/, '');
    const mlRes = await fetch(`${base}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await mlRes.json().catch(() => ({}));
    res.status(mlRes.status).json(body);
  } catch (error) {
    res.status(502).json({ error: (error as Error).message });
  }
});

export default router;
