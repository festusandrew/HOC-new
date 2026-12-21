import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { dbReady } from './config/db.js';
import { mongoSanitize } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import commerceRoutes from './routes/commerce.routes.js';
import integrationsRoutes from './routes/integrations.routes.js';

export function createApp() {
  const app = express();

  // Behind Cloudflare / Render / Railway proxies
  if (env.cloudflare.trustProxy) {
    app.set('trust proxy', 1);
  }

  // Redirect HTTP to HTTPS in production (when behind a load balancer that terminates TLS)
  if (env.isProd) {
    app.use((req, res, next) => {
      const forwardedProto = req.header('x-forwarded-proto');
      if (forwardedProto !== 'https') {
        return res.redirect(301, `https://${req.header('host')}${req.url}`);
      }
      next();
    });
  }

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        return cb(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );

  // Rate limiting (Cloudflare real IP aware)
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.headers['cf-connecting-ip'] || req.ip,
    message: { success: false, message: 'Too many requests. Please slow down and try again.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    keyGenerator: (req) => req.headers['cf-connecting-ip'] || req.ip,
    message: { success: false, message: 'Too many authentication attempts. Try again shortly.' },
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(hpp());
  app.use(mongoSanitize);
  app.use(morgan(env.isProd ? 'combined' : 'dev'));

  // Structured request logging with pino
  const logger = pino({
    level: env.nodeEnv === 'production' ? 'info' : 'debug',
  });
  app.use(pinoHttp({ logger }));

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);

  // Health & integration readiness endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'house-of-colors-api',
      environment: env.nodeEnv,
      database: dbReady() ? 'connected' : 'disconnected',
      integrations: {
        flutterwave: env.flutterwave.configured ? 'configured' : 'demo',
        brevo: env.brevo.configured ? 'configured' : 'demo',
        cloudinary: env.cloudinary.configured ? 'configured' : 'demo',
        cloudflareTurnstile: env.cloudflare.turnstileSecret ? 'configured' : 'disabled',
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api', commerceRoutes);
  app.use('/api', integrationsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
