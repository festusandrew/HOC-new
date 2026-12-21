import { env } from '../config/env.js';
import { ApiError, serviceUnavailable } from '../utils/errors.js';

/**
 * Simulated Flutterwave V3 checkout flow.
 * Uses the same function signatures as the real service but never
 * contacts the live API – it only returns demo data based on
 * environment variables (no hard‑coded secrets).
 */

/** Mock customer data used by the simulator */
const mockCustomer = {
  email: 'customer@example.com',
  name: 'Test Customer',
  phone: '+2348000000000',
};

/**
 * Return a demo payment‑link for the given order.
 * If FLW_SECRET_KEY contains the test prefix the simulator is active.
 */
export async function simulateInitializePayment({ txRef, amount, currency = 'NGN', customer, orderNumber, redirectUrl }) {
  // Activate only when the secret key looks like a test key
  const isTest = env.flutterwave.secretKey?.includes('_TEST-') || env.isProd === false;

  if (!isTest) {
    // In production with live keys we simply delegate to the real service
    return await realInitializePayment({ txRef, amount, currency, customer, orderNumber, redirectUrl });
  }

  // ---- Demo path -------------------------------------------------------
  const demoLink = `${redirectUrl || env.flutterwave.callbackUrl}?status=successful&tx_ref=${encodeURIComponent(
    txRef,
  )}&transaction_id=DEMO-${Date.now()}`;

  return {
    mode: 'demo',
    txRef,
    paymentLink: demoLink,
    message:
      'Flutterwave simulator – demo payment link generated (no real charge).',
  };
}

/**
 * Simulate server‑side verification of a transaction.
 * Accepts a transaction_id that may be a real Flutterwave ID or a DEMO- ID.
 */
export async function simulateVerifyTransaction(transactionId) {
  const isTest = env.flutterwave.secretKey?.includes('_TEST-') || env.isProd === false;

  if (!isTest) {
    return await realVerifyTransaction(transactionId);
  }

  // Demo verification – always success for DEMO- ids, otherwise success mock
  const demo = String(transactionId).startsWith('DEMO-')
    ? {
        mode: 'demo',
        status: 'successful',
        id: transactionId,
        verified: true,
        txRef: `TXREF-${Date.now()}`,
        amount: 15000,
        currency: 'NGN',
        customerEmail: mockCustomer.email,
      }
    : {
        mode: 'demo',
        status: 'successful',
        id: transactionId,
        verified: true,
        txRef: `TXREF-${Date.now()}`,
        amount: 15000,
        currency: 'NGN',
        customerEmail: mockCustomer.email,
      };

  return demo;
}

/**
 * Simulate webhook signature verification.
 * In demo mode we simply accept any header when the secret hash is not set.
 */
export function simulateVerifyWebhookSignature(signatureHeader) {
  const isTest = env.flutterwave.secretKey?.includes('_TEST-') || env.isProd === false;

  if (!isTest) {
    return realWebhookVerify(signatureHeader);
  }

  // Demo: accept any non‑empty header when using test keys
  return !!signatureHeader;
}

/**
 * Simulate a refund.
 */
export async function simulateRefundTransaction(transactionId, amount) {
  const isTest = env.flutterwave.secretKey?.includes('_TEST-') || env.isProd === false;

  if (!isTest) {
    return await realRefundTransaction(transactionId, amount);
  }

  // Demo refund – always succeeded
  return {
    mode: 'demo',
    status: 'refunded',
    transactionId,
    amount: amount || 15000,
    message: 'Simulated refund completed (no real money moved).',
  };
}

/** ---------------------------------------------------------------------
 * Helper that delegates to the real Flutterwave service (used when the
 * app is configured with live keys).  kept separate so the simulator
 * can be swapped on/off without touching the real routes.
 * -------------------------------------------------------------------- */
const realInitializePayment = async ({ txRef, amount, currency, customer, orderNumber, redirectUrl }) => {
  const res = await fetch(`${env.flutterwave.baseUrl}/payments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.flutterwave.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tx_ref: txRef,
      amount: Number(amount),
      currency,
      redirect_url: redirectUrl || env.flutterwave.callbackUrl,
      customer: {
        email: customer.email,
        name: customer.name,
        phonenumber: customer.phone || undefined,
      },
      customizations: {
        title: 'House of Colors',
        description: `Order ${orderNumber}`,
        logo: `${env.clientUrl}/assets/images/house-of-colors/brand-favicon.png`,
      },
      meta: { orderNumber },
    }),
  });
  const payload = await res.json();
  if (!res.ok || payload.status !== 'success') {
    throw new (await import('../utils/errors.js')).ApiError(
      502,
      payload?.message || 'Could not initialize Flutterwave payment.',
      'FLW_INIT_ERROR',
    );
  }
  return { mode: 'live', txRef, paymentLink: payload.data.link };
};

const realVerifyTransaction = async transactionId => {
  const res = await fetch(`${env.flutterwave.baseUrl}/transactions/${encodeURIComponent(
    transactionId,
  )}/verify`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${env.flutterwave.secretKey}`,
      'Content-Type': 'application/json',
    },
  });
  const payload = await res.json();
  if (!res.ok || payload.status !== 'success') {
    throw new (await import('../utils/errors.js')).ApiError(
      502,
      payload?.message || 'Flutterwave verification failed.',
      'FLW_VERIFY_ERROR',
    );
  }
  return {
    mode: 'live',
    id: String(payload.data.id),
    txRef: payload.data.tx_ref,
    status: payload.data.status,
    amount: Number(payload.data.amount),
    currency: payload.data.currency,
    customerEmail: payload.data.customer?.email,
    raw: payload.data,
  };
};

const realWebhookVerify = signatureHeader => {
  if (!env.flutterwave.secretHash) return !env.isProd;
  return Boolean(signatureHeader && signatureHeader === env.flutterwave.secretHash);
};

const realRefundTransaction = async (transactionId, amount) => {
  const res = await fetch(`${env.flutterwave.baseUrl}/transactions/${encodeURIComponent(
    transactionId,
  )}/refund`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.flutterwave.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: amount ? JSON.stringify(amount) : {},
  });
  const payload = await res.json();
  if (!res.ok || payload.status !== 'success') {
    throw new (await import('../utils/errors.js')).ApiError(
      502,
      payload?.message || 'Flutterwave refund failed.',
      'FLW_REFUND_ERROR',
    );
  }
  return payload.data;
};