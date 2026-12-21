import mongoose from 'mongoose';

const swatchSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
    target: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    category: {
      type: String,
      required: true,
      enum: ['Shirts', 'Trousers', 'Dresses', 'Matching Sets'],
      index: true,
    },
    price: { type: Number, required: true, min: 0, index: true },
    compareAtPrice: { type: Number, min: 0, default: null },
    currency: { type: String, default: 'NGN' },
    color: { type: String, required: true, trim: true, index: true },
    colorHex: { type: String, required: true, trim: true },
    swatches: { type: [swatchSchema], default: [] },
    fit: { type: String, enum: ['Boxy', 'Relaxed', 'Tailored', 'Fitted'], default: 'Relaxed', index: true },
    sizes: { type: [String], default: ['XS', 'S', 'M', 'L', 'XL'] },
    stockBySize: {
      type: Map,
      of: Number,
      default: { XS: 12, S: 18, M: 24, L: 20, XL: 14 },
    },
    collections: { type: [String], default: [], index: true },
    badge: { type: String, default: '' },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isDemoData: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    description: { type: String, required: true },
    fabric: { type: String, default: '' },
    care: { type: String, default: '' },
    origin: { type: String, default: 'Designed & finished in Lagos, Nigeria.' },
    modelNote: { type: String, default: '' },
    gallery: { type: [String], default: [] }, // local keys or full Cloudinary URLs
    media: { type: [imageSchema], default: [] }, // Cloudinary uploaded assets
    styleWith: { type: [String], default: [] },
    storyIndex: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    sku: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', subtitle: 'text', description: 'text', color: 'text', category: 'text' });

export const Product = mongoose.model('Product', productSchema);
