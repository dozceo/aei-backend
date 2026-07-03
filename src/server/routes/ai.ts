import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';
import { callGemini } from './ai-shared';

const router = Router();

const inferSchema = z.object({
  mode: z.string().default('query_solve'),
  prompt: z.string().min(1),
  bookingId: z.string().optional(),
  subject: z.string().optional(),
  schema: z.record(z.unknown()).optional(),
});

router.post(
  '/infer',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = inferSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'mode and prompt are required.', 400);
    }

    const { mode, prompt } = parsed.data;
    const result = await callGemini(prompt, mode);
    res.json(result);
  }),
);

export default router;
