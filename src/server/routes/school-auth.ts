import { Router, Request, Response } from 'express';
import { auth, db } from '../../lib/firebase';
import { verifyAuth } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();
const lc = (s: unknown) => String(s || '').trim().toLowerCase();

function buildStudentClaims(bookingId: string, data: Record<string, unknown>) {
  return {
    role: 'student',
    roles: ['STUDENT', 'student'],
    schoolId: data.schoolId || 'zero2dev',
    linkedId: bookingId,
    claimsVersion: Date.now(),
  };
}

function buildParentClaims(bookingIds: string[], data: Record<string, unknown>) {
  return {
    role: 'parent',
    roles: ['PARENT', 'parent'],
    schoolId: data.schoolId || 'zero2dev',
    childIds: bookingIds,
    claimsVersion: Date.now(),
  };
}

async function setIfChanged(uid: string, claims: Record<string, unknown>) {
  const user = await auth.getUser(uid);
  const existing = (user.customClaims || {}) as Record<string, unknown>;
  if (existing.claimsVersion === claims.claimsVersion && existing.role === claims.role) {
    return false;
  }
  await auth.setCustomUserClaims(uid, claims);
  return true;
}

router.use(verifyAuth);

router.post('/provision', async (req: Request, res: Response) => {
  try {
    const uid = req.user?.uid;
    const email = lc(req.user?.email);
    if (!uid || !email) {
      res.status(401).json({ error: 'Sign in required' });
      return;
    }

    const asStudent = await db.collection('participants').where('email', '==', email).limit(1).get();
    if (!asStudent.empty) {
      const doc = asStudent.docs[0];
      const claims = buildStudentClaims(doc.id, doc.data() as Record<string, unknown>);
      await auth.setCustomUserClaims(uid, claims);
      res.json({ provisioned: true, role: 'STUDENT', schoolId: claims.schoolId, bookingId: doc.id });
      return;
    }

    const asParent = await db.collection('participants').where('parentEmails', 'array-contains', email).get();
    if (!asParent.empty) {
      const bookingIds = asParent.docs.map((d) => d.id);
      const schoolId = (asParent.docs[0].data().schoolId as string) || 'zero2dev';
      const claims = buildParentClaims(bookingIds, { schoolId });
      await auth.setCustomUserClaims(uid, claims);
      res.json({ provisioned: true, role: 'PARENT', schoolId, childIds: bookingIds });
      return;
    }

    res.status(404).json({ error: 'No participant record linked to this email' });
  } catch (error) {
    logger.error('provision error', error);
    res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/refresh-claims', async (req: Request, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      res.status(401).json({ error: 'Sign in required' });
      return;
    }
    const user = await auth.getUser(uid);
    res.json({ claims: user.customClaims || {} });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

export default router;
