import type { NextFunction, Request, Response } from 'express';

export type ErrorCode =
  | 'unauthenticated'
  | 'permission-denied'
  | 'resource-exhausted'
  | 'invalid-argument'
  | 'not-found'
  | 'conflict'
  | 'already-exists'
  | 'failed-precondition'
  | 'unavailable'
  | 'internal';

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  requestId?: string,
) {
  res.status(status).json({
    error: true,
    code,
    message,
    ...(requestId ? { requestId } : {}),
  });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    sendError(res, err.status, err.code, err.message, requestId);
    return;
  }

  const firebaseCode = (err as { code?: string })?.code;
  if (firebaseCode === 'auth/id-token-expired') {
    sendError(res, 401, 'unauthenticated', 'Session expired. Sign in again.', requestId);
    return;
  }
  if (firebaseCode === 'auth/argument-error' || firebaseCode === 'auth/invalid-id-token') {
    sendError(res, 401, 'unauthenticated', 'Invalid authentication token.', requestId);
    return;
  }

  console.error(JSON.stringify({ ts: new Date().toISOString(), level: 'error', err, requestId }));
  sendError(res, 500, 'internal', 'An unexpected error occurred.', requestId);
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
