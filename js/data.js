const assetFiles = import.meta.glob('../assets/images/house-of-colors/*.{webp,svg,png}', {
  eager: true,
  import: 'default',
  query: '?url',
});

export const asset = (filename) => {
  const key = `../assets/images/house-of-colors/${filename}`;
  return assetFiles[key] || `./assets/images/house-of-colors/${filename}`;
};

export const img = (key) =>
  /^(?:https?:|data:|\/)/i.test(String(key || '')) ? key : asset(`${key}.webp`);
export const logoMark = () => asset('brand-logo-mark.png');
export const logoWordmark = () => asset('brand-logo.png');

export const CATEGORIES = ['Shirts', 'Trousers', 'Dresses', 'Matching Sets'];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const FITS = ['Boxy', 'Relaxed', 'Tailored', 'Fitted'];

export const COLLECTIONS = [
  {
    id: 'in-full-color',
    name: 'In Full Color',
    eyebrow: 'Signature Campaign',
    tagline: 'Saturated cobalt and burnt orange, cut in easy architectural shapes.',
    image: 'contrast',
    heroImage: 'campaign',
    description:
      'Built around Lagos sunlight and painted concrete, In Full Color pairs two fearless primaries with calm neutrals so every piece wears effortlessly alone or head-to-toe.',
  },
  {
    id: 'everyday-essentials',
    name: 'Everyday Essentials',
    eyebrow: 'Core Wardrobe',
    tagline: 'Relaxed trousers, heavyweight tees, and breathable linen made for repeat wear.',
    image: 'essentials',
    heroImage: 'tailoring',
    description:
      'Designed around what you reach for tomorrow morning. Breathable natural fibers, generous drape, and grounded earth tones that anchor any statement piece.',
  },
  {
    id: 'occasion-edit',
    name: 'The Occasion Edit',
    eyebrow: 'Evening & Events',
    tagline: 'Distinctive dresses and coordinated tailoring worth making plans for.',
    image: 'occasion',
    heroImage: 'dress',
    description:
      'Clean necklines, crisp cotton poplin, and fluid tailoring that let the silhouette do the talking—no heavy styling required.',
  },
  {
    id: 'street-staples',
    name: 'Street Staples',
    eyebrow: 'Lagos Lookbook',
    tagline: 'Easy layers, crisp utility pockets, and sharp volume for movement through the city.',
    image: 'street',
    heroImage: 'street',
    description:
      'Informed by the way Lagos dresses between studio and late afternoon: crisp shirting thrown open over tees, wide pleated legs, and zero fuss.',
  },
];

export function replaceCollections(items) {
  COLLECTIONS.splice(0, COLLECTIONS.length, ...items);
}

export const COLOR_SWATCHES = {
  'Burnt Orange': '#CC4E18',
  Cobalt: '#1142B8',
  Ivory: '#EFECE3',
  Olive: '#555E3A',
  'Ink Navy': '#1D2940',
  Sand: '#CBB99B',
  Cream: '#ECE0AD',
};

export const PRICE_RANGES = [
  { id: 'under-35', label: 'Under ₦35,000', min: 0, max: 34999 },
  { id: '35-55', label: '₦35,000 – ₦55,000', min: 35000, max: 55000 },
  { id: '55-80', label: '₦55,000 – ₦80,000', min: 55001, max: 80000 },
  { id: 'over-80', label: 'Over ₦80,000', min: 80001, max: Infinity },
];

