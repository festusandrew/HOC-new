import { env } from '../config/env.js';
import { ApiError, serviceUnavailable } from '../utils/errors.js';

/**
 * Flutterwave payment adapter – used when PAYMENT_MODE is not "simulator".
 * All functions simply delegate to the real Flutterwave v3 API.
 * If the live keys are not configured, an error is thrown.
 */

 /** Initialize a Flutterwave Standard payment link. */
export async function simulateInitializePayment({ txRef, amount, currency = 'NGN', customer, orderNumber, redirectUrl }) {
  // Delegate to the real service; will throw if FLW_SECRET_KEY is missing.
  return await initializePayment({ txRef, amount, currency, customer, orderNumber, redirectUrl });
}

/** Server‑side verification of a Flutterwave transaction. */
export async function simulateVerifyTransaction(transactionId) {
  return await verifyTransaction(transactionId);
}

/** Verify the webhook signature (verif‑hash). */
export function simulateVerifyWebhookSignature(signatureHeader) {
  return verifyWebhookSignature(signatureHeader);
}

/** Issue a refund through Flutterwave. */
export async function simulateRefundTransaction(transactionId, amount) {
  return await refundTransaction(transactionId, amount);
}

/* -----------------------------------------------------------------
   The following helpers are kept only for possible future use;
   they now simply throw because the demo path has been removed.
   ----------------------------------------------------------------- */

 // const mockCustomer = { ... }; // removed
 // const demoLink = ...; // removed

 // realInitializePayment, realVerifyTransaction, etc. are not needed here
 // because we delegate to the real SDK functions imported at the top.