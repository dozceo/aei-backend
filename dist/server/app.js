"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = __importDefault(require("./routes"));
const request_logger_1 = require("./middleware/request-logger");
const error_handler_1 = require("./middleware/error-handler");
dotenv_1.default.config();
function parseCorsOrigins() {
    const raw = process.env.CORS_ORIGIN || 'http://localhost:3000';
    if (raw === '*')
        return true;
    return raw
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
}
function createApp() {
    const app = (0, express_1.default)();
    app.set('trust proxy', 1);
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin: parseCorsOrigins(),
        credentials: true,
    }));
    app.use((0, compression_1.default)());
    app.use(express_1.default.json({ limit: '1mb' }));
    app.use((0, express_rate_limit_1.default)({
        windowMs: 60 * 1000,
        max: Number(process.env.RATE_LIMIT_MAX) || 300,
        standardHeaders: true,
        legacyHeaders: false,
    }));
    app.use(request_logger_1.requestLogger);
    app.use(routes_1.default);
    app.use((_req, res) => {
        res.status(404).json({
            error: true,
            code: 'not-found',
            message: 'Route not found.',
        });
    });
    app.use(error_handler_1.errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map