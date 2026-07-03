import { Router } from 'express';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sankalp-backend',
    version: process.env.API_VERSION || '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

export default router;
