import { Router } from 'express';
import { z } from 'zod';
import { Collection, Order, Product, Review, Story } from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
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

const collectionSchema = z.object({
  id: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(120),
  eyebrow: z.string().max(120).optional().default(''),
  tagline: z.string().max(240).optional().default(''),
  description: z.string().max(2000).optional().default(''),
  image: z.string().max(2000).optional().default(''),
  heroImage: z.string().max(2000).optional().default(''),
  sortOrder: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const storySchema = z.object({
  index: z.number().int().min(0),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  key: z.string().min(2).max(120),
  title: z.string().min(2).max(160),
  eyebrow: z.string().max(120).optional().default('Campaign Journal'),
  readTime: z.string().max(40).optional().default('3 min read'),
  excerpt: z.string().min(2).max(500),
  paragraphs: z.array(z.string().min(1).max(4000)).optional().default([]),
  featuredKeys: z.array(z.string().min(1).max(80)).optional().default([]),
  isPublished: z.boolean().optional().default(true),
});

// GET /api/products — full filtering, sorting, pagination & live facet counts
router.get(
  '/products',
  optionalAuth,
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
      priceRanges,
      isNew,
      isBestSeller,
      sort = 'featured',
      page = 1,
      limit = 24,
      includeInactive,
    } = req.query;

    if (includeInactive === 'true' && req.user?.role !== 'admin') {
      throw forbidden('Only administrators can view inactive products.');
    }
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
      const priceFilter = {};
      if (minPrice !== undefined && minPrice !== '') {
        const value = Number(minPrice);
        if (!Number.isFinite(value) || value < 0) throw badRequest('minPrice must be a non-negative number.');
        priceFilter.$gte = value;
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        const value = Number(maxPrice);
        if (!Number.isFinite(value) || value < 0) throw badRequest('maxPrice must be a non-negative number.');
        priceFilter.$lte = value;
      }
      if (priceFilter.$gte !== undefined && priceFilter.$lte !== undefined && priceFilter.$gte > priceFilter.$lte) {
        throw badRequest('minPrice cannot be greater than maxPrice.');
      }
      if (Object.keys(priceFilter).length) filter.price = priceFilter;
    }
    const priceRangeMap = {
      'under-35': { $gte: 0, $lte: 34999 },
      '35-55': { $gte: 35000, $lte: 55000 },
      '55-80': { $gte: 55001, $lte: 80000 },
      'over-80': { $gte: 80001 },
    };
    if (priceRanges) {
      const requestedRanges = splitCsv(priceRanges);
      const unknownRange = requestedRanges.find((range) => !priceRangeMap[range]);
      if (unknownRange) throw badRequest(`Unknown price range: ${unknownRange}.`);
      const ranges = requestedRanges.map((range) => priceRangeMap[range]);
      if (ranges.length) {
        filter.$and = [...(filter.$and || []), { $or: ranges.map((price) => ({ price })) }];
      }
    }
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ name: rx }, { subtitle: rx }, { category: rx }, { color: rx }, { description: rx }, { collections: rx }] },
      ];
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
            priceRanges: [
              {
                $group: {
                  _id: null,
                  under35: { $sum: { $cond: [{ $lte: ['$price', 34999] }, 1, 0] } },
                  from35to55: {
                    $sum: { $cond: [{ $and: [{ $gte: ['$price', 35000] }, { $lte: ['$price', 55000] }] }, 1, 0] },
                  },
                  from55to80: {
                    $sum: { $cond: [{ $and: [{ $gte: ['$price', 55001] }, { $lte: ['$price', 80000] }] }, 1, 0] },
                  },
                  over80: { $sum: { $cond: [{ $gte: ['$price', 80001] }, 1, 0] } },
                },
              },
            ],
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
  optionalAuth,
  asyncHandler(async (req, res) => {
    const param = req.params.keyOrId;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(param);
    const filter = isObjectId ? { _id: param } : { key: param.toLowerCase() };
    if (req.user?.role !== 'admin') filter.isActive = true;
    const product = await Product.findOne(filter).lean();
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
    const productKey = review.productKey;
    await review.deleteOne();
    const [stats] = await Review.aggregate([
      { $match: { productKey } },
      { $group: { _id: '$productKey', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Product.updateOne(
      { key: productKey },
      { $set: { ratingAvg: stats ? Math.round(stats.avg * 10) / 10 : 0, ratingCount: stats?.count || 0 } }
    );
    return ok(res, null, 'Review deleted.');
  })
);

// Collections & Stories
router.get(
  '/collections',
  optionalAuth,
  asyncHandler(async (_req, res) => {
    const filter = _req.user?.role === 'admin' ? {} : { isActive: true };
    const items = await Collection.find(filter).sort({ sortOrder: 1 }).lean();
    return ok(res, items);
  })
);

router.get(
  '/collections/:slug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const filter = { id: req.params.slug.toLowerCase() };
    if (req.user?.role !== 'admin') filter.isActive = true;
    const col = await Collection.findOne(filter).lean();
    if (!col) throw notFound('Collection not found.');
    const items = await Product.find({ collections: col.name, isActive: true }).lean();
    return ok(res, { collection: col, products: items });
  })
);

router.get(
  '/stories',
  optionalAuth,
  asyncHandler(async (_req, res) => {
    const filter = _req.user?.role === 'admin' ? {} : { isPublished: true };
    const items = await Story.find(filter).sort({ index: 1 }).lean();
    return ok(res, items);
  })
);

router.get(
  '/stories/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const query = { ...(/^\d+$/.test(id) ? { index: Number(id) } : { slug: id }), isPublished: true };
    const story = await Story.findOne(query).lean();
    if (!story) throw notFound('Story not found.');
    return ok(res, story);
  })
);

router.post(
  '/collections',
  requireAuth,
  requireRole('admin'),
  validate(collectionSchema),
  asyncHandler(async (req, res) => {
    const collection = await Collection.create(req.body);
    return created(res, collection, 'Collection created.');
  })
);

router.patch(
  '/collections/:id',
  requireAuth,
  requireRole('admin'),
  validate(collectionSchema.omit({ id: true }).partial()),
  asyncHandler(async (req, res) => {
    const collection = await Collection.findById(req.params.id);
    if (!collection) throw notFound('Collection not found.');
    const previousName = collection.name;
    Object.assign(collection, req.body);
    await collection.save();
    if (previousName !== collection.name) {
      await Product.updateMany(
        { collections: previousName },
        { $set: { 'collections.$[matched]': collection.name } },
        { arrayFilters: [{ matched: previousName }] }
      );
    }
    return ok(res, collection, 'Collection updated.');
  })
);

router.delete(
  '/collections/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const collection = await Collection.findByIdAndDelete(req.params.id);
    if (!collection) throw notFound('Collection not found.');
    await Product.updateMany({ collections: collection.name }, { $pull: { collections: collection.name } });
    return ok(res, null, 'Collection deleted.');
  })
);

router.post(
  '/stories',
  requireAuth,
  requireRole('admin'),
  validate(storySchema),
  asyncHandler(async (req, res) => {
    const story = await Story.create(req.body);
    return created(res, story, 'Story created.');
  })
);

router.patch(
  '/stories/:id',
  requireAuth,
  requireRole('admin'),
  validate(storySchema.partial()),
  asyncHandler(async (req, res) => {
    const story = await Story.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!story) throw notFound('Story not found.');
    return ok(res, story, 'Story updated.');
  })
);

router.delete(
  '/stories/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const story = await Story.findByIdAndDelete(req.params.id);
    if (!story) throw notFound('Story not found.');
    return ok(res, null, 'Story deleted.');
  })
);

export default router;
