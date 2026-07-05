"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = requestLogger;
const crypto_1 = require("crypto");
const logger_1 = require("../../lib/logger");
function requestLogger(req, res, next) {
    const requestId = req.headers['x-request-id'] || (0, crypto_1.randomUUID)();
    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);
    const start = Date.now();
    res.on('finish', () => {
        logger_1.logger.info('request', {
            requestId,
            method: req.method,
            path: req.originalUrl,
            status: res.statusCode,
            durationMs: Date.now() - start,
        });
    });
    next();
}
//# sourceMappingURL=request-logger.js.map