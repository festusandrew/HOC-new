import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { badRequest, conflict, notFound, unauthorized } from '../utils/errors.js';
import {
  clearRefreshCookie,
  hashToken,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { requireAuth, validate, verifyTurnstile } from '../middleware/auth.js';
import { sendPasswordResetEmail, sendWelcomeEmail } from '../services/brevo.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().max(30).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

async function issueTokens(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  user.refreshTokens = [...(user.refreshTokens || []).slice(-4), { tokenHash, createdAt: new Date() }];
  user.lastLoginAt = new Date();
  await user.save();

  setRefreshCookie(res, refreshToken);
  return { accessToken, refreshToken };
}

router.post(
  '/register',
  verifyTurnstile,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;
    const normalized = email.toLowerCase();
    const existing = await User.findOne({ email: normalized });
    if (existing) throw conflict('An account with that email already exists.');

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email: normalized, passwordHash, phone, role: 'customer' });
    const { accessToken } = await issueTokens(user, res);

    sendWelcomeEmail(user).catch((e) => console.warn('[Brevo] welcome failed:', e.message));
    return created(res, { user, accessToken }, 'Account created.');
  })
);

router.post(
  '/login',
  verifyTurnstile,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +refreshTokens');
    if (!user) throw unauthorized('Invalid email or password.');

    const valid = await user.comparePassword(password);
    if (!valid) throw unauthorized('Invalid email or password.');

    const { accessToken } = await issueTokens(user, res);
    return ok(res, { user, accessToken }, 'Signed in.');
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.hoc_refresh || req.body?.refreshToken;
    if (!raw) throw unauthorized('No refresh token provided.');

    let payload;
    try {
      payload = verifyRefreshToken(raw);
    } catch {
      clearRefreshCookie(res);
      throw unauthorized('Refresh token expired.');
    }

    const tokenHash = hashToken(raw);
    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (!user || !user.refreshTokens?.some((t) => t.tokenHash === tokenHash)) {
      clearRefreshCookie(res);
      throw unauthorized('Session revoked.');
    }

    // Rotate refresh token
    user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== tokenHash);
    const { accessToken } = await issueTokens(user, res);
    return ok(res, { user, accessToken }, 'Session refreshed.');
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.hoc_refresh || req.body?.refreshToken;
    if (raw) {
      try {
        const payload = verifyRefreshToken(raw);
        const tokenHash = hashToken(raw);
        await User.updateOne({ _id: payload.sub }, { $pull: { refreshTokens: { tokenHash } } });
      } catch {
        // Ignore invalid token on logout
      }
    }
    clearRefreshCookie(res);
    return ok(res, null, 'Signed out.');
  })
);

router.post(
  '/forgot-password',
  verifyTurnstile,
  validate(forgotSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select(
      '+resetPasswordTokenHash +resetPasswordExpiresAt'
    );
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordTokenHash = hashToken(rawToken);
      user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      sendPasswordResetEmail(user, rawToken).catch((e) => console.warn('[Brevo] reset failed:', e.message));
    }
    return ok(res, null, 'If an account exists for that email, a reset link has been sent.');
  })
);

router.post(
  '/reset-password',
  validate(resetSchema),
  asyncHandler(async (req, res) => {
    const tokenHash = hashToken(req.body.token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt +refreshTokens');
    if (!user) throw badRequest('Reset link is invalid or expired.');

    user.passwordHash = await User.hashPassword(req.body.password);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    user.refreshTokens = [];
    await user.save();
    return ok(res, null, 'Password updated. You can now sign in.');
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    return ok(res, { user: req.user });
  })
);

export default router;
