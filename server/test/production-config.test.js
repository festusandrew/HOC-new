import assert from 'node:assert/strict';
import test from 'node:test';
import { getProductionConfigErrors } from '../src/config/env.js';

const validProductionConfig = {
  MONGODB_URI: 'mongodb+srv://database.example/house-of-colors',
  JWT_ACCESS_SECRET: 'a'.repeat(48),
  JWT_REFRESH_SECRET: 'b'.repeat(48),
  FLW_SECRET_KEY: 'FLWSECK-live-placeholder',
  FLW_SECRET_HASH: 'webhook-secret-placeholder',
  BREVO_API_KEY: 'brevo-placeholder',
  CLOUDINARY_CLOUD_NAME: 'cloud-placeholder',
  CLOUDINARY_API_KEY: 'cloudinary-placeholder',
  CLOUDINARY_API_SECRET: 'cloudinary-secret-placeholder',
  CLIENT_URL: 'https://store.example',
  ADMIN_EMAIL: 'admin@store.example',
  ADMIN_PASSWORD: 'admin-password-placeholder-that-is-long-enough',
};

test('accepts a complete live production configuration', () => {
  assert.deepEqual(getProductionConfigErrors(validProductionConfig), []);
});

test('rejects missing credentials, weak JWT secrets, and test payment keys', () => {
  const config = {
    ...validProductionConfig,
    MONGODB_URI: '',
    JWT_ACCESS_SECRET: 'short',
    FLW_SECRET_KEY: 'FLWSECK_TEST-placeholder',
    ADMIN_PASSWORD: 'ChangeMe123!',
  };
  const errors = getProductionConfigErrors(config);

  assert.ok(errors.includes('MONGODB_URI is required'));
  assert.ok(errors.includes('JWT_ACCESS_SECRET must be at least 32 characters'));
  assert.ok(errors.includes('FLW_SECRET_KEY must use a live Flutterwave key in production'));
  assert.ok(errors.includes('ADMIN_PASSWORD must be at least 16 characters'));
});

test('rejects insecure or malformed production CORS origins', () => {
  const errors = getProductionConfigErrors({
    ...validProductionConfig,
    CORS_ORIGINS: 'https://store.example/path,http://localhost:3000',
  });

  assert.ok(errors.includes('CORS origin "https://store.example/path" must be an HTTPS origin without a path'));
  assert.ok(errors.includes('CORS origin "http://localhost:3000" must be an HTTPS origin without a path'));
});
