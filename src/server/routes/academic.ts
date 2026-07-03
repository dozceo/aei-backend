import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const attendanceSchema = z.object({
  schoolId: z.string().min(1),
  divisionId: z.string().min(1),
  date: z.string().min(1),
  records: z.array(
    z.object({
      bookingId: z.string().min(1),
      status: z.enum(['present', 'absent', 'late', 'excused']),
      note: z.string().optional(),
    }),
  ),
  idempotencyKey: z.string().optional(),
});

const publishExamSchema = z.object({
  schoolId: z.string().min(1),
  examId: z.string().min(1),
  publish: z.boolean().default(true),
});

router.post(
  '/attendance/submit',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = attendanceSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'Invalid attendance payload.', 400);
    }

    const { schoolId, divisionId, date, records } = parsed.data;
    const docId = `${schoolId}__${divisionId}__${date}`;
    const db = getFirestoreDb();

    await db.doc(`attendance_days/${docId}`).set(
      {
        schoolId,
        divisionId,
        date,
        records,
        submittedBy: req.auth!.uid,
        submittedAt: FieldValue.serverTimestamp(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );

    res.json({ ok: true, docId, count: records.length });
  }),
);

router.post(
  '/exams/publish',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = publishExamSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'schoolId and examId are required.', 400);
    }

    const { schoolId, examId, publish } = parsed.data;
    const ref = getFirestoreDb().doc(`exams/${schoolId}__${examId}`);

    const snap = await ref.get();
    if (!snap.exists) {
      throw new AppError('not-found', 'Exam not found.', 404);
    }

    await ref.set(
      {
        published: publish,
        publishedAt: publish ? FieldValue.serverTimestamp() : null,
        publishedBy: publish ? req.auth!.uid : null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );

    res.json({ ok: true, examId, published: publish });
  }),
);

export default router;
