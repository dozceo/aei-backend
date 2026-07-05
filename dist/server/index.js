"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const app_1 = require("./app");
const logger_1 = require("../lib/logger");
dotenv_1.default.config();
const PORT = Number(process.env.PORT) || 8080;
const app = (0, app_1.createApp)();
app.listen(PORT, () => {
    logger_1.logger.info(`Sankalp backend listening on port ${PORT}`, {
        nodeEnv: process.env.NODE_ENV || 'development',
        firestoreDatabase: process.env.FIRESTORE_DATABASE_ID || 'zero2dev',
    });
});
//# sourceMappingURL=index.js.map