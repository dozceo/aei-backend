import { Router, Request, Response } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../lib/firebase';
import { verifyAuth, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

router.use(verifyAuth);

/**
 * Enqueue cohort publish for Early Warning System.
 * Uses subjectId (not subject label) for session doc keys — fixes 02dev handoff bug.
 */
router.post('/publish', requireRole('ADMIN', 'admin', 'TEACHER', 'teacher', 'school-admin'), async (req: Request, res: Response) => {
  try {
    const { schoolId, classId, subjectId } = req.body || {};
    if (!schoolId || !classId || !subjectId) {
      res.status(400).json({ error: 'schoolId, classId, and subjectId required' });
      return;
    }

    const jobRef = db.collection('cohort_jobs').doc();
    await jobRef.set({
      schoolId,
      classId,
      subjectId,
      sessionKey: subjectId,
      status: 'queued',
      createdAt: FieldValue.serverTimestamp(),
      createdBy: req.user?.uid,
    });

    res.status(202).json({
      jobId: jobRef.id,
      message: 'Cohort publish queued. Worker processes teacher_cohort/{classId}/sessions/{subjectId}.',
    });
  } catch (error) {
    logger.error('cohort publish error', error);
    res.status(500).json({ error: (error as Error).message });
  }
});

export default router;
