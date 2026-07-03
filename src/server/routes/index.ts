import { Router } from 'express';
import healthRouter from './health';
import authRouter from './auth';
import schoolAuthRouter from './school-auth';
import aiRouter from './ai';
import aiGatewayRouter from './ai-gateway';
import mlProxyRouter from './ml-proxy';
import academicRouter from './academic';
import cohortRouter from './cohort';
import interventionsRouter from './interventions';
import notificationsRouter from './notifications';
import studentsRouter from './students';
import trackingRouter from './tracking';

const router = Router();

router.use(healthRouter);
router.use('/api/health', healthRouter);

router.use('/api/auth', authRouter);
router.use('/api/school-auth', schoolAuthRouter);
router.use('/api/ai', aiRouter);
router.use('/api/ai-gateway', aiGatewayRouter);
router.use('/api/ml-proxy', mlProxyRouter);
router.use('/api/academic', academicRouter);
router.use('/api/cohort', cohortRouter);
router.use('/api/interventions', interventionsRouter);
router.use('/api/notifications', notificationsRouter);
router.use('/api/students', studentsRouter);
router.use('/api/tracking', trackingRouter);

export default router;
