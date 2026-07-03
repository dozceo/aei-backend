import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const readSchema = z.object({
  ids: z.array(z.string().min(1)).optional(),
  all: z.boolean().optional(),
});

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const uid = req.auth!.uid;
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const snap = await getFirestoreDb()
      .collection('notifications')
      .where('uid', '==', uid)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get()
      .catch(async () => {
        // fallback when composite index missing
        const fallback = await getFirestoreDb()
          .collection('notifications')
          .where('uid', '==', uid)
          .limit(limit)
          .get();
        return fallback;
      });

    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ ok: true, data });
  }),
);

router.post(
  '/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = readSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'Invalid read payload.', 400);
    }

    const uid = req.auth!.uid;
    const db = getFirestoreDb();
    const now = FieldValue.serverTimestamp();

    if (parsed.data.all) {
      const snap = await db.collection('notifications').where('uid', '==', uid).where('read', '==', false).get();
      const batch = db.batch();
      snap.docs.forEach((doc) => batch.update(doc.ref, { read: true, readAt: now }));
      if (snap.size) await batch.commit();
      res.json({ ok: true, updated: snap.size });
      return;
    }

    const ids = parsed.data.ids || [];
    if (!ids.length) {
      throw new AppError('invalid-argument', 'Provide ids or all=true.', 400);
    }

    const batch = db.batch();
    ids.forEach((id) => {
      batch.set(db.doc(`notifications/${id}`), { read: true, readAt: now }, { merge: true });
    });
    await batch.commit();

    res.json({ ok: true, updated: ids.length });
  }),
);

export default router;
