import { Router, Request, Response } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../lib/firebase';
import { verifyAuth, requireRole } from '../middleware/auth';

const router = Router();

router.use(verifyAuth);
router.use(requireRole('ADMIN', 'admin', 'TEACHER', 'teacher', 'school-admin'));

router.post('/attendance/submit', async (req: Request, res: Response) => {
  const { registerId, presentIds = [], absentIds = [] } = req.body || {};
  if (!registerId) {
    res.status(400).json({ error: 'registerId required' });
    return;
  }
  await db.doc(`attendance_days/${registerId}`).set(
    {
      presentIds,
      absentIds,
      status: 'submitted',
      submittedAt: FieldValue.serverTimestamp(),
      submittedBy: req.user?.uid,
    },
    { merge: true },
  );
  res.json({ ok: true, registerId });
});

router.post('/attendance/lock', async (req: Request, res: Response) => {
  const { registerId } = req.body || {};
  if (!registerId) {
    res.status(400).json({ error: 'registerId required' });
    return;
  }
  await db.doc(`attendance_days/${registerId}`).set(
    { status: 'locked', lockedAt: FieldValue.serverTimestamp(), lockedBy: req.user?.uid },
    { merge: true },
  );
  res.json({ ok: true, registerId, status: 'locked' });
});

router.post('/exams/publish', async (req: Request, res: Response) => {
  const { examId } = req.body || {};
  if (!examId) {
    res.status(400).json({ error: 'examId required' });
    return;
  }
  await db.doc(`exams/${examId}`).set(
    { status: 'published', publishedAt: FieldValue.serverTimestamp(), publishedBy: req.user?.uid },
    { merge: true },
  );
  res.json({ ok: true, examId, status: 'published' });
});

export default router;
