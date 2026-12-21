import mongoose from 'mongoose';
import pino from 'pino';
import { env } from './env.js';

const logger = pino({ level: env.nodeEnv === 'production' ? 'info' : 'debug' });

let isConnected = false;

export async function connectDB() {
  if (!env.mongoUri) {
    logger.warn('[DB] MONGODB_URI is not set. API will report database disconnected in /api/health.');
    return false;
  }
  if (isConnected) return true;

  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 20,
    });
    isConnected = true;
    logger.info(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      logger.warn('[DB] MongoDB disconnected.');
    });
    return true;
  } catch (err) {
    logger.error('[DB] Connection failed:', err.message);
    return false;
  }
}

export async function disconnectDB() {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

export const dbReady = () => mongoose.connection.readyState === 1;