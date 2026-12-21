import { env } from '../config/env.js';
import { ApiError, serviceUnavailable } from '../utils/errors.js';

const headers = () => ({
  Authorization: `Bearer ${env.flutterwave.secretKey}`,
  'Content-Type': 'application/json',
});

/**
 * Initialize a Flutterwave Standard hosted payment link.
 */
export async function initializePayment({ txRef, amount, currency = 'NGN', customer, orderNumber, redirectUrl }) {
  if (!env.flutterwave.configured) {
    if (env.isProd) throw serviceUnavailable('Flutterwave is not configured for live payments.');
    return {
      mode: 'demo',
      txRef,
      paymentLink: `${redirectUrl || env.flutterwave.callbackUrl}?status=successful&tx_ref=${encodeURIComponent(
        txRef
      )}&transaction_id=DEMO-${Date.now()}`,
      message: 'Flutterwave keys not configured — returning simulated demo payment link.',
    };
  }

  const res = await fetch(`${env.flutterwave.baseUrl}/payments`, {
    method: 'POST',
    headers: headers(),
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
    throw new ApiError(502, payload?.message || 'Could not initialize Flutterwave payment.', 'FLW_INIT_ERROR');
  }

  return {
    mode: 'live',
    txRef,
    paymentLink: payload.data.link,
  };
}

/**
 * Verify a Flutterwave transaction server-side by transaction_id.
 */
export async function verifyTransaction(transactionId) {
  if (!env.flutterwave.configured || String(transactionId).startsWith('DEMO-')) {
    if (env.isProd) throw serviceUnavailable('Flutterwave transaction verification is unavailable.');
    return {
      mode: 'demo',
      status: 'successful',
      id: String(transactionId),
      verified: true,
    };
  }

  const res = await fetch(`${env.flutterwave.baseUrl}/transactions/${encodeURIComponent(transactionId)}/verify`, {
    method: 'GET',
    headers: headers(),
  });
  const payload = await res.json();
  if (!res.ok || payload.status !== 'success') {
    throw new ApiError(502, payload?.message || 'Flutterwave verification failed.', 'FLW_VERIFY_ERROR');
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
}

/**
 * Verify Flutterwave webhook header (`verif-hash`).
 */
export function verifyWebhookSignature(signatureHeader) {
  if (!env.flutterwave.secretHash) return !env.isProd;
  return Boolean(signatureHeader && signatureHeader === env.flutterwave.secretHash);
}

/**
 * Issue a refund through Flutterwave v3.
 */
export async function refundTransaction(transactionId, amount) {
  if (!env.flutterwave.configured) {
    return { mode: 'demo', status: 'refunded', transactionId, amount };
  }

  const res = await fetch(`${env.flutterwave.baseUrl}/transactions/${encodeURIComponent(transactionId)}/refund`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(amount ? { amount: Number(amount) } : {}),
  });
  const payload = await res.json();
  if (!res.ok || payload.status !== 'success') {
    throw new ApiError(502, payload?.message || 'Flutterwave refund failed.', 'FLW_REFUND_ERROR');
  }
  return payload.data;
}