export const products = [
  {
    key: 'utility',
    name: 'The Utility Overshirt',
    subtitle: 'Heavyweight Cotton Layer',
    category: 'Shirts',
    price: 44000,
    color: 'Burnt Orange',
    colorHex: COLOR_SWATCHES['Burnt Orange'],
    swatches: [
      { label: 'Burnt Orange', hex: COLOR_SWATCHES['Burnt Orange'], target: 'utility' },
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'linen' },
      { label: 'Ink Navy', hex: COLOR_SWATCHES['Ink Navy'], target: 'tee' },
    ],
    fit: 'Boxy',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['In Full Color', 'Everyday Essentials', 'Street Staples'],
    badge: 'Best Seller',
    isNew: true,
    isBestSeller: true,
    description:
      'A boxy cotton overshirt with roomy patch pockets and tonal matte buttons. Wear it open over a crisp tee or button it up on its own for structured warmth.',
    fabric: '100% combed cotton twill (290 GSM). Pre-washed for a soft, lived-in hand feel.',
    care: 'Machine wash cold inside out with similar colors. Hang dry in shade. Warm iron if needed.',
    origin: 'Designed & finished in Lagos, Nigeria.',
    modelNote: 'Relaxed, boxy silhouette. Take your normal size for layering or size down for a closer fit.',
    gallery: ['utility', 'street', 'campaign'],
    styleWith: ['pleat', 'tee', 'linen'],
    storyIndex: 1,
  },
  {
    key: 'column',
    name: 'The Cobalt Set',
    subtitle: 'Coordinated Shirt & Trouser',
    category: 'Matching Sets',
    price: 78000,
    color: 'Cobalt',
    colorHex: COLOR_SWATCHES.Cobalt,
    swatches: [
      { label: 'Cobalt', hex: COLOR_SWATCHES.Cobalt, target: 'column' },
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'sand-tailoring' },
    ],
    fit: 'Relaxed',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['In Full Color', 'The Occasion Edit'],
    badge: 'New Arrival',
    isNew: true,
    isBestSeller: true,
    description:
      'A relaxed crisp button-up and a straight-leg pleated trouser in the same vivid cobalt blue. Wear them together for a single column of color or style each piece separately.',
    fabric: '68% breathable cotton, 32% woven linen blend with subtle crispness.',
    care: 'Gentle cold wash or dry clean to preserve deep pigment richness.',
    origin: 'Designed & tailored in Lagos, Nigeria.',
    modelNote: 'Full-length straight leg with comfortable mid-to-high rise. True to size.',
    gallery: ['column', 'cobalt', 'contrast'],
    styleWith: ['midi', 'terracotta-drape', 'utility'],
    storyIndex: 1,
  },
  {
    key: 'midi',
    name: 'The Ivory Midi Dress',
    subtitle: 'Cotton Poplin Sundress',
    category: 'Dresses',
    price: 62500,
    color: 'Ivory',
    colorHex: COLOR_SWATCHES.Ivory,
    swatches: [
      { label: 'Ivory', hex: COLOR_SWATCHES.Ivory, target: 'midi' },
      { label: 'Cream', hex: COLOR_SWATCHES.Cream, target: 'marigold-wrap' },
    ],
    fit: 'Fitted',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['The Occasion Edit', 'Everyday Essentials'],
    badge: 'Best Seller',
    isNew: true,
    isBestSeller: true,
    description:
      'A sleeveless cotton midi featuring a clean square neckline, fitted bodice, and softly flared skirt that moves effortlessly from daytime gatherings to evening dinners.',
    fabric: '100% crisp organic cotton poplin, fully lined in breathable cotton voile.',
    care: 'Cold gentle cycle or dry clean. Steam lightly to keep the skirt drape airy.',
    origin: 'Designed & crafted in Lagos, Nigeria.',
    modelNote: 'Fitted through the bust and waist with an easy A-line skirt. True to size.',
    gallery: ['midi', 'occasion', 'dress'],
    styleWith: ['cobalt-suit', 'utility', 'sand-tailoring'],
    storyIndex: 3,
  },
  {
    key: 'pleat',
    name: 'The Relaxed Trouser',
    subtitle: 'Double-Pleat Straight Leg',
    category: 'Trousers',
    price: 42000,
    color: 'Olive',
    colorHex: COLOR_SWATCHES.Olive,
    swatches: [
      { label: 'Olive', hex: COLOR_SWATCHES.Olive, target: 'pleat' },
      { label: 'Ivory', hex: COLOR_SWATCHES.Ivory, target: 'olive-utility-set' },
    ],
    fit: 'Relaxed',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['Everyday Essentials', 'Street Staples'],
    badge: 'Best Seller',
    isNew: true,
    isBestSeller: true,
    description:
      'A softly double-pleated trouser with extra room through the thigh and a clean, straight drape down to the hem. Pairs naturally with bold color or quiet neutrals.',
    fabric: '100% midweight brushed cotton gabardine with natural crease resistance.',
    care: 'Machine wash cold. Tumble dry low or line dry. Press gently along the pleat.',
    origin: 'Designed & tailored in Lagos, Nigeria.',
    modelNote: 'Mid-to-high waist with relaxed seat and leg. Take your usual waist size.',
    gallery: ['pleat', 'essentials', 'tailoring'],
    styleWith: ['utility', 'tee', 'linen'],
    storyIndex: 2,
  },
  {
    key: 'tee',
    name: 'The Studio Tee',
    subtitle: 'Heavyweight Boxy Crew',
    category: 'Shirts',
    price: 24000,
    color: 'Ink Navy',
    colorHex: COLOR_SWATCHES['Ink Navy'],
    swatches: [
      { label: 'Ink Navy', hex: COLOR_SWATCHES['Ink Navy'], target: 'tee' },
      { label: 'Burnt Orange', hex: COLOR_SWATCHES['Burnt Orange'], target: 'utility' },
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'linen' },
    ],
    fit: 'Boxy',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['Everyday Essentials', 'Street Staples'],
    badge: 'Essential',
    isNew: true,
    isBestSeller: true,
    description:
      'A heavyweight cotton jersey tee cut with a boxy torso, dropped shoulders, and a thick ribbed crew neck that holds its shape wash after wash.',
    fabric: '100% ring-spun cotton jersey (260 GSM). Soft matte finish.',
    care: 'Machine wash cold with dark colors. Reshape while damp and dry flat.',
    origin: 'Designed & milled for Lagos weather.',
    modelNote: 'Intentionally boxy and slightly cropped. Size down for a standard fit.',
    gallery: ['tee', 'street', 'campaign'],
    styleWith: ['pleat', 'utility', 'olive-utility-set'],
    storyIndex: 2,
  },
  {
    key: 'linen',
    name: 'The Linen Camp Shirt',
    subtitle: 'Relaxed Open-Collar Shirt',
    category: 'Shirts',
    price: 38000,
    color: 'Sand',
    colorHex: COLOR_SWATCHES.Sand,
    swatches: [
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'linen' },
      { label: 'Burnt Orange', hex: COLOR_SWATCHES['Burnt Orange'], target: 'utility' },
      { label: 'Ink Navy', hex: COLOR_SWATCHES['Ink Navy'], target: 'tee' },
    ],
    fit: 'Relaxed',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['Everyday Essentials', 'Street Staples'],
    badge: 'New Arrival',
    isNew: true,
    isBestSeller: true,
    description:
      'An airy short-sleeve linen shirt with a sculpted camp collar, single chest pocket, and relaxed straight hem built for humid afternoons and layered evenings.',
    fabric: '100% European-flax woven linen, enzyme-washed for natural softness.',
    care: 'Cold gentle wash. Air dry on hanger to embrace effortless linen texture.',
    origin: 'Designed & finished in Lagos, Nigeria.',
    modelNote: 'Easy, open drape through the shoulders and chest. True to size.',
    gallery: ['linen', 'tailoring', 'essentials'],
    styleWith: ['pleat', 'olive-utility-set', 'tee'],
    storyIndex: 0,
  },
  {
    key: 'cobalt-suit',
    name: 'The Cobalt Tailored Suit',
    subtitle: 'Structured Blazer & Trouser',
    category: 'Matching Sets',
    price: 98000,
    color: 'Cobalt',
    colorHex: COLOR_SWATCHES.Cobalt,
    swatches: [
      { label: 'Cobalt', hex: COLOR_SWATCHES.Cobalt, target: 'cobalt-suit' },
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'sand-tailoring' },
    ],
    fit: 'Tailored',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['In Full Color', 'The Occasion Edit'],
    badge: 'Limited Edit',
    isNew: true,
    isBestSeller: false,
    description:
      'Single-breasted sharp tailoring paired with fluid wide-leg trousers in signature House of Colors cobalt. Finished with tonal covered buttons and soft shoulder framing.',
    fabric: 'Midweight tropical suiting blend (55% linen, 45% viscose) with breathable Bemberg lining.',
    care: 'Specialist dry clean recommended.',
    origin: 'Small-batch tailored in Lagos, Nigeria.',
    modelNote: 'Clean tailored shoulder with elongated trouser hem. True to size.',
    gallery: ['cobalt', 'contrast', 'column'],
    styleWith: ['midi', 'terracotta-drape', 'tee'],
    storyIndex: 4,
  },
  {
    key: 'marigold-wrap',
    name: 'The Butter Tie Dress',
    subtitle: 'Knotted-Waist Midi Dress',
    category: 'Dresses',
    price: 68000,
    color: 'Cream',
    colorHex: COLOR_SWATCHES.Cream,
    swatches: [
      { label: 'Cream', hex: COLOR_SWATCHES.Cream, target: 'marigold-wrap' },
      { label: 'Ivory', hex: COLOR_SWATCHES.Ivory, target: 'midi' },
    ],
    fit: 'Fitted',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['The Occasion Edit'],
    badge: 'New Arrival',
    isNew: true,
    isBestSeller: false,
    description:
      'Architectural elbow sleeves meet a sculpted knot waist and full midi skirt in warm sunlit cream. Made for courtyard celebrations and late-afternoon light.',
    fabric: '100% structured cotton sateen with gentle natural sheen.',
    care: 'Cold hand wash or dry clean. Steam to restore full skirt volume.',
    origin: 'Designed & finished in Lagos, Nigeria.',
    modelNote: 'Defined waist with relaxed sleeve. Choose your standard size.',
    gallery: ['dress', 'occasion', 'midi'],
    styleWith: ['sand-tailoring', 'cobalt-suit'],
    storyIndex: 3,
  },
  {
    key: 'terracotta-drape',
    name: 'The Drape One-Shoulder Top',
    subtitle: 'Sculpted Editorial Top',
    category: 'Shirts',
    price: 34000,
    color: 'Burnt Orange',
    colorHex: COLOR_SWATCHES['Burnt Orange'],
    swatches: [
      { label: 'Burnt Orange', hex: COLOR_SWATCHES['Burnt Orange'], target: 'terracotta-drape' },
      { label: 'Ink Navy', hex: COLOR_SWATCHES['Ink Navy'], target: 'tee' },
    ],
    fit: 'Tailored',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['In Full Color', 'The Occasion Edit'],
    badge: 'Limited Edit',
    isNew: true,
    isBestSeller: false,
    description:
      'Cut with generous pleated fabric gathered precisely at the shoulder, this asymmetric statement top captures warm burnt-orange pigment in dramatic evening light.',
    fabric: 'Structured cotton-poplin blend with concealed side zip for a crisp silhouette.',
    care: 'Dry clean or delicate cold hand wash. Steam lightly.',
    origin: 'Designed & tailored in Lagos, Nigeria.',
    modelNote: 'Tailored through the torso with sculptural volume at the shoulder.',
    gallery: ['studio', 'campaign-mobile', 'contrast'],
    styleWith: ['olive-utility-set', 'pleat', 'cobalt-suit'],
    storyIndex: 4,
  },
  {
    key: 'ivory-pleat-set',
    name: 'The Lagos Evening Gown',
    subtitle: 'Textured Cotton Maxi',
    category: 'Dresses',
    price: 86000,
    color: 'Ivory',
    colorHex: COLOR_SWATCHES.Ivory,
    swatches: [
      { label: 'Ivory', hex: COLOR_SWATCHES.Ivory, target: 'ivory-pleat-set' },
      { label: 'Cream', hex: COLOR_SWATCHES.Cream, target: 'marigold-wrap' },
    ],
    fit: 'Fitted',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['The Occasion Edit'],
    badge: 'Signature Piece',
    isNew: false,
    isBestSeller: true,
    description:
      'Deep V-neckline, structured wide waistband, and layered sweeping skirt crafted from crisp textured ivory cotton. Minimal hardware for unmistakable presence.',
    fabric: '100% textured slub cotton with breathable organza-backed hem.',
    care: 'Specialist dry clean recommended.',
    origin: 'Atelier-finished in Lagos, Nigeria.',
    modelNote: 'Cinched waist with generous full skirt length. True to size.',
    gallery: ['occasion', 'midi', 'dress'],
    styleWith: ['sand-tailoring', 'cobalt-suit'],
    storyIndex: 3,
  },
  {
    key: 'sand-tailoring',
    name: 'The Sand Linen Suit',
    subtitle: 'Relaxed Double-Pleat Set',
    category: 'Matching Sets',
    price: 92000,
    color: 'Sand',
    colorHex: COLOR_SWATCHES.Sand,
    swatches: [
      { label: 'Sand', hex: COLOR_SWATCHES.Sand, target: 'sand-tailoring' },
      { label: 'Cobalt', hex: COLOR_SWATCHES.Cobalt, target: 'cobalt-suit' },
    ],
    fit: 'Tailored',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['Everyday Essentials', 'The Occasion Edit', 'Street Staples'],
    badge: 'Campaign Feature',
    isNew: false,
    isBestSeller: true,
    description:
      'Unstructured sand-toned linen jacket paired with matching double-pleated wide trousers. Built for Lagos dusk light and effortless day-to-night layering.',
    fabric: '100% breathable heavy linen weave, half-lined for airflow.',
    care: 'Dry clean recommended. Steam vertically between wears.',
    origin: 'Tailored in Lagos, Nigeria.',
    modelNote: 'Relaxed, slightly draped shoulder and full straight trouser leg.',
    gallery: ['tailoring', 'linen', 'essentials'],
    styleWith: ['tee', 'linen', 'pleat'],
    storyIndex: 0,
  },
  {
    key: 'olive-utility-set',
    name: 'The Wide-Leg Ivory Trouser',
    subtitle: 'Fluid High-Rise Trouser',
    category: 'Trousers',
    price: 48000,
    color: 'Ivory',
    colorHex: COLOR_SWATCHES.Ivory,
    swatches: [
      { label: 'Ivory', hex: COLOR_SWATCHES.Ivory, target: 'olive-utility-set' },
      { label: 'Olive', hex: COLOR_SWATCHES.Olive, target: 'pleat' },
    ],
    fit: 'Relaxed',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    collections: ['Everyday Essentials', 'Street Staples', 'The Occasion Edit'],
    badge: 'New Arrival',
    isNew: true,
    isBestSeller: false,
    description:
      'High-waisted ivory trousers with crisp front creases and sweeping wide legs designed to anchor cobalt, burnt orange, and warm earth separates.',
    fabric: 'Midweight cotton-linen twill, opaque finish with smooth pocket bags.',
    care: 'Gentle cold wash or dry clean. Press creases inside out.',
    origin: 'Designed & tailored in Lagos, Nigeria.',
    modelNote: 'Long sweeping inseam engineered to sit cleanly over flats or heels.',
    gallery: ['essentials', 'campaign-mobile', 'campaign'],
    styleWith: ['utility', 'terracotta-drape', 'tee'],
    storyIndex: 1,
  },
];

