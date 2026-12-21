import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { Collection, Product, PromoCode, Story, User } from './models/index.js';

const DEMO_COLLECTIONS = [
  {
    id: 'in-full-color',
    name: 'In Full Color',
    eyebrow: 'Signature Campaign',
    tagline: 'Saturated cobalt and burnt orange, cut in easy architectural shapes.',
    description: 'Built around Lagos sunlight and painted concrete, In Full Color pairs two fearless primaries with calm neutrals.',
    image: 'contrast',
    heroImage: 'campaign',
    sortOrder: 1,
  },
  {
    id: 'everyday-essentials',
    name: 'Everyday Essentials',
    eyebrow: 'Core Wardrobe',
    tagline: 'Relaxed trousers, heavyweight tees, and breathable linen made for repeat wear.',
    description: 'Breathable natural fibers, generous drape, and grounded earth tones that anchor any statement piece.',
    image: 'essentials',
    heroImage: 'tailoring',
    sortOrder: 2,
  },
  {
    id: 'occasion-edit',
    name: 'The Occasion Edit',
    eyebrow: 'Evening & Events',
    tagline: 'Distinctive dresses and coordinated tailoring worth making plans for.',
    description: 'Clean necklines, crisp cotton poplin, and fluid tailoring that let the silhouette do the talking.',
    image: 'occasion',
    heroImage: 'dress',
    sortOrder: 3,
  },
  {
    id: 'street-staples',
    name: 'Street Staples',
    eyebrow: 'Lagos Lookbook',
    tagline: 'Easy layers, crisp utility pockets, and sharp volume for movement through the city.',
    description: 'Crisp shirting thrown open over tees, wide pleated legs, and zero fuss.',
    image: 'street',
    heroImage: 'street',
    sortOrder: 4,
  },
];

const DEMO_PRODUCTS = [
  {
    key: 'utility', name: 'The Utility Overshirt', subtitle: 'Heavyweight Cotton Layer', category: 'Shirts',
    price: 44000, color: 'Burnt Orange', colorHex: '#CC4E18', fit: 'Boxy', badge: 'Best Seller',
    isNewArrival: true, isBestSeller: true, collections: ['In Full Color', 'Everyday Essentials', 'Street Staples'],
    description: 'A boxy cotton overshirt with roomy patch pockets and tonal matte buttons. Wear it open over a crisp tee or button it up on its own.',
    fabric: '100% combed cotton twill (290 GSM).', care: 'Machine wash cold inside out. Hang dry in shade.',
    modelNote: 'Relaxed, boxy silhouette. Take your normal size.', gallery: ['utility', 'street', 'campaign'],
    styleWith: ['pleat', 'tee', 'linen'], swatches: [
      { label: 'Burnt Orange', hex: '#CC4E18', target: 'utility' },
      { label: 'Sand', hex: '#CBB99B', target: 'linen' },
      { label: 'Ink Navy', hex: '#1D2940', target: 'tee' },
    ],
  },
  {
    key: 'column', name: 'The Cobalt Set', subtitle: 'Coordinated Shirt & Trouser', category: 'Matching Sets',
    price: 78000, color: 'Cobalt', colorHex: '#1142B8', fit: 'Relaxed', badge: 'New Arrival',
    isNewArrival: true, isBestSeller: true, collections: ['In Full Color', 'The Occasion Edit'],
    description: 'A relaxed crisp button-up and a straight-leg pleated trouser in the same vivid cobalt blue.',
    fabric: '68% cotton, 32% linen blend.', care: 'Gentle cold wash or dry clean.',
    modelNote: 'Full-length straight leg. True to size.', gallery: ['column', 'cobalt', 'contrast'],
    styleWith: ['midi', 'terracotta-drape', 'utility'], swatches: [
      { label: 'Cobalt', hex: '#1142B8', target: 'column' },
      { label: 'Sand', hex: '#CBB99B', target: 'sand-tailoring' },
    ],
  },
  {
    key: 'midi', name: 'The Ivory Midi Dress', subtitle: 'Cotton Poplin Sundress', category: 'Dresses',
    price: 62500, color: 'Ivory', colorHex: '#EFECE3', fit: 'Fitted', badge: 'Best Seller',
    isNewArrival: true, isBestSeller: true, collections: ['The Occasion Edit', 'Everyday Essentials'],
    description: 'A sleeveless cotton midi featuring a clean square neckline, fitted bodice, and softly flared skirt.',
    fabric: '100% organic cotton poplin.', care: 'Cold gentle cycle or dry clean.',
    modelNote: 'Fitted bodice with A-line skirt. True to size.', gallery: ['midi', 'occasion', 'dress'],
    styleWith: ['cobalt-suit', 'utility', 'sand-tailoring'], swatches: [
      { label: 'Ivory', hex: '#EFECE3', target: 'midi' },
      { label: 'Cream', hex: '#ECE0AD', target: 'marigold-wrap' },
    ],
  },
  {
    key: 'pleat', name: 'The Relaxed Trouser', subtitle: 'Double-Pleat Straight Leg', category: 'Trousers',
    price: 42000, color: 'Olive', colorHex: '#555E3A', fit: 'Relaxed', badge: 'Best Seller',
    isNewArrival: true, isBestSeller: true, collections: ['Everyday Essentials', 'Street Staples'],
    description: 'A softly double-pleated trouser with extra room through the thigh and a clean straight drape.',
    fabric: '100% brushed cotton gabardine.', care: 'Machine wash cold. Press along pleat.',
    modelNote: 'Mid-to-high waist, relaxed seat.', gallery: ['pleat', 'essentials', 'tailoring'],
    styleWith: ['utility', 'tee', 'linen'], swatches: [
      { label: 'Olive', hex: '#555E3A', target: 'pleat' },
      { label: 'Ivory', hex: '#EFECE3', target: 'olive-utility-set' },
    ],
  },
  {
    key: 'tee', name: 'The Studio Tee', subtitle: 'Heavyweight Boxy Crew', category: 'Shirts',
    price: 24000, color: 'Ink Navy', colorHex: '#1D2940', fit: 'Boxy', badge: 'Essential',
    isNewArrival: true, isBestSeller: true, collections: ['Everyday Essentials', 'Street Staples'],
    description: 'A heavyweight cotton jersey tee cut with a boxy torso, dropped shoulders, and ribbed crew neck.',
    fabric: '100% ring-spun cotton jersey (260 GSM).', care: 'Machine wash cold with dark colors.',
    modelNote: 'Intentionally boxy. Size down for a closer fit.', gallery: ['tee', 'street', 'campaign'],
    styleWith: ['pleat', 'utility', 'olive-utility-set'], swatches: [
      { label: 'Ink Navy', hex: '#1D2940', target: 'tee' },
      { label: 'Burnt Orange', hex: '#CC4E18', target: 'utility' },
      { label: 'Sand', hex: '#CBB99B', target: 'linen' },
    ],
  },
  {
    key: 'linen', name: 'The Linen Camp Shirt', subtitle: 'Relaxed Open-Collar Shirt', category: 'Shirts',
    price: 38000, color: 'Sand', colorHex: '#CBB99B', fit: 'Relaxed', badge: 'New Arrival',
    isNewArrival: true, isBestSeller: true, collections: ['Everyday Essentials', 'Street Staples'],
    description: 'An airy short-sleeve linen shirt with a sculpted camp collar and relaxed straight hem.',
    fabric: '100% European-flax woven linen.', care: 'Cold gentle wash. Air dry on hanger.',
    modelNote: 'Easy open drape. True to size.', gallery: ['linen', 'tailoring', 'essentials'],
    styleWith: ['pleat', 'olive-utility-set', 'tee'], swatches: [
      { label: 'Sand', hex: '#CBB99B', target: 'linen' },
      { label: 'Burnt Orange', hex: '#CC4E18', target: 'utility' },
      { label: 'Ink Navy', hex: '#1D2940', target: 'tee' },
    ],
  },
  {
    key: 'cobalt-suit', name: 'The Cobalt Tailored Suit', subtitle: 'Structured Blazer & Trouser', category: 'Matching Sets',
    price: 98000, color: 'Cobalt', colorHex: '#1142B8', fit: 'Tailored', badge: 'Limited Edit',
    isNewArrival: true, isBestSeller: false, collections: ['In Full Color', 'The Occasion Edit'],
    description: 'Single-breasted sharp tailoring paired with fluid wide-leg trousers in signature cobalt.',
    fabric: '55% linen, 45% viscose tropical suiting.', care: 'Specialist dry clean recommended.',
    modelNote: 'Clean tailored shoulder. True to size.', gallery: ['cobalt', 'contrast', 'column'],
    styleWith: ['midi', 'terracotta-drape', 'tee'], swatches: [
      { label: 'Cobalt', hex: '#1142B8', target: 'cobalt-suit' },
      { label: 'Sand', hex: '#CBB99B', target: 'sand-tailoring' },
    ],
  },
  {
    key: 'marigold-wrap', name: 'The Butter Tie Dress', subtitle: 'Knotted-Waist Midi Dress', category: 'Dresses',
    price: 68000, color: 'Cream', colorHex: '#ECE0AD', fit: 'Fitted', badge: 'New Arrival',
    isNewArrival: true, isBestSeller: false, collections: ['The Occasion Edit'],
    description: 'Architectural elbow sleeves meet a sculpted knot waist and full midi skirt in sunlit cream.',
    fabric: '100% structured cotton sateen.', care: 'Cold hand wash or dry clean.',
    modelNote: 'Defined waist with relaxed sleeve.', gallery: ['dress', 'occasion', 'midi'],
    styleWith: ['sand-tailoring', 'cobalt-suit'], swatches: [
      { label: 'Cream', hex: '#ECE0AD', target: 'marigold-wrap' },
      { label: 'Ivory', hex: '#EFECE3', target: 'midi' },
    ],
  },
  {
    key: 'terracotta-drape', name: 'The Drape One-Shoulder Top', subtitle: 'Sculpted Editorial Top', category: 'Shirts',
    price: 34000, color: 'Burnt Orange', colorHex: '#CC4E18', fit: 'Tailored', badge: 'Limited Edit',
    isNewArrival: true, isBestSeller: false, collections: ['In Full Color', 'The Occasion Edit'],
    description: 'Asymmetric statement top with generous pleated fabric gathered precisely at the shoulder.',
    fabric: 'Structured cotton-poplin blend.', care: 'Dry clean or cold hand wash.',
    modelNote: 'Tailored through torso.', gallery: ['studio', 'campaign-mobile', 'contrast'],
    styleWith: ['olive-utility-set', 'pleat', 'cobalt-suit'], swatches: [
      { label: 'Burnt Orange', hex: '#CC4E18', target: 'terracotta-drape' },
      { label: 'Ink Navy', hex: '#1D2940', target: 'tee' },
    ],
  },
  {
    key: 'ivory-pleat-set', name: 'The Lagos Evening Gown', subtitle: 'Textured Cotton Maxi', category: 'Dresses',
    price: 86000, color: 'Ivory', colorHex: '#EFECE3', fit: 'Fitted', badge: 'Signature Piece',
    isNewArrival: false, isBestSeller: true, collections: ['The Occasion Edit'],
    description: 'Deep V-neckline, structured wide waistband, and layered sweeping skirt crafted from textured ivory cotton.',
    fabric: '100% textured slub cotton.', care: 'Specialist dry clean recommended.',
    modelNote: 'Cinched waist with full skirt.', gallery: ['occasion', 'midi', 'dress'],
    styleWith: ['sand-tailoring', 'cobalt-suit'], swatches: [
      { label: 'Ivory', hex: '#EFECE3', target: 'ivory-pleat-set' },
      { label: 'Cream', hex: '#ECE0AD', target: 'marigold-wrap' },
    ],
  },
  {
    key: 'sand-tailoring', name: 'The Sand Linen Suit', subtitle: 'Relaxed Double-Pleat Set', category: 'Matching Sets',
    price: 92000, color: 'Sand', colorHex: '#CBB99B', fit: 'Tailored', badge: 'Campaign Feature',
    isNewArrival: false, isBestSeller: true, collections: ['Everyday Essentials', 'The Occasion Edit', 'Street Staples'],
    description: 'Unstructured sand-toned linen jacket paired with matching double-pleated wide trousers.',
    fabric: '100% breathable heavy linen weave.', care: 'Dry clean recommended.',
    modelNote: 'Relaxed draped shoulder.', gallery: ['tailoring', 'linen', 'essentials'],
    styleWith: ['tee', 'linen', 'pleat'], swatches: [
      { label: 'Sand', hex: '#CBB99B', target: 'sand-tailoring' },
      { label: 'Cobalt', hex: '#1142B8', target: 'cobalt-suit' },
    ],
  },
  {
    key: 'olive-utility-set', name: 'The Wide-Leg Ivory Trouser', subtitle: 'Fluid High-Rise Trouser', category: 'Trousers',
    price: 48000, color: 'Ivory', colorHex: '#EFECE3', fit: 'Relaxed', badge: 'New Arrival',
    isNewArrival: true, isBestSeller: false, collections: ['Everyday Essentials', 'Street Staples', 'The Occasion Edit'],
    description: 'High-waisted ivory trousers with crisp front creases and sweeping wide legs.',
    fabric: 'Midweight cotton-linen twill.', care: 'Gentle cold wash or dry clean.',
    modelNote: 'Long sweeping inseam.', gallery: ['essentials', 'campaign-mobile', 'campaign'],
    styleWith: ['utility', 'terracotta-drape', 'tee'], swatches: [
      { label: 'Ivory', hex: '#EFECE3', target: 'olive-utility-set' },
      { label: 'Olive', hex: '#555E3A', target: 'pleat' },
    ],
  },
];

const DEMO_STORIES = [
  {
    index: 0, slug: 'an-eye-for-color', key: 'street', title: 'An Eye for Color', eyebrow: 'Campaign Journal',
    readTime: '3 min read',
    excerpt: 'Color starts with what we see around us: painted walls, late afternoon light, and the way people dress in Lagos.',
    paragraphs: [
      'Color starts with what we see around us: sun-washed concrete walls, painted shutters across Yaba and Victoria Island, and late afternoon light bouncing off water.',
      'The first House of Colors campaign brings those everyday references into calm, wearable shapes.',
    ],
    featuredKeys: ['utility', 'linen', 'sand-tailoring'],
  },
  {
    index: 1, slug: 'made-to-mix', key: 'contrast', title: 'Made to Mix', eyebrow: 'Styling Notes',
    readTime: '2 min read',
    excerpt: 'Build an outfit around one strong color. Let the other pieces give it room.',
    paragraphs: [
      'Try a cobalt set with a crisp ivory layer, or throw a burnt-orange overshirt over relaxed olive trousers.',
      'Every collection shares one coherent palette so pieces across seasons speak naturally to one another.',
    ],
    featuredKeys: ['column', 'utility', 'olive-utility-set'],
  },
  {
    index: 2, slug: 'good-on-repeat', key: 'essentials', title: 'Good on Repeat', eyebrow: 'Wardrobe Design',
    readTime: '3 min read',
    excerpt: 'The layers and relaxed shapes we wear again and again.',
    paragraphs: [
      'When we design an everyday piece, we think first about what you will wear it with tomorrow morning.',
    ],
    featuredKeys: ['pleat', 'tee', 'linen'],
  },
  {
    index: 3, slug: 'a-reason-to-dress-up', key: 'dress', title: 'A Reason to Dress Up', eyebrow: 'The Occasion Edit',
    readTime: '2 min read',
    excerpt: 'A closer look at the shapes and shades in the Occasion Edit.',
    paragraphs: [
      'The Occasion Edit brings together luminous ivory cottons, warm sunlit cream, and saturated tailoring.',
    ],
    featuredKeys: ['midi', 'marigold-wrap', 'ivory-pleat-set'],
  },
  {
    index: 4, slug: 'behind-the-campaign', key: 'studio', title: 'Behind the Campaign', eyebrow: 'Studio Notes',
    readTime: '3 min read',
    excerpt: 'The light, colors, and silhouettes that shaped our latest lookbook.',
    paragraphs: [
      'Deep shadows and raw warm concrete provided the quietest possible backdrop for cobalt and burnt orange.',
    ],
    featuredKeys: ['terracotta-drape', 'cobalt-suit', 'column'],
  },
];

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Set MONGODB_URI in server/.env before running npm run seed.');
    process.exit(1);
  }

  for (const col of DEMO_COLLECTIONS) {
    await Collection.findOneAndUpdate({ id: col.id }, { $set: col }, { upsert: true });
  }
  for (const prod of DEMO_PRODUCTS) {
    await Product.findOneAndUpdate({ key: prod.key }, { $set: { ...prod, isDemoData: true } }, { upsert: true });
  }
  for (const story of DEMO_STORIES) {
    await Story.findOneAndUpdate({ index: story.index }, { $set: story }, { upsert: true });
  }

  const promos = [
    { code: 'COLOR10', description: '10% off preview order', type: 'percent', value: 10, minSubtotal: 0, isActive: true },
    { code: 'WELCOME10', description: '10% off first order', type: 'percent', value: 10, minSubtotal: 20000, isActive: true },
  ];
  for (const p of promos) {
    await PromoCode.findOneAndUpdate({ code: p.code }, { $set: p }, { upsert: true });
  }

  const adminEmail = env.admin.email.toLowerCase();
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: env.admin.name,
      email: adminEmail,
      passwordHash: await User.hashPassword(env.admin.password),
      role: 'admin',
      isVerified: true,
    });
    console.log(`[Seed] Created admin user: ${adminEmail}`);
  } else {
    console.log(`[Seed] Admin user already exists: ${adminEmail}`);
  }

  console.log(
    `[Seed] Complete: ${DEMO_PRODUCTS.length} products, ${DEMO_COLLECTIONS.length} collections, ${DEMO_STORIES.length} stories, ${promos.length} promos.`
  );
  await disconnectDB();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
