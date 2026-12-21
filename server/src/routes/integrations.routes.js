import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  Cart,
  ContactMessage,
  NewsletterSubscriber,
  Order,
  Product,
  User,
} from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { badRequest, notFound, unauthorized } from '../utils/errors.js';
import { requireAuth, requireRole, validate, verifyTurnstile } from '../middleware/auth.js';
import { env } from '../config/env.js';
import {
  initializePayment,
  refundTransaction,
  verifyTransaction,
  verifyWebhookSignature,
} from '../services/flutterwave.js';

import { deleteAsset, getSignedUploadParams, uploadImageBuffer } from '../services/cloudinary.js';
import {
  sendContactNotificationEmail,
  sendOrderConfirmationEmail,
  syncNewsletterContact,
} from '../services/brevo.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!file.mimetype.startsWith('image/')) return cb(badRequest('Only image files are allowed.'));
    cb(null, true);
  },
});

/* ==========================================================================
   FLUTTERWAVE PAYMENTS
   ========================================================================== */
router.post(
  '/payments/flutterwave/initialize',
  validate(z.object({ orderNumber: z.string().min(3), redirectUrl: z.string().url().optional() })),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ orderNumber: req.body.orderNumber });
    if (!order) throw notFound('Order not found.');
    if (order.paymentStatus === 'paid') throw badRequest('This order has already been paid.');
    if (order.orderStatus === 'cancelled') throw badRequest('Cancelled orders cannot be paid.');
    if (req.body.redirectUrl && !env.corsOrigins.includes(new URL(req.body.redirectUrl).origin)) {
      throw badRequest('Payment redirect URL must match an allowed storefront origin.');
    }

    const init = await initializePayment({
      txRef: order.txRef,
      amount: order.total,
      currency: order.currency,
      customer: { email: order.customerEmail, name: order.customerName, phone: order.customerPhone },
      orderNumber: order.orderNumber,
      redirectUrl: req.body.redirectUrl,
    });

    return ok(res, { ...init, orderNumber: order.orderNumber, amount: order.total });
  })
);

router.get(
  '/payments/flutterwave/verify',
  asyncHandler(async (req, res) => {
    const transactionId = String(req.query.transaction_id || '');
    const txRef = String(req.query.tx_ref || '');
    if (!transactionId || !txRef) throw badRequest('Missing transaction_id or tx_ref.');

    const order = await Order.findOne({ txRef });
    if (!order) throw notFound('Order matching transaction reference not found.');

    if (order.paymentStatus === 'paid') {
      return ok(res, { order, alreadyVerified: true }, 'Payment already verified.');
    }

    const verification = await verifyTransaction(transactionId);
    const amountMatches =
      verification.mode === 'demo' ||
      (verification.status === 'successful' &&
        verification.txRef === order.txRef &&
        verification.customerEmail?.toLowerCase() === order.customerEmail.toLowerCase() &&
        verification.currency === order.currency &&
        verification.amount >= order.total);

    if (!amountMatches) {
      order.paymentStatus = 'failed';
      await order.save();
      throw badRequest('Payment verification failed or amount mismatch.');
    }

    order.paymentStatus = 'paid';
    order.orderStatus = 'confirmed';
    order.flwTransactionId = verification.id;
    order.paidAt = new Date();
    await order.save();

    if (order.user) {
      await Cart.findOneAndUpdate({ user: order.user }, { $set: { items: [], promoCode: '' } });
    }

    sendOrderConfirmationEmail(order).catch((e) => console.warn('[Brevo] order email failed:', e.message));
    return ok(res, { order, mode: verification.mode }, 'Payment verified and order confirmed.');
  })
);

router.post(
  '/payments/flutterwave/webhook',
  asyncHandler(async (req, res) => {
    const sig = req.headers['verif-hash'];
    if (!verifyWebhookSignature(sig)) throw unauthorized('Invalid webhook signature.');

    const eventId = String(req.body?.data?.id || req.body?.id || '');
    const txRef = String(req.body?.data?.tx_ref || '');
    const status = String(req.body?.data?.status || '');

    if (eventId && txRef && status === 'successful') {
      const order = await Order.findOne({ txRef });
      if (order && !order.webhookEvents.includes(eventId)) {
        const verification = await verifyTransaction(eventId);
        if (
          verification.status === 'successful' &&
          verification.txRef === order.txRef &&
          verification.customerEmail?.toLowerCase() === order.customerEmail.toLowerCase() &&
          verification.currency === order.currency &&
          verification.amount >= order.total
        ) {
          order.paymentStatus = 'paid';
          order.orderStatus = order.orderStatus === 'pending' ? 'confirmed' : order.orderStatus;
          order.flwTransactionId = eventId;
          order.paidAt = order.paidAt || new Date();
          order.webhookEvents.push(eventId);
          await order.save();
          sendOrderConfirmationEmail(order).catch((e) => console.warn('[Brevo] webhook email:', e.message));
        }
      }
    }

    // Flutterwave expects HTTP 200 quickly
    return res.status(200).json({ received: true });
  })
);