export const stories = [
  {
    index: 0,
    key: 'street',
    title: 'An Eye for Color',
    eyebrow: 'Campaign Journal',
    readTime: '3 min read',
    excerpt:
      'Color starts with what we see around us: painted walls, late afternoon light, and the way people dress in Lagos.',
    paragraphs: [
      'Color starts with what we see around us: sun-washed concrete walls, painted shutters across Yaba and Victoria Island, late afternoon light bouncing off water, and the unmistakable confidence of how people dress in Lagos.',
      'The first House of Colors campaign brings those everyday references into calm, wearable shapes. Rather than hiding bold shades behind heavy prints, we let pure cobalt, burnt orange, olive, sand, and ivory stand cleanly on their own.',
      'When proportions stay relaxed and fabrics breathe naturally in warm weather, saturated color stops feeling reserved for special occasions—it becomes part of your daily uniform.',
    ],
    featuredKeys: ['utility', 'linen', 'sand-tailoring'],
  },
  {
    index: 1,
    key: 'contrast',
    title: 'Made to Mix',
    eyebrow: 'Styling Notes',
    readTime: '2 min read',
    excerpt: 'Build an outfit around one strong color. Let the other pieces give it room.',
    paragraphs: [
      'Try a cobalt set with a crisp ivory layer, or throw a burnt-orange overshirt over relaxed olive trousers. A strong color works best when the rest of the outfit gives it room to breathe.',
      'We build every collection on a shared palette so pieces bought across seasons still speak to one another. Neutral foundations like Sand, Ivory, and Ink Navy act as anchors for brighter focal points.',
      'Start with two tones, balance weight between top and trouser, and let clean seams keep the look composed.',
    ],
    featuredKeys: ['column', 'utility', 'olive-utility-set'],
  },
  {
    index: 2,
    key: 'essentials',
    title: 'Good on Repeat',
    eyebrow: 'Wardrobe Design',
    readTime: '3 min read',
    excerpt: 'The layers and relaxed shapes we wear again and again.',
    paragraphs: [
      'When we design an everyday piece, we think first about what you’ll wear it with tomorrow morning—and six months from now. A roomy pleated trouser and a heavyweight boxy tee are the most honest place to start.',
      'By focusing on fabric density, collar recovery, and generous armhole geometry, our essentials carry clean structure through repeat washes without stiffness.',
      'Dress them up with structured tailoring or pair them with open linen shirting for easy weekend movement.',
    ],
    featuredKeys: ['pleat', 'tee', 'linen'],
  },
  {
    index: 3,
    key: 'dress',
    title: 'A Reason to Dress Up',
    eyebrow: 'The Occasion Edit',
    readTime: '2 min read',
    excerpt: 'A closer look at the shapes and shades in the Occasion Edit.',
    paragraphs: [
      'The Occasion Edit brings together luminous ivory cottons, warm sunlit cream, and saturated tailoring built for celebrations and long evening dinners.',
      'Because the silhouettes carry deliberate volume—sculpted knot waists, crisp square necklines, full A-line hems—the rest of the outfit stays effortless.',
      'Keep accessories quiet, choose footwear built to move in, and let natural texture lead in low golden light.',
    ],
    featuredKeys: ['midi', 'marigold-wrap', 'ivory-pleat-set'],
  },
  {
    index: 4,
    key: 'studio',
    title: 'Behind the Campaign',
    eyebrow: 'Studio Notes',
    readTime: '3 min read',
    excerpt: 'The light, colors, and silhouettes that shaped our latest lookbook.',
    paragraphs: [
      'Deep shadows and raw warm concrete provided the quietest possible backdrop for the campaign’s two loudest colors: saturated cobalt and burnt orange.',
      'Shot across golden hour in Lagos, every frame focuses on how pigment shifts between direct sunlight and architectural shade—from glowing vermilion drape to velvety midnight navy.',
      'The result is a lookbook rooted in real city architecture, calm posture, and garments made to be lived in.',
    ],
    featuredKeys: ['terracotta-drape', 'cobalt-suit', 'column'],
  },
];

