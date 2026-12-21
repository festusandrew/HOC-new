import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { Cart, Order, Product, PromoCode, User } from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { optionalAuth, requireAuth, requireRole, validate } from '../middleware/auth.js';
import { calculateShippingRates, findShippingRate } from '../services/shipping.js';
import { sendOrderStatusEmail } from '../services/brevo.js';
import { env } from '../config/env.js';

const router = Router();

const promoSchema = z.object({
  code: z.string().min(2).max(32),
  description: z.string().max(200).optional().default(''),
  type: z.enum(['percent', 'fixed']).default('percent'),
  value: z.number().min(0),
  minSubtotal: z.number().min(0).optional().default(0),
  maxDiscount: z.number().min(0).nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

const orderCreateSchema = z.object({
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email(),
  customerPhone: z.string().max(30).optional().default(''),
  shippingAddress: z.object({
    street: z.string().min(3).max(200),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    country: z.string().max(80).optional().default('Nigeria'),
    postalCode: z.string().max(20).optional().default(''),
  }),
  shippingMethodId: z.string().optional().default('lagos-standard'),
  items: z
    .array(
      z.object({
        productKey: z.string().min(1),
        size: z.enum(['XS', 'S', 'M', 'L', 'XL']),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  promoCode: z.string().max(32).optional().default(''),
  notes: z.string().max(500).optional().default(''),
});

async function evaluatePromo(codeRaw, subtotal) {
  const code = String(codeRaw || '').trim().toUpperCase();
  if (!code) return { valid: false, discount: 0, promo: null };
  const promo = await PromoCode.findOne({ code, isActive: true });
  if (!promo) return { valid: false, discount: 0, reason: 'Invalid promo code.' };
  const now = new Date();
  if (promo.startsAt && promo.startsAt > now) return { valid: false, discount: 0, reason: 'Promo code is not active yet.' };
  if (promo.expiresAt && promo.expiresAt < now) return { valid: false, discount: 0, reason: 'Promo code has expired.' };
  if (promo.usageLimit && promo.usedCount >= promo.usageLimit)
    return { valid: false, discount: 0, reason: 'Promo code usage limit reached.' };
  if (subtotal < promo.minSubtotal)
    return { valid: false, discount: 0, reason: `Minimum subtotal of ₦${promo.minSubtotal.toLocaleString('en-NG')} required.` };

  let discount = promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value;
  if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { valid: true, discount, promo };
}

// Cart (authenticated users sync with MongoDB)
router.get(
  '/cart',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cart = (await Cart.findOne({ user: req.user._id }).lean()) || { items: [], promoCode: '' };
    return ok(res, cart);
  })
);

router.put(
  '/cart',
  requireAuth,
  validate(
    z.object({
      items: z.array(
        z.object({
          productKey: z.string().min(1),
          size: z.enum(['XS', 'S', 'M', 'L', 'XL']),
          quantity: z.number().int().min(1).max(20),
        })
      ),
      promoCode: z.string().max(32).optional().default(''),
    })
  ),
  asyncHandler(async (req, res) => {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $set: { items: req.body.items, promoCode: req.body.promoCode.toUpperCase() } },
      { new: true, upsert: true }
    );
    return ok(res, cart, 'Cart synced.');
  })
);

router.delete(
  '/cart',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [], promoCode: '' } });
    return ok(res, null, 'Cart cleared.');
  })
);

// Wishlist
router.get(
  '/wishlist',
  requireAuth,
  asyncHandler(async (req, res) => {
    const keys = req.user.wishlist || [];
    const items = await Product.find({ key: { $in: keys }, isActive: true }).lean();
    return ok(res, { keys, items });
  })
);

router.post(
  '/wishlist/:productKey',
  requireAuth,
  asyncHandler(async (req, res) => {
    const key = req.params.productKey.toLowerCase();
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { wishlist: key } },
      { new: true }
    );
    return ok(res, { keys: user.wishlist }, 'Added to wishlist.');
  })
);

router.delete(
  '/wishlist/:productKey',
  requireAuth,
  asyncHandler(async (req, res) => {
    const key = req.params.productKey.toLowerCase();
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { wishlist: key } },
      { new: true }
    );
    return ok(res, { keys: user.wishlist }, 'Removed from wishlist.');
  })
);

// Promo validation & admin CRUD
router.post(
  '/promos/validate',
  validate(z.object({ code: z.string().min(1), subtotal: z.number().min(0) })),
  asyncHandler(async (req, res) => {
    const result = await evaluatePromo(req.body.code, req.body.subtotal);
    if (!result.valid) throw badRequest(result.reason || 'Invalid promo code.');
    return ok(res, {
      code: result.promo.code,
      type: result.promo.type,
      value: result.promo.value,
      discount: result.discount,
      description: result.promo.description,
    });
  })
);

router.get(
  '/promos',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const promos = await PromoCode.find().sort({ createdAt: -1 }).lean();
    return ok(res, promos);
  })
);

router.post(
  '/promos',
  requireAuth,
  requireRole('admin'),
  validate(promoSchema),
  asyncHandler(async (req, res) => {
    const promo = await PromoCode.create({ ...req.body, code: req.body.code.toUpperCase() });
    return created(res, promo, 'Promo code created.');
  })
);

