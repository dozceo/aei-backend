import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const publishSchema = z.object({
  schoolId: z.string().min(1),
  subjectId: z.string().min(1),
  divisionId: z.string().optional(),
  force: z.boolean().optional(),
});

router.post(
  '/publish',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = publishSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'schoolId and subjectId are required.', 400);
    }

    const { schoolId, subjectId, divisionId, force } = parsed.data;
    const jobRef = getFirestoreDb().collection('cohort_jobs').doc();

    await jobRef.set({
      schoolId,
      subjectId,
      divisionId: divisionId || null,
      force: !!force,
      status: 'queued',
      createdBy: req.auth!.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: new Date().toISOString(),
    });

    res.status(202).json({ ok: true, jobId: jobRef.id, status: 'queued' });
  }),
);

export default router;