export function replaceStories(items) {
  stories.splice(0, stories.length, ...items);
}

export const BRAND_PALETTE = [
  { name: 'Cobalt', hex: '#1142B8', note: 'Electric primary from Lagos skies & tailoring.' },
  { name: 'Burnt Orange', hex: '#CC4E18', note: 'Sun-baked terracotta and late afternoon heat.' },
  { name: 'Ink Navy', hex: '#0C2848', note: 'Grounded architectural shadow and brand core.' },
  { name: 'Olive', hex: '#555E3A', note: 'Quiet tropical foliage balancing bright tops.' },
  { name: 'Sand', hex: '#CBB99B', note: 'Raw concrete, coastal stone, and unbleached linen.' },
  { name: 'Ivory', hex: '#EFECE3', note: 'Clean breathing room for expressive color.' },
];

export const FAQS = [
  {
    group: 'Orders',
    q: 'Can I place a real order on this storefront?',
    a: 'Sample products are for browsing only and cannot be purchased. Live products can be ordered through checkout when payment processing is available.',
  },
  {
    group: 'Sizing & Fit',
    q: 'How do House of Colors garments fit?',
    a: 'Our shirts and tees are cut with a relaxed, boxy proportion for airflow and easy layering. Trousers feature double pleats with room through the thigh, while Occasion dresses are tailored closer through the bodice. Check the full Size Guide for garment guidance.',
  },
  {
    group: 'Sizing & Fit',
    q: 'What sizes are available?',
    a: 'Product sizes and availability are shown on each product page. Check the Size Guide for general garment measurements.',
  },
  {
    group: 'Shipping & Returns',
    q: 'Where do you deliver?',
    a: 'Available delivery areas, fees, and estimated timelines are displayed on the Shipping & Returns page and at checkout. Final delivery timing depends on the selected service.',
  },
  {
    group: 'Care & Fabrics',
    q: 'How should I care for bold dyed garments?',
    a: 'Wash vibrant colors (Cobalt and Burnt Orange) cold inside out with similar tones to preserve pigment depth. Line drying in the shade helps cotton twill and linen keep their shape and rich finish longer.',
  },
];

