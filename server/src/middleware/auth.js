import { env } from '../config/env.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { User } from '../models/index.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return next(unauthorized());

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return next(unauthorized('Account no longer exists.'));

    req.user = user;
    next();
  } catch {
    next(unauthorized('Invalid or expired session token.'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return next();
    const payload = verifyAccessToken(token);
    req.user = await User.findById(payload.sub);
  } catch {
    req.user = null;
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden('You do not have permission to perform this action.'));
    next();
  };
}

/**
 * Cloudflare Turnstile server-side verification middleware (active only when secret is configured).
 */
export async function verifyTurnstile(req, _res, next) {
  if (!env.cloudflare.turnstileSecret) return next();
  const token = req.body?.turnstileToken || req.headers['cf-turnstile-response'];
  if (!token) return next(forbidden('Bot verification token missing.'));
  try {
    const ip = req.headers['cf-connecting-ip'] || req.ip;
    const form = new URLSearchParams({
      secret: env.cloudflare.turnstileSecret,
      response: token,
      remoteip: ip || '',
    });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!data.success) return next(forbidden('Bot verification failed.'));
    next();
  } catch {
    next(forbidden('Unable to verify request security token.'));
  }
}

/**
 * Strip MongoDB operator keys (`$` and `.`) from req.body/query/params to prevent NoSQL injection.
 */
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object') {
      sanitizeObject(obj[key]);
    }
  }
  return obj;
}

export function mongoSanitize(req, _res, next) {
  sanitizeObject(req.body);
  sanitizeObject(req.query);
  sanitizeObject(req.params);
  next();
}

/**
 * Zod request body validation wrapper.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Please check the submitted fields.',
      details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      isOperational: true,
    });
  }
  req[source] = result.data;
  next();
};
