import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    productKey: { type: String, required: true, trim: true },
    size: { type: String, required: true, enum: ['XS', 'S', 'M', 'L', 'XL'] },
    quantity: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    sessionId: { type: String, index: true, sparse: true },
    items: { type: [cartItemSchema], default: [] },
    promoCode: { type: String, default: '', uppercase: true, trim: true },
  },
  { timestamps: true }
);

export const Cart = mongoose.model('Cart', cartSchema);
