import type { NextFunction, Request, Response } from 'express';
export declare const SESSION_COOKIE_NAME = "__session";
export declare function sessionCookieOptions(): {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
};
export declare function verifyRequestAuth(req: Request): Promise<import("../../types/auth-context").AuthContext>;
export declare function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void>;
export declare function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void>;
export declare function createSessionCookie(idToken: string): Promise<string>;
export declare function revokeSession(sessionCookie: string): Promise<void>;
//# sourceMappingURL=auth.d.ts.map