router.delete(
  '/promos/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const promo = await PromoCode.findByIdAndDelete(req.params.id);
    if (!promo) throw notFound('Promo code not found.');
    return ok(res, null, 'Promo deleted.');
  })
);

// Shipping rates calculator
router.post(
  '/shipping/rates',
  validate(z.object({ state: z.string().default('Lagos'), subtotal: z.number().min(0).default(0) })),
  asyncHandler(async (req, res) => {
    return ok(res, calculateShippingRates(req.body));
  })
);

// Orders
router.post(
  '/orders',
  optionalAuth,
  validate(orderCreateSchema),
  asyncHandler(async (req, res) => {
    const requestedKeys = [...new Set(req.body.items.map((i) => i.productKey.toLowerCase()))];
    const dbProducts = await Product.find({ key: { $in: requestedKeys }, isActive: true }).lean();
    const productMap = new Map(dbProducts.map((p) => [p.key, p]));

    const orderItems = [];
    let subtotal = 0;
    for (const row of req.body.items) {
      const prod = productMap.get(row.productKey.toLowerCase());
      if (!prod) throw badRequest(`Product "${row.productKey}" is unavailable.`);
      if (env.isProd && prod.isDemoData) {
        throw badRequest(`"${prod.name}" is sample catalog data and cannot be purchased in production.`);
      }
      const lineTotal = prod.price * row.quantity;
      subtotal += lineTotal;
      orderItems.push({
        productKey: prod.key,
        name: prod.name,
        category: prod.category,
        color: prod.color,
        image: prod.gallery?.[0] || prod.media?.[0]?.url || '',
        size: row.size,
        unitPrice: prod.price,
        quantity: row.quantity,
        lineTotal,
      });
    }

    const promoResult = await evaluatePromo(req.body.promoCode, subtotal);
    const discount = promoResult.valid ? promoResult.discount : 0;
    const shipping = findShippingRate(req.body.shippingAddress.state, subtotal - discount, req.body.shippingMethodId);
    const total = Math.max(0, subtotal - discount + shipping.fee);

    const rand = crypto.randomBytes(6).toString('hex').toUpperCase();
    const orderNumber = `HOC-${new Date().getFullYear()}-${rand}`;
    const txRef = `hoc_${Date.now()}_${rand.toLowerCase()}`;

    const order = await Order.create({
      orderNumber,
      txRef,
      user: req.user?._id || null,
      customerName: req.body.customerName,
      customerEmail: req.body.customerEmail.toLowerCase(),
      customerPhone: req.body.customerPhone,
      items: orderItems,
      shippingAddress: req.body.shippingAddress,
      shippingMethod: shipping,
      subtotal,
      discount,
      shippingFee: shipping.fee,
      total,
      promoCode: promoResult.valid ? promoResult.promo.code : '',
      notes: req.body.notes,
      paymentStatus: 'pending',
      orderStatus: 'pending',
    });

    if (promoResult.valid && promoResult.promo) {
      await PromoCode.updateOne({ _id: promoResult.promo._id }, { $inc: { usedCount: 1 } });
    }

    return created(res, { order }, 'Order created.');
  })
);

router.get(
  '/orders',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
    if (req.user.role === 'admin' && req.query.status) filter.orderStatus = req.query.status;
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return ok(res, orders);
  })
);

router.get(
  '/orders/:orderNumber',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber }).lean();
    if (!order) throw notFound('Order not found.');
    if (req.user?.role === 'admin') return ok(res, order);
    if (req.user && String(order.user) === String(req.user._id)) return ok(res, order);
    if (req.query.email && String(req.query.email).toLowerCase() === order.customerEmail) return ok(res, order);
    throw forbidden('Provide the order email or sign in to view this order.');
  })
);

router.patch(
  '/orders/:id/status',
  requireAuth,
  requireRole('admin'),
  validate(
    z.object({
      orderStatus: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
      trackingNumber: z.string().max(100).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw notFound('Order not found.');
    order.orderStatus = req.body.orderStatus;
    if (req.body.trackingNumber !== undefined) order.trackingNumber = req.body.trackingNumber;
    if (req.body.orderStatus === 'shipped' && !order.shippedAt) order.shippedAt = new Date();
    if (req.body.orderStatus === 'delivered' && !order.deliveredAt) order.deliveredAt = new Date();
    await order.save();

    sendOrderStatusEmail(order).catch((e) => console.warn('[Brevo] status update failed:', e.message));
    return ok(res, order, 'Order status updated.');
  })
);

router.post(
  '/orders/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw notFound('Order not found.');
    if (req.user.role !== 'admin' && String(order.user) !== String(req.user._id)) {
      throw forbidden();
    }
    if (['shipped', 'delivered'].includes(order.orderStatus)) {
      throw badRequest('Shipped or delivered orders cannot be cancelled online.');
    }
    if (req.user.role !== 'admin' && order.paymentStatus === 'paid') {
      throw badRequest('Paid orders must be cancelled by customer support.');
    }
    order.orderStatus = 'cancelled';
    await order.save();
    return ok(res, order, 'Order cancelled.');
  })
);

export default router;
