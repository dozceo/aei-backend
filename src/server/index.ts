import dotenv from 'dotenv';
import { createApp } from './app';
import { logger } from '../lib/logger';

dotenv.config();

const PORT = Number(process.env.PORT) || 8080;

const app = createApp();

app.listen(PORT, () => {
  logger.info(`Sankalp backend listening on port ${PORT}`, {
    nodeEnv: process.env.NODE_ENV || 'development',
    firestoreDatabase: process.env.FIRESTORE_DATABASE_ID || 'zero2dev',
  });
});
