import { Router } from 'express';
import { z } from 'zod';
import { Collection, Order, Product, Review, Story } from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { forbidden, notFound } from '../utils/errors.js';
import { optionalAuth, requireAuth, requireRole, validate } from '../middleware/auth.js';

const router = Router();

const productSchema = z.object({
  key: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(120),
  subtitle: z.string().max(120).optional().default(''),
  category: z.enum(['Shirts', 'Trousers', 'Dresses', 'Matching Sets']),
  price: z.number().min(0),
  compareAtPrice: z.number().min(0).nullable().optional(),
  color: z.string().min(2).max(50),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{3,8}$/),
  fit: z.enum(['Boxy', 'Relaxed', 'Tailored', 'Fitted']).optional().default('Relaxed'),
  sizes: z.array(z.string()).optional().default(['XS', 'S', 'M', 'L', 'XL']),
  collections: z.array(z.string()).optional().default([]),
  badge: z.string().max(40).optional().default(''),
  isNewArrival: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isDemoData: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  description: z.string().min(10).max(2000),
  fabric: z.string().max(500).optional().default(''),
  care: z.string().max(500).optional().default(''),
  origin: z.string().max(200).optional().default('Designed & finished in Lagos, Nigeria.'),
  modelNote: z.string().max(400).optional().default(''),
  gallery: z.array(z.string()).optional().default([]),
  styleWith: z.array(z.string()).optional().default([]),
  swatches: z
    .array(z.object({ label: z.string(), hex: z.string(), target: z.string() }))
    .optional()
    .default([]),
});

const reviewSchema = z.object({
  authorName: z.string().min(2).max(80).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional().default(''),
  comment: z.string().min(5).max(1200),
  fitFeedback: z.enum(['Runs Small', 'True to Size', 'Runs Large']).optional().default('True to Size'),
});

// GET /api/products — full filtering, sorting, pagination & live facet counts
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const {
      q,
      category,
      color,
      size,
      fit,
      collection,
      minPrice,
      maxPrice,
      isNew,
      isBestSeller,
      sort = 'featured',
      page = 1,
      limit = 24,
      includeInactive,
    } = req.query;

    const filter = includeInactive === 'true' ? {} : { isActive: true };
    const splitCsv = (v) =>
      String(v)
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

    if (category) filter.category = { $in: splitCsv(category) };
    if (color) filter.color = { $in: splitCsv(color) };
    if (fit) filter.fit = { $in: splitCsv(fit) };
    if (size) filter.sizes = { $in: splitCsv(size) };
    if (collection) filter.collections = { $in: splitCsv(collection) };
    if (isNew === 'true') filter.isNewArrival = true;
    if (isBestSeller === 'true') filter.isBestSeller = true;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
    }
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { subtitle: rx }, { category: rx }, { color: rx }, { description: rx }, { collections: rx }];
    }

    const sortMap = {
      featured: { isBestSeller: -1, isNewArrival: -1, createdAt: -1 },
      newest: { isNewArrival: -1, createdAt: -1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      name: { name: 1 },
      rating: { ratingAvg: -1, ratingCount: -1 },
    };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [items, total, facets] = await Promise.all([
      Product.find(filter)
        .sort(sortMap[sort] || sortMap.featured)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $facet: {
            categories: [{ $group: { _id: '$category', count: { $sum: 1 } } }],
            colors: [{ $group: { _id: '$color', count: { $sum: 1 } } }],
            fits: [{ $group: { _id: '$fit', count: { $sum: 1 } } }],
            collections: [{ $unwind: '$collections' }, { $group: { _id: '$collections', count: { $sum: 1 } } }],
          },
        },
      ]),
    ]);

    return ok(
      res,
      items.map((p) => ({ ...p, isNew: p.isNewArrival })),
      'OK',
      200,
      {
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
        facets: facets[0] || {},
      }
    );
  })
);

router.get(
  '/products/:keyOrId',
  asyncHandler(async (req, res) => {
    const param = req.params.keyOrId;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(param);
    const product = await Product.findOne(isObjectId ? { _id: param } : { key: param.toLowerCase() }).lean();
    if (!product) throw notFound('Product not found.');
    const related = await Product.find({ key: { $ne: product.key }, isActive: true }).limit(4).lean();
    return ok(res, { product: { ...product, isNew: product.isNewArrival }, related });
  })
);

router.post(
  '/products',
  requireAuth,
  requireRole('admin'),
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const doc = await Product.create(req.body);
    return created(res, doc, 'Product created.');
  })
);

router.patch(
  '/products/:id',
  requireAuth,
  requireRole('admin'),
  validate(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const doc = await Product.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!doc) throw notFound('Product not found.');
    return ok(res, doc, 'Product updated.');
  })
);

router.delete(
  '/products/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const doc = await Product.findByIdAndDelete(req.params.id);
    if (!doc) throw notFound('Product not found.');
    return ok(res, { id: doc._id }, 'Product deleted.');
  })
);

// Reviews
router.get(
  '/products/:key/reviews',
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ productKey: req.params.key.toLowerCase() }).sort({ createdAt: -1 }).lean();
    return ok(res, reviews);
  })
);

router.post(
  '/products/:key/reviews',
  optionalAuth,
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const productKey = req.params.key.toLowerCase();
    const product = await Product.findOne({ key: productKey });
    if (!product) throw notFound('Product not found.');

    let verifiedPurchase = false;
    if (req.user) {
      const order = await Order.findOne({
        user: req.user._id,
        paymentStatus: 'paid',
        'items.productKey': productKey,
      });
      verifiedPurchase = Boolean(order);
    }

    const review = await Review.create({
      productKey,
      user: req.user?._id || null,
      authorName: req.body.authorName || req.user?.name || 'Customer',
      rating: req.body.rating,
      title: req.body.title,
      comment: req.body.comment,
      fitFeedback: req.body.fitFeedback,
      verifiedPurchase,
    });

    const stats = await Review.aggregate([
      { $match: { productKey } },
      { $group: { _id: '$productKey', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      product.ratingAvg = Math.round(stats[0].avg * 10) / 10;
      product.ratingCount = stats[0].count;
      await product.save();
    }

    return created(res, review, 'Review submitted.');
  })
);

router.delete(
  '/reviews/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw notFound('Review not found.');
    if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
      throw forbidden('You can only delete your own reviews.');
    }
    await review.deleteOne();
    return ok(res, null, 'Review deleted.');
  })
);

// Collections & Stories
router.get(
  '/collections',
  asyncHandler(async (_req, res) => {
    const items = await Collection.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
    return ok(res, items);
  })
);

router.get(
  '/collections/:slug',
  asyncHandler(async (req, res) => {
    const col = await Collection.findOne({ id: req.params.slug.toLowerCase() }).lean();
    if (!col) throw notFound('Collection not found.');
    const items = await Product.find({ collections: col.name, isActive: true }).lean();
    return ok(res, { collection: col, products: items });
  })
);

router.get(
  '/stories',
  asyncHandler(async (_req, res) => {
    const items = await Story.find({ isPublished: true }).sort({ index: 1 }).lean();
    return ok(res, items);
  })
);

router.get(
  '/stories/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const query = /^\d+$/.test(id) ? { index: Number(id) } : { slug: id };
    const story = await Story.findOne(query).lean();
    if (!story) throw notFound('Story not found.');
    return ok(res, story);
  })
);

export default router;