export const SIZE_CHART = {
  tops: {
    label: 'Shirts, Tees & Tops',
    headers: ['Size', 'Chest', 'Shoulder', 'Length'],
    rowsCm: [
      ['XS', '92 cm', '44 cm', '66 cm'],
      ['S', '98 cm', '46 cm', '68 cm'],
      ['M', '104 cm', '48 cm', '70 cm'],
      ['L', '110 cm', '50 cm', '72 cm'],
      ['XL', '118 cm', '52 cm', '74 cm'],
    ],
    rowsIn: [
      ['XS', '36.2"', '17.3"', '26.0"'],
      ['S', '38.6"', '18.1"', '26.8"'],
      ['M', '40.9"', '18.9"', '27.6"'],
      ['L', '43.3"', '19.7"', '28.3"'],
      ['XL', '46.5"', '20.5"', '29.1"'],
    ],
  },
  trousers: {
    label: 'Trousers & Tailored Bottoms',
    headers: ['Size', 'Waist', 'Hip', 'Inseam'],
    rowsCm: [
      ['XS', '72 cm', '96 cm', '76 cm'],
      ['S', '78 cm', '102 cm', '78 cm'],
      ['M', '84 cm', '108 cm', '79 cm'],
      ['L', '90 cm', '114 cm', '80 cm'],
      ['XL', '96 cm', '120 cm', '81 cm'],
    ],
    rowsIn: [
      ['XS', '28.3"', '37.8"', '29.9"'],
      ['S', '30.7"', '40.2"', '30.7"'],
      ['M', '33.1"', '42.5"', '31.1"'],
      ['L', '35.4"', '44.9"', '31.5"'],
      ['XL', '37.8"', '47.2"', '31.9"'],
    ],
  },
  dresses: {
    label: 'Dresses',
    headers: ['Size', 'Bust', 'Waist', 'Length'],
    rowsCm: [
      ['XS', '82 cm', '66 cm', '118 cm'],
      ['S', '88 cm', '72 cm', '120 cm'],
      ['M', '94 cm', '78 cm', '122 cm'],
      ['L', '100 cm', '84 cm', '124 cm'],
      ['XL', '108 cm', '92 cm', '126 cm'],
    ],
    rowsIn: [
      ['XS', '32.3"', '26.0"', '46.5"'],
      ['S', '34.6"', '28.3"', '47.2"'],
      ['M', '37.0"', '30.7"', '48.0"'],
      ['L', '39.4"', '33.1"', '48.8"'],
      ['XL', '42.5"', '36.2"', '49.6"'],
    ],
  },
};

export function replaceProducts(items) {
  const normalized = items.map((product) => ({
    ...product,
    isNew: product.isNew ?? product.isNewArrival ?? false,
    gallery:
      product.gallery?.length
        ? product.gallery
        : (product.media || []).map((image) => image.url).filter(Boolean),
  }));
  products.splice(0, products.length, ...normalized);
}

export const getProduct = (key) => products.find((p) => p.key === key);
export const getCollection = (id) => COLLECTIONS.find((c) => c.id === id);
export const getStory = (idx) => stories.find((s) => s.index === Number(idx));
