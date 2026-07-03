import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import routes from './routes';
import { requestLogger } from './middleware/request-logger';
import { errorHandler } from './middleware/error-handler';

dotenv.config();

function parseCorsOrigins(): string[] | boolean {
  const raw = process.env.CORS_ORIGIN || 'http://localhost:3000';
  if (raw === '*') return true;
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: parseCorsOrigins(),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: Number(process.env.RATE_LIMIT_MAX) || 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(requestLogger);

  app.use(routes);

  app.use((_req, res) => {
    res.status(404).json({
      error: true,
      code: 'not-found',
      message: 'Route not found.',
    });
  });

  app.use(errorHandler);

  return app;
}
