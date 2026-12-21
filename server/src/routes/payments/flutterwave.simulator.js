import { Router } from 'express';
import {
  simulateInitializePayment,
  simulateVerifyTransaction,
  simulateVerifyWebhookSignature,
  simulateRefundTransaction,
} from '../../services/flutterwave_simulator.js';
import { asyncHandler, ok } from '../../utils/response.js';
import { badRequest } from '../../utils/errors.js';
import { validate } from '../../middleware/auth.js';
import { z } from 'zod';
import { Order } from '../../models/index.js';

const router = Router();

const initSchema = z.object({
  orderNumber: z.string().min(3),
  redirectUrl: z.string().url().optional(),
});

const verifySchema = z.object({
  transaction_id: z.string().min(1),
});

const refundSchema = z.object({
  orderId: z.string().min(10),
  amount: z.number().min(1).optional(),
});

/* --------------------------------------------------------------
   Initialize a simulated Flutterwave checkout
   POST /api/payments/flutterwave/simulate/initialize
   Body: { orderNumber, redirectUrl? }
   -------------------------------------------------------------- */
router.post(
  '/initialize',
  validate(
    z.object({
      orderNumber: z.string().min(3),
      redirectUrl: z.string().url().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const { orderNumber, redirectUrl } = req.body;

    // Look up an order (mock – in a real app you’d query your DB)
    const order = await Order.findOne({ orderNumber });
    if (!order) throw badRequest('Order not found.');

    const result = await simulateInitializePayment({
      txRef: order.txRef,
      amount: order.total,
      currency: order.currency,
      customer: {
        email: order.customerEmail,
        name: order.customerName,
        phone: order.customerPhone,
      },
      orderNumber,
      redirectUrl,
    });

    return ok(res, result, 'Simulated Flutterwave payment link generated.');
  })
);

/* --------------------------------------------------------------
   Verify a simulated transaction
   GET /api/payments/flutterwave/simulate/verify?transaction_id=...
   -------------------------------------------------------------- */
router.get(
  '/verify',
  asyncHandler(async (req, res) => {
    const { transaction_id } = req.query;
    if (!transaction_id) throw badRequest('transaction_id query parameter is required.');

    const result = await simulateVerifyTransaction(transaction_id);

    return ok(res, result, 'Transaction verified (simulated).');
  })
);

/* --------------------------------------------------------------
   Simulate webhook signature check
   POST /api/payments/flutterwave/simulate/webhook
   Body: { verifHash? }
   Headers: verif-hash (optional, but simulator accepts any when in test mode)
   -------------------------------------------------------------- */
router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const sig = req.headers['verif-hash'];
    const valid = simulateVerifyWebhookSignature(sig);

    if (!valid) throw badRequest('Invalid webhook signature.');

    // In a real integration you would parse req.body and update the order.
    // Here we just acknowledge receipt.
    return ok(res, { received: true, signatureValid: true }, 'Webhook simulated.');
  })
);

/* --------------------------------------------------------------
   Simulate a refund
   POST /api/payments/flutterwave/simulate/refund
   Body: { orderId, amount? }
   -------------------------------------------------------------- */
router.post(
  '/refund',
  validate(refundSchema),
  asyncHandler(async (req, res) => {
    const { orderId, amount } = req.body;

    const order = await Order.findById(orderId);
    if (!order) throw badRequest('Order not found.');

    const result = await simulateRefundTransaction(order.flwTransactionId, amount);

    return ok(res, result, 'Refund simulated.');
  })
);

export default router;