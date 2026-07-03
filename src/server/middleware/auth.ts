import type { NextFunction, Request, Response } from 'express';
import { getFirebaseAuth } from '../../lib/firebase';
import { authContextFromToken } from '../../types/auth-context';
import { AppError } from './error-handler';

export const SESSION_COOKIE_NAME = '__session';
const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

export function sessionCookieOptions() {
  const secure = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function extractSessionCookie(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
}

export async function verifyRequestAuth(req: Request) {
  const bearer = extractBearerToken(req);
  const sessionCookie = extractSessionCookie(req);
  const auth = getFirebaseAuth();

  if (bearer) {
    const decoded = await auth.verifyIdToken(bearer, true);
    return authContextFromToken(decoded.uid, decoded as Record<string, unknown>);
  }

  if (sessionCookie) {
    const decoded = await auth.verifySessionCookie(sessionCookie, true);
    return authContextFromToken(decoded.uid, decoded as Record<string, unknown>);
  }

  return null;
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    req.auth = (await verifyRequestAuth(req)) || undefined;
    next();
  } catch (err) {
    next(err);
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const ctx = await verifyRequestAuth(req);
    if (!ctx) {
      throw new AppError('unauthenticated', 'Authentication required.', 401);
    }
    req.auth = ctx;
    next();
  } catch (err) {
    next(err);
  }
}

export async function createSessionCookie(idToken: string): Promise<string> {
  return getFirebaseAuth().createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
}

export async function revokeSession(sessionCookie: string): Promise<void> {
  const decoded = await getFirebaseAuth().verifySessionCookie(sessionCookie);
  await getFirebaseAuth().revokeRefreshTokens(decoded.sub);
}
