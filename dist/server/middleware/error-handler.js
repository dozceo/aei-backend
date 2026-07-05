"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.sendError = sendError;
exports.errorHandler = errorHandler;
exports.asyncHandler = asyncHandler;
class AppError extends Error {
    constructor(code, message, status = 400, details) {
        super(message);
        this.code = code;
        this.status = status;
        this.details = details;
        this.name = 'AppError';
    }
}
exports.AppError = AppError;
function sendError(res, status, code, message, requestId) {
    res.status(status).json({
        error: true,
        code,
        message,
        ...(requestId ? { requestId } : {}),
    });
}
function errorHandler(err, req, res, _next) {
    const requestId = req.requestId;
    if (err instanceof AppError) {
        sendError(res, err.status, err.code, err.message, requestId);
        return;
    }
    const firebaseCode = err?.code;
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
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=error-handler.js.map