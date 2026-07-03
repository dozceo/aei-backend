import { Router } from 'express';
import { z } from 'zod';
import { getFirebaseAuth } from '../../lib/firebase';
import { publicAuthContext } from '../../types/auth-context';
import {
  createSessionCookie,
  requireAuth,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const sessionBodySchema = z.object({
  idToken: z.string().min(1),
});

function readSessionCookie(req: { headers: { cookie?: string } }): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
}

router.post(
  '/session',
  asyncHandler(async (req, res) => {
    const parsed = sessionBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'idToken is required.', 400);
    }

    const decoded = await getFirebaseAuth().verifyIdToken(parsed.data.idToken, true);
    const sessionCookie = await createSessionCookie(parsed.data.idToken);
    res.cookie(SESSION_COOKIE_NAME, sessionCookie, sessionCookieOptions());

    const ctx = publicAuthContext({
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role as string | undefined,
      schoolId: decoded.schoolId as string | undefined,
      schools: decoded.schools as Record<string, string> | undefined,
      linkedId: decoded.linkedId as string | undefined,
      bookingId: decoded.role === 'student' ? (decoded.linkedId as string | undefined) : undefined,
      childBookingIds: decoded.childBookingIds as string[] | undefined,
      claimsVersion: decoded.claimsVersion as number | undefined,
    });

    res.json({ ok: true, user: ctx });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const sessionCookie = readSessionCookie(req);
    if (sessionCookie) {
      try {
        const decoded = await getFirebaseAuth().verifySessionCookie(sessionCookie);
        await getFirebaseAuth().revokeRefreshTokens(decoded.sub);
      } catch {
        // ignore invalid/expired cookie on logout
      }
    }
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ ok: true, user: publicAuthContext(req.auth!) });
  }),
);

export default router;
