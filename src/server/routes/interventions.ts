import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const createSchema = z.object({
  schoolId: z.string().min(1),
  bookingId: z.string().min(1),
  subjectId: z.string().optional(),
  sessionId: z.string().optional(),
  type: z.string().default('rescue'),
  note: z.string().optional(),
  status: z.enum(['open', 'in_progress', 'closed']).default('open'),
});

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const schoolId = (req.query.schoolId as string) || req.auth!.schoolId;
    const bookingId = req.query.bookingId as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    if (!schoolId) {
      throw new AppError('invalid-argument', 'schoolId is required.', 400);
    }

    let query = getFirestoreDb()
      .collection('interventions')
      .where('schoolId', '==', schoolId)
      .orderBy('updatedAt', 'desc')
      .limit(limit);

    if (bookingId) {
      query = getFirestoreDb()
        .collection('interventions')
        .where('schoolId', '==', schoolId)
        .where('bookingId', '==', bookingId)
        .limit(limit);
    }

    const snap = await query.get();
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    res.json({ ok: true, data });
  }),
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'Invalid intervention payload.', 400);
    }

    const payload = parsed.data;
    const ref = getFirestoreDb().collection('interventions').doc();

    await ref.set({
      ...payload,
      sessionId: payload.sessionId || payload.subjectId || null,
      createdBy: req.auth!.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json({ ok: true, id: ref.id });
  }),
);

export default router;
