"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SESSION_COOKIE_NAME = void 0;
exports.sessionCookieOptions = sessionCookieOptions;
exports.verifyRequestAuth = verifyRequestAuth;
exports.optionalAuth = optionalAuth;
exports.requireAuth = requireAuth;
exports.createSessionCookie = createSessionCookie;
exports.revokeSession = revokeSession;
const firebase_1 = require("../../lib/firebase");
const auth_context_1 = require("../../types/auth-context");
const error_handler_1 = require("./error-handler");
exports.SESSION_COOKIE_NAME = '__session';
const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;
function sessionCookieOptions() {
    const secure = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure,
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE_MS,
        path: '/',
    };
}
function extractBearerToken(req) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer '))
        return null;
    const token = header.slice(7).trim();
    return token || null;
}
function extractSessionCookie(req) {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader)
        return null;
    const match = cookieHeader
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${exports.SESSION_COOKIE_NAME}=`));
    if (!match)
        return null;
    return decodeURIComponent(match.slice(exports.SESSION_COOKIE_NAME.length + 1));
}
async function verifyRequestAuth(req) {
    const bearer = extractBearerToken(req);
    const sessionCookie = extractSessionCookie(req);
    const auth = (0, firebase_1.getFirebaseAuth)();
    if (bearer) {
        const decoded = await auth.verifyIdToken(bearer, true);
        return (0, auth_context_1.authContextFromToken)(decoded.uid, decoded);
    }
    if (sessionCookie) {
        const decoded = await auth.verifySessionCookie(sessionCookie, true);
        return (0, auth_context_1.authContextFromToken)(decoded.uid, decoded);
    }
    return null;
}
async function optionalAuth(req, _res, next) {
    try {
        req.auth = (await verifyRequestAuth(req)) || undefined;
        next();
    }
    catch (err) {
        next(err);
    }
}
async function requireAuth(req, _res, next) {
    try {
        const ctx = await verifyRequestAuth(req);
        if (!ctx) {
            throw new error_handler_1.AppError('unauthenticated', 'Authentication required.', 401);
        }
        req.auth = ctx;
        next();
    }
    catch (err) {
        next(err);
    }
}
async function createSessionCookie(idToken) {
    return (0, firebase_1.getFirebaseAuth)().createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
}
async function revokeSession(sessionCookie) {
    const decoded = await (0, firebase_1.getFirebaseAuth)().verifySessionCookie(sessionCookie);
    await (0, firebase_1.getFirebaseAuth)().revokeRefreshTokens(decoded.sub);
}
//# sourceMappingURL=auth.js.map