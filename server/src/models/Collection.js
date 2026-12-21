import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    eyebrow: { type: String, default: '' },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    heroImage: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const storySchema = new mongoose.Schema(
  {
    index: { type: Number, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, trim: true },
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    eyebrow: { type: String, default: 'Campaign Journal' },
    readTime: { type: String, default: '3 min read' },
    excerpt: { type: String, required: true },
    paragraphs: { type: [String], default: [] },
    featuredKeys: { type: [String], default: [] },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Collection = mongoose.model('Collection', collectionSchema);
export const Story = mongoose.model('Story', storySchema);
