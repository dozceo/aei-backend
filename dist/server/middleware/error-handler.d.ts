import type { NextFunction, Request, Response } from 'express';
export type ErrorCode = 'unauthenticated' | 'permission-denied' | 'resource-exhausted' | 'invalid-argument' | 'not-found' | 'conflict' | 'already-exists' | 'failed-precondition' | 'unavailable' | 'internal';
export declare class AppError extends Error {
    code: ErrorCode;
    status: number;
    details?: unknown;
    constructor(code: ErrorCode, message: string, status?: number, details?: unknown);
}
export declare function sendError(res: Response, status: number, code: ErrorCode, message: string, requestId?: string): void;
export declare function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void;
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=error-handler.d.ts.map