import { getProduct } from './data.js';

const STORAGE_KEY = 'hoc_storefront_v1';
const AUTH_KEY = 'hoc_auth_v1';

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStorage(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

const persisted = readJson(STORAGE_KEY);
const persistedAuth = readJson(AUTH_KEY);

export const state = {
  saved: new Set(Array.isArray(persisted.saved) ? persisted.saved.filter((k) => getProduct(k)) : []),
  bag: new Map(
    Array.isArray(persisted.bag)
      ? persisted.bag
          .map((row) => {
            const product = getProduct(row.key);
            if (!product || !row.size || !row.quantity) return null;
            return [`${row.key}-${row.size}`, { product, size: row.size, quantity: Number(row.quantity) }];
          })
          .filter(Boolean)
      : []
  ),
  newsletter: typeof persisted.newsletter === 'string' ? persisted.newsletter : '',
  newsletterPrefs: Array.isArray(persisted.newsletterPrefs) ? persisted.newsletterPrefs : ['New Arrivals'],
  promoCode: typeof persisted.promoCode === 'string' ? persisted.promoCode : '',
  promoDiscount: 0,
  authMode: 'login',
  resetToken: '',
  lastOrder: null,
  filters: {
    query: '',
    categories: new Set(),
    colors: new Set(),
    sizes: new Set(),
    fits: new Set(),
    collections: new Set(),
    priceRanges: new Set(),
    sort: 'featured',
    onlyNew: false,
    onlyBest: false,
  },
  catalogPage: 1,
  catalogPagination: null,
  catalogFacets: {},
  showFilters: true,
  sizeUnit: 'cm',
  selectedSize: '',
  activeGalleryIndex: 0,
  user: persistedAuth.user || null,
  apiOnline: false,
  demoCatalog: false,
  reviewsByProduct: new Map(),
};

export function setAuthUser(user) {
  state.user = user || null;
  try {
    const prev = readJson(AUTH_KEY);
    delete prev.accessToken;
    localStorage.setItem(AUTH_KEY, JSON.stringify({ ...prev, user: state.user }));
  } catch {
    // Ignore
  }
}

export function persistState() {
  writeStorage({
    saved: [...state.saved],
    bag: [...state.bag.values()].map((row) => ({
      key: row.product.key,
      size: row.size,
      quantity: row.quantity,
    })),
    newsletter: state.newsletter,
    newsletterPrefs: state.newsletterPrefs,
    promoCode: state.promoCode,
  });
}

export const money = (value) => `₦${Number(value).toLocaleString('en-NG')}`;

export const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const href = (route) => `#${encodeURI(route)}`;

export const bagCount = () => [...state.bag.values()].reduce((sum, row) => sum + row.quantity, 0);

export const bagSubtotal = () =>
  [...state.bag.values()].reduce((sum, row) => sum + row.quantity * row.product.price, 0);

export const bagDiscount = () => {
  if (state.apiOnline) return state.promoDiscount;
  const code = state.promoCode.trim().toUpperCase();
  if (code === 'COLOR10' || code === 'WELCOME10') return Math.round(bagSubtotal() * 0.1);
  return 0;
};

export const bagTotal = () => Math.max(0, bagSubtotal() - bagDiscount());

export function updateHeaderBadges() {
  const count = bagCount();
  const bagEl = document.querySelector('#hoc-bag');
  const badge = document.querySelector('#hoc-bag-count');
  if (bagEl) {
    bagEl.setAttribute('aria-label', `Shopping bag: ${count} ${count === 1 ? 'item' : 'items'}`);
    bagEl.setAttribute('title', `Bag Items: ${count}`);
  }
  if (badge) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  const favCount = state.saved.size;
  const favBadge = document.querySelector('#hoc-fav-count');
  const favEl = document.querySelector('[data-testid="favorite-button"]');
  if (favBadge) {
    favBadge.textContent = String(favCount);
    favBadge.hidden = favCount === 0;
  }
  if (favEl) {
    favEl.setAttribute('aria-label', `Wishlist: ${favCount} ${favCount === 1 ? 'saved item' : 'saved items'}`);
  }
}

let toastTimer = null;
export function showToast(message, actionLabel = '', actionHref = '') {
  const existing = document.querySelector('#hoc-toast');
  if (!existing) return;
  const actionHtml = actionLabel && actionHref
    ? `<a href="${href(actionHref)}" class="hoc-toast-action">${esc(actionLabel)}</a>`
    : '';
  existing.innerHTML = `<span>${esc(message)}</span>${actionHtml}`;
  existing.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    existing.classList.remove('is-visible');
  }, 3600);
}

export function resetFilters() {
  state.catalogPage = 1;
  state.catalogPagination = null;
  state.filters.query = '';
  state.filters.categories.clear();
  state.filters.colors.clear();
  state.filters.sizes.clear();
  state.filters.fits.clear();
  state.filters.collections.clear();
  state.filters.priceRanges.clear();
  state.filters.sort = 'featured';
  state.filters.onlyNew = false;
  state.filters.onlyBest = false;
}
