import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';
import { logger } from '../../lib/logger';

const router = Router();

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || '').replace(/\/$/, '');

const predictSchema = z.object({
  studentId: z.string().optional(),
  bookingId: z.string().optional(),
  features: z.array(z.number()).optional(),
  featureVector: z.array(z.number()).optional(),
}).passthrough();

async function proxyToMl(path: string, init?: RequestInit) {
  if (!ML_SERVICE_URL) {
    throw new AppError('unavailable', 'ML_SERVICE_URL is not configured.', 503);
  }

  const url = `${ML_SERVICE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  return { status: response.status, body };
}

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    if (!ML_SERVICE_URL) {
      res.json({ ok: false, configured: false, message: 'ML_SERVICE_URL not set' });
      return;
    }

    try {
      const { status, body } = await proxyToMl('/api/health', { method: 'GET' });
      res.status(status).json(body);
    } catch (err) {
      logger.warn('ml-proxy health check failed', { err: String(err) });
      res.status(503).json({ ok: false, error: 'ML service unreachable' });
    }
  }),
);

router.post(
  '/predict',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = predictSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'Invalid predict payload.', 400);
    }

    const payload = {
      ...parsed.data,
      studentId: parsed.data.studentId || parsed.data.bookingId || req.auth?.bookingId || req.auth?.linkedId,
    };

    const { status, body } = await proxyToMl('/api/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    res.status(status).json(body);
  }),
);

export default router;
