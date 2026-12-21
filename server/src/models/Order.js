import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productKey: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: '' },
    color: { type: String, default: '' },
    image: { type: String, default: '' },
    size: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, default: '', trim: true },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: 'Nigeria' },
      postalCode: { type: String, default: '' },
    },
    shippingMethod: {
      id: { type: String, default: 'lagos-standard' },
      label: { type: String, default: 'Lagos Standard Delivery' },
      fee: { type: Number, default: 0 },
      eta: { type: String, default: '2–3 business days' },
    },
    currency: { type: String, default: 'NGN' },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    promoCode: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentProvider: { type: String, default: 'flutterwave' },
    txRef: { type: String, unique: true, sparse: true, index: true },
    flwTransactionId: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    notes: { type: String, default: '' },
    paidAt: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
    webhookEvents: { type: [String], default: [] }, // for idempotency
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
