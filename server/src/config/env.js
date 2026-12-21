import dotenv from 'dotenv';

dotenv.config();

const parseList = (value, fallback = []) =>
  value
    ? value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : fallback;

export function getProductionConfigErrors(source = process.env) {
  const required = [
    'MONGODB_URI',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'FLW_SECRET_KEY',
    'FLW_SECRET_HASH',
    'BREVO_API_KEY',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'CLIENT_URL',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD',
  ];
  const errors = required.filter((key) => !source[key]?.trim()).map((key) => `${key} is required`);

  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (source[key] && source[key].length < 32) errors.push(`${key} must be at least 32 characters`);
  }
  if (source.JWT_ACCESS_SECRET && source.JWT_ACCESS_SECRET === source.JWT_REFRESH_SECRET) {
    errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
  if (source.CLIENT_URL && !source.CLIENT_URL.startsWith('https://')) {
    errors.push('CLIENT_URL must use HTTPS in production');
  }
  if (source.FLW_SECRET_KEY?.includes('_TEST-')) {
    errors.push('FLW_SECRET_KEY must use a live Flutterwave key in production');
  }
  if (source.ADMIN_PASSWORD && source.ADMIN_PASSWORD.length < 16) {
    errors.push('ADMIN_PASSWORD must be at least 16 characters');
  }
  for (const origin of parseList(source.CORS_ORIGINS, source.CLIENT_URL ? [source.CLIENT_URL] : [])) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || parsed.origin !== origin) {
        errors.push(`CORS origin "${origin}" must be an HTTPS origin without a path`);
      }
    } catch {
      errors.push(`CORS origin "${origin}" must be a valid HTTPS origin`);
    }
  }

  return errors;
}

const clientUrl = process.env.CLIENT_URL || 'http://localhost:8443';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientUrl,
  corsOrigins: parseList(process.env.CORS_ORIGINS, [clientUrl]),

  mongoUri: process.env.MONGODB_URI || '',

  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-only-access-secret-change-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-only-refresh-secret-change-in-production',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '30d',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,

  flutterwave: {
    publicKey: process.env.FLW_PUBLIC_KEY || '',
    secretKey: process.env.FLW_SECRET_KEY || '',
    secretHash: process.env.FLW_SECRET_HASH || '',
    baseUrl: process.env.FLW_BASE_URL || 'https://api.flutterwave.com/v3',
    callbackUrl: process.env.FLW_CALLBACK_URL || 'http://localhost:8443/#payment-callback',
    configured: Boolean(process.env.FLW_SECRET_KEY),
  },

  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderEmail: process.env.BREVO_SENDER_EMAIL || 'hello@houseofcolors.ng',
    senderName: process.env.BREVO_SENDER_NAME || 'House of Colors',
    newsletterListId: process.env.BREVO_NEWSLETTER_LIST_ID ? Number(process.env.BREVO_NEWSLETTER_LIST_ID) : null,
    adminNotifyEmail: process.env.BREVO_ADMIN_NOTIFY_EMAIL || 'orders@houseofcolors.ng',
    configured: Boolean(process.env.BREVO_API_KEY),
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'house-of-colors',
    configured: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
    ),
  },

  cloudflare: {
    turnstileSecret: process.env.CLOUDFLARE_TURNSTILE_SECRET || '',
    trustProxy: process.env.CLOUDFLARE_TRUST_PROXY !== 'false',
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@houseofcolors.ng',
    password: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
    name: process.env.ADMIN_NAME || 'House of Colors Admin',
  },
};
