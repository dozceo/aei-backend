import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';
import { callGemini } from './ai-shared';

const router = Router();

const agentInferSchema = z.object({
  mode: z.string().default('query_solve'),
  prompt: z.string().min(1),
  subject: z.string().optional(),
  session: z.string().optional(),
  topic: z.string().optional(),
});

router.post(
  '/agent-infer',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = agentInferSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('invalid-argument', 'prompt is required.', 400);
    }

    const { mode, prompt, subject, session, topic } = parsed.data;
    const enriched = [subject, session, topic].filter(Boolean).length
      ? `[subject=${subject || ''} session=${session || ''} topic=${topic || ''}]\n${prompt}`
      : prompt;

    const result = await callGemini(enriched, mode);
    res.json(result);
  }),
);

export default router;
