import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirestoreDb } from '../../lib/firebase';
import { optionalAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const eventsSchema = z.object({
  events: z
    .array(
      z.object({
        type: z.string().min(1),
        ts: z.string().optional(),
        bookingId: z.string().optional(),
        schoolId: z.string().optional(),
        payload: z.record(z.unknown()).optional(),
      }),
    )
    .min(1)
    .max(100),
});

router.post(
  '/events',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const parsed = eventsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'events array is required.', 400);
    }

    const db = getFirestoreDb();
    const batch = db.batch();
    const ids: string[] = [];

    for (const event of parsed.data.events) {
      const ref = db.collection('student_events').doc();
      ids.push(ref.id);
      batch.set(ref, {
        ...event,
        ts: event.ts || new Date().toISOString(),
        uid: req.auth?.uid || null,
        bookingId: event.bookingId || req.auth?.bookingId || req.auth?.linkedId || null,
        schoolId: event.schoolId || req.auth?.schoolId || null,
        receivedAt: FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();
    res.status(202).json({ ok: true, accepted: ids.length, ids });
  }),
);

export default router;