router.post(
  '/payments/flutterwave/refund',
  requireAuth,
  requireRole('admin'),
  validate(z.object({ orderId: z.string().min(10), amount: z.number().min(1).optional() })),
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.body.orderId);
    if (!order || !order.flwTransactionId) throw badRequest('Order does not have a refundable transaction ID.');
    const result = await refundTransaction(order.flwTransactionId, req.body.amount);
    order.paymentStatus = 'refunded';
    order.orderStatus = 'cancelled';
    await order.save();
    return ok(res, { order, refund: result }, 'Refund processed.');
  })
);

/* ==========================================================================
   CLOUDINARY MEDIA UPLOADS (ADMIN)
   ========================================================================== */
router.post(
  '/uploads/sign',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const folder = req.body?.folder ? `house-of-colors/${String(req.body.folder).replace(/[^a-z0-9-_]/gi, '')}` : undefined;
    return ok(res, getSignedUploadParams({ folder }));
  })
);

router.post(
  '/uploads/image',
  requireAuth,
  requireRole('admin'),
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest('Attach an image file under field name "image".');
    const result = await uploadImageBuffer(req.file.buffer);
    return created(res, result, 'Image uploaded to Cloudinary.');
  })
);

router.delete(
  '/uploads/:publicId',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const result = await deleteAsset(decodeURIComponent(req.params.publicId));
    return ok(res, result, 'Asset deleted.');
  })
);

/* ==========================================================================
   NEWSLETTER (BREVO SYNC)
   ========================================================================== */
router.post(
  '/newsletter/subscribe',
  verifyTurnstile,
  validate(
    z.object({
      email: z.string().email(),
      preferences: z.array(z.string()).optional().default(['New Arrivals']),
    })
  ),
  asyncHandler(async (req, res) => {
    const email = req.body.email.toLowerCase();
    const sync = await syncNewsletterContact({ email, preferences: req.body.preferences });
    const sub = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      {
        $set: {
          preferences: req.body.preferences,
          status: 'subscribed',
          brevoContactId: sync.contactId || null,
        },
      },
      { new: true, upsert: true }
    );
    return ok(res, sub, 'Subscribed to House of Colors updates.');
  })
);

router.post(
  '/newsletter/unsubscribe',
  validate(z.object({ email: z.string().email() })),
  asyncHandler(async (req, res) => {
    const email = req.body.email.toLowerCase();
    await syncNewsletterContact({ email, unsubscribe: true });
    await NewsletterSubscriber.findOneAndUpdate({ email }, { $set: { status: 'unsubscribed' } });
    return ok(res, null, 'You have been unsubscribed.');
  })
);

router.get(
  '/newsletter/subscribers',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const list = await NewsletterSubscriber.find().sort({ createdAt: -1 }).lean();
    return ok(res, list);
  })
);

/* ==========================================================================
   CONTACT INQUIRIES
   ========================================================================== */
router.post(
  '/contact',
  verifyTurnstile,
  validate(
    z.object({
      name: z.string().min(2).max(100),
      email: z.string().email(),
      subject: z.string().min(2).max(150).optional().default('General Inquiry'),
      orderNumber: z.string().max(40).optional().default(''),
      message: z.string().min(10).max(3000),
    })
  ),
  asyncHandler(async (req, res) => {
    const msg = await ContactMessage.create(req.body);
    sendContactNotificationEmail(msg).catch((e) => console.warn('[Brevo] contact notify:', e.message));
    return created(res, { id: msg._id }, 'Message received. Our Lagos studio team will reply shortly.');
  })
);

router.get(
  '/contact',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
    return ok(res, messages);
  })
);

router.patch(
  '/contact/:id',
  requireAuth,
  requireRole('admin'),
  validate(z.object({ status: z.enum(['open', 'in_progress', 'resolved']), adminNote: z.string().max(500).optional() })),
  asyncHandler(async (req, res) => {
    const doc = await ContactMessage.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!doc) throw notFound('Message not found.');
    return ok(res, doc, 'Inquiry updated.');
  })
);

/* ==========================================================================
   ADMIN ANALYTICS DASHBOARD
   ========================================================================== */
router.get(
  '/admin/dashboard',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const [orderStats, productCount, userCount, subscriberCount, openMessages, recentOrders] = await Promise.all([
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            paidRevenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$total', 0] } },
            pendingOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] } },
            shippedOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'shipped'] }, 1, 0] } },
          },
        },
      ]),
      Product.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'customer' }),
      NewsletterSubscriber.countDocuments({ status: 'subscribed' }),
      ContactMessage.countDocuments({ status: 'open' }),
      Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    return ok(res, {
      metrics: {
        ...(orderStats[0] || { totalOrders: 0, paidRevenue: 0, pendingOrders: 0, shippedOrders: 0 }),
        productCount,
        userCount,
        subscriberCount,
        openMessages,
      },
      recentOrders,
    });
  })
);

router.get(
  '/admin/customers',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 24));
    const filter = { role: 'customer' };
    const query = String(req.query.q || '').trim();
    if (query) {
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(escaped, 'i');
      filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
    }

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select('name email phone createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return ok(res, customers, 'OK', 200, {
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  })
);

export default router;
