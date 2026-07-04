import { Router } from 'express';
import { DEFAULT_SCHOOL } from '../../lib/claims';
import { getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const schoolId = (req.query.schoolId as string) || req.auth!.schoolId || DEFAULT_SCHOOL;
    const divisionId = req.query.divisionId as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const cursor = req.query.cursor as string | undefined;

    if (!schoolId) {
      throw new AppError('invalid-argument', 'schoolId is required.', 400);
    }

    let query = getFirestoreDb()
      .collection('participants')
      .where('schoolId', '==', schoolId)
      .limit(limit);

    if (divisionId) {
      query = getFirestoreDb()
        .collection('participants')
        .where('schoolId', '==', schoolId)
        .where('divisionId', '==', divisionId)
        .limit(limit);
    }

    if (cursor) {
      const cursorDoc = await getFirestoreDb().doc(`participants/${cursor}`).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    const snap = await query.get();
    const data = snap.docs.map((d) => ({ id: d.id, bookingId: d.id, ...d.data() }));
    const nextCursor = snap.docs.length === limit ? snap.docs[snap.docs.length - 1].id : null;

    res.json({ ok: true, data, nextCursor });
  }),
);

router.post(
  '/:id/loop/step',
  requireAuth,
  asyncHandler(async (req, res) => {
    const studentId = req.params.id;
    const { step, index } = req.body as { step?: string; index?: number };
    const today = new Date().toISOString().slice(0, 10);

    const ref = getFirestoreDb().doc(`participants/${studentId}`);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new AppError('not-found', 'Student not found.', 404);
    }

    await ref.set(
      {
        loopProgress: {
          step: step ?? 'unknown',
          index: typeof index === 'number' ? index : 0,
          updatedAt: new Date().toISOString(),
        },
        [`loopAttendance.${today}`]: true,
      },
      { merge: true },
    );

    res.json({ ok: true, studentId, step, index });
  }),
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const snap = await getFirestoreDb().doc(`participants/${req.params.id}`).get();
    if (!snap.exists) {
      throw new AppError('not-found', 'Student not found.', 404);
    }

    const data = snap.data()!;
    const schoolId = req.auth!.schoolId;
    if (schoolId && data.schoolId && data.schoolId !== schoolId) {
      throw new AppError('permission-denied', 'Cross-school access denied.', 403);
    }

    res.json({ ok: true, student: { id: snap.id, bookingId: snap.id, ...data } });
  }),
);

export default router;
