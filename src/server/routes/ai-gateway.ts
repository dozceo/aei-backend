import { Router, Request, Response } from 'express';
import { verifyAuth, verifyAdmin } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

router.use(verifyAuth);

/**
 * AI inference proxy — keys stay server-side (GEMINI_KEYS).
 * Full key-pool logic can be ported from 02dev/functions/gateway.js incrementally.
 */
router.post('/infer', verifyAdmin, async (req: Request, res: Response) => {
  const keys = (process.env.GEMINI_KEYS || '').split(/[\s,]+/).filter(Boolean);
  if (keys.length === 0) {
    res.status(503).json({ error: 'GEMINI_KEYS not configured on backend' });
    return;
  }

  const { mode = 'query', prompt } = req.body || {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'prompt required' });
    return;
  }

  try {
    const key = keys[0];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    if (!geminiRes.ok) {
      res.status(502).json({ error: 'Gemini request failed', detail: data });
      return;
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    res.json({ mode, text, source: 'express-ai-gateway' });
  } catch (error) {
    logger.error('AI infer error', error);
    res.status(502).json({ error: (error as Error).message });
  }
});

router.post('/student-infer', async (req: Request, res: Response) => {
  const { prompt } = req.body || {};
  if (!prompt) {
    res.status(400).json({ error: 'prompt required' });
    return;
  }
  res.status(501).json({
    error: 'Student AI gateway stub — wire full rate-limited path from 02dev/functions/student-gateway.js',
    hint: 'Use POST /api/ai/infer for admin testing',
  });
});

export default router;
