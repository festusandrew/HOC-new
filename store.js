import {
  CATEGORIES,
  getCollection,
  getProduct,
  getStory,
  img,
  products,
  replaceProducts,
  stories,
} from './js/data.js';
import { api, getApiToken, setApiToken } from './js/api.js';
import {
  getFilteredProducts,
  renderAboutPage,
  renderAccountPage,
  renderBagPage,
  renderCatalogPage,
  renderCatalogResultsHtml,
  renderCheckoutPage,
  renderCollectionsPage,
  renderHelpPage,
  renderNewsletterPage,
  renderOrderConfirmationPage,
  renderPrivacyPage,
  renderProductCard,
  renderProductPage,
  renderShippingPage,
  renderSizeGuidePage,
  renderStoryPage,
  renderTermsPage,
  renderWishlistPage,
} from './js/pages.js';
import {
  bagSubtotal,
  bagTotal,
  esc,
  href,
  money,
  persistState,
  resetFilters,
  setAuthUser,
  showToast,
  state,
  updateHeaderBadges,
} from './js/state.js';

const homeView = document.querySelector('#hoc-home-view');
const pageView = document.querySelector('#hoc-page-view');
const drawer = document.querySelector('#hoc-drawer');
const drawerBackdrop = document.querySelector('#hoc-drawer-backdrop');

const ROUTE_TITLES = {
  home: 'House of Colors | Contemporary Fashion',
  shop: 'Shop Clothing | House of Colors',
  'new-arrivals': 'New Arrivals | House of Colors',
  'best-sellers': 'Best Sellers | House of Colors',
  collections: 'Collections | House of Colors',
  about: 'About | House of Colors',
  bag: 'Shopping Bag | House of Colors',
  wishlist: 'Wishlist | House of Colors',
  checkout: 'Checkout | House of Colors',
  'order-confirmation': 'Order Confirmation | House of Colors',
  'reset-password': 'Reset Password | House of Colors',
  account: 'Account | House of Colors',
  newsletter: 'Newsletter | House of Colors',
  help: 'Contact & FAQs | House of Colors',
  shipping: 'Shipping & Returns | House of Colors',
  'size-guide': 'Size Guide | House of Colors',
  terms: 'Terms | House of Colors',
  privacy: 'Privacy Notice | House of Colors',
};

function populateHomeDynamicSections() {
  const newArrivalsSlider = document.querySelector('#hoc-home-new-arrivals');
  if (newArrivalsSlider) {
    newArrivalsSlider.innerHTML = products
      .filter((p) => p.isNew)
      .slice(0, 8)
      .map((p) => `<li>${renderProductCard(p)}</li>`)
      .join('');
  }

  const essentialsSlider = document.querySelector('#hoc-home-essentials');
  if (essentialsSlider) {
    essentialsSlider.innerHTML = ['tee', 'pleat', 'linen', 'utility']
      .map(getProduct)
      .filter(Boolean)
      .map((p) => `<li>${renderProductCard(p)}</li>`)
      .join('');
  }

  const bestSellersGrid = document.querySelector('#hoc-home-bestsellers');
  if (bestSellersGrid) {
    bestSellersGrid.innerHTML = products
      .filter((p) => p.isBestSeller)
      .slice(0, 6)
      .map((p) => `<li>${renderProductCard(p)}</li>`)
      .join('');
  }

  const storiesSlider = document.querySelector('#hoc-home-stories');
  if (storiesSlider) {
    storiesSlider.innerHTML = stories
      .map(
        (s) => `
          <li>
            <a class="hoc-story-card" href="${href(`story=${s.index}`)}">
              <div class="hoc-story-card-media">
                <img src="${img(s.key)}" alt="${esc(s.title)}" loading="lazy">
              </div>
              <h3>${esc(s.title)}</h3>
              <p>${esc(s.excerpt)}</p>
            </a>
          </li>`
      )
      .join('');
  }

  document.querySelectorAll('[data-hoc-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}

function setActiveNav(routeKey) {
  document.querySelectorAll('.desktop-category .menu-hover-trigger-link').forEach((link) => {
    const raw = (link.getAttribute('href') || '').replace(/^#/, '');
    const decoded = decodeURI(raw);
    link.classList.toggle('is-active', decoded === routeKey);
  });
}

function updateCatalogResultsOnly() {
  const results = document.querySelector('#hoc-plp-results');
  const countEl = document.querySelector('#hoc-plp-count');
  if (!results) return;
  const filtered = getFilteredProducts();
  results.innerHTML = renderCatalogResultsHtml(filtered);
  if (countEl) countEl.textContent = `(${filtered.length})`;
  syncFilterInputs();
}

function syncFilterInputs() {
  const f = state.filters;
  document.querySelectorAll('[data-filter-group]').forEach((input) => {
    const set = f[input.dataset.filterGroup];
    if (set instanceof Set) input.checked = set.has(input.value);
  });
  document.querySelectorAll('[data-filter-bool]').forEach((input) => {
    input.checked = Boolean(f[input.dataset.filterBool]);
  });
  document.querySelectorAll('[data-filter-toggle]').forEach((btn) => {
    const set = f[btn.dataset.filterToggle];
    const active = set instanceof Set && set.has(btn.dataset.filterValue);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const sortSelect = document.querySelector('#hoc-plp-sort');
  if (sortSelect) sortSelect.value = f.sort;
  const queryInput = document.querySelector('#hoc-plp-query');
  if (queryInput && document.activeElement !== queryInput) queryInput.value = f.query;
}

function renderRoute(rawHash, { scrollTop = true } = {}) {
  const clean = (rawHash || '').replace(/^#/, '');
  const view = (() => {
    try {
      return decodeURI(clean);
    } catch {
      return clean;
    }
  })();

  if (!view || view === 'home' || view === 'main-content') {
    homeView.hidden = false;
    pageView.hidden = true;
    pageView.innerHTML = '';
    populateHomeDynamicSections();
    document.title = ROUTE_TITLES.home;
    setActiveNav('');
    if (scrollTop && view !== 'main-content') window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }

  const sep = view.indexOf('=');
  const page = sep < 0 ? view : view.slice(0, sep);
  const arg = sep < 0 ? '' : view.slice(sep + 1);

  let html = '';
  let title = ROUTE_TITLES[page] || ROUTE_TITLES.home;
  let activeNavKey = view;

  if (page === 'shop') {
    resetFilters();
    if (arg && CATEGORIES.includes(arg)) {
      state.filters.categories.add(arg);
      html = renderCatalogPage({
        title: arg,
        subtitle: `Explore House of Colors ${arg.toLowerCase()} in expressive hues and easy silhouettes.`,
        breadcrumbLabel: arg,
      });
      title = `${arg} | House of Colors`;
      activeNavKey = `shop=${arg}`;
    } else {
      html = renderCatalogPage({
        title: 'All Clothing',
        subtitle: 'Contemporary Nigerian essentials, saturated sets, and effortless tailoring.',
        breadcrumbLabel: 'Shop',
      });
      activeNavKey = 'shop';
    }
  } else if (page === 'search') {
    resetFilters();
    state.filters.query = arg;
    html = renderCatalogPage({
      title: arg ? `Search: “${arg}”` : 'Search Catalog',
      subtitle: 'Filter by category, color, size, fit, or price.',
      breadcrumbLabel: 'Search',
    });
    title = arg ? `Search: ${arg} | House of Colors` : 'Search | House of Colors';
    activeNavKey = 'shop';
  } else if (page === 'new-arrivals') {
    resetFilters();
    state.filters.onlyNew = true;
    html = renderCatalogPage({
      title: 'New Arrivals',
      subtitle: 'The newest drops from the House of Colors Lagos studio.',
      breadcrumbLabel: 'New Arrivals',
    });
    activeNavKey = 'new-arrivals';
  } else if (page === 'best-sellers') {
    resetFilters();
    state.filters.onlyBest = true;
    html = renderCatalogPage({
      title: 'Best Sellers',
      subtitle: 'The pieces we reach for first—restocked in signature colors.',
      breadcrumbLabel: 'Best Sellers',
    });
    activeNavKey = 'best-sellers';
  } else if (page === 'collection') {
    resetFilters();
    const col = getCollection(arg);
    if (col) {
      state.filters.collections.add(col.name);
      html = renderCatalogPage({
        title: col.name,
        subtitle: col.tagline,
        breadcrumbLabel: col.name,
      });
      title = `${col.name} | House of Colors`;
      activeNavKey = 'collections';
    } else {
      html = renderCollectionsPage();
      title = ROUTE_TITLES.collections;
      activeNavKey = 'collections';
    }
  } else if (page === 'collections') {
    html = renderCollectionsPage();
    activeNavKey = 'collections';
  } else if (page === 'product') {
    const product = getProduct(arg);
    if (product) {
      state.activeGalleryIndex = 0;
      state.selectedSize = '';
      html = renderProductPage(product);
      title = `${product.name} | House of Colors`;
      activeNavKey = `shop=${product.category}`;
    } else {
      resetFilters();
      html = renderCatalogPage({
        title: 'All Clothing',
        subtitle: 'Piece not found—explore the full collection below.',
        breadcrumbLabel: 'Shop',
      });
    }
  } else if (page === 'story') {
    const story = getStory(arg);
    if (story) {
      html = renderStoryPage(story);
      title = `${story.title} | House of Colors`;
      activeNavKey = 'about';
    } else {
      html = renderAboutPage();
      activeNavKey = 'about';
    }
  } else if (page === 'bag') {
    html = renderBagPage();
  } else if (page === 'wishlist') {
    html = renderWishlistPage();
  } else if (page === 'checkout') {
    html = renderCheckoutPage();
  } else if (page === 'order-confirmation') {
    html = renderOrderConfirmationPage(state.lastOrder);
  } else if (page === 'about') {
    html = renderAboutPage();
  } else if (page === 'account') {
    html = renderAccountPage();
  } else if (page === 'reset-password') {
    state.authMode = 'reset';
    state.resetToken = arg;
    html = renderAccountPage();
  } else if (page === 'newsletter') {
    html = renderNewsletterPage();
  } else if (page === 'help') {
    html = renderHelpPage();
  } else if (page === 'shipping') {
    html = renderShippingPage();
  } else if (page === 'size-guide') {
    html = renderSizeGuidePage();
  } else if (page === 'terms') {
    html = renderTermsPage();
  } else if (page === 'privacy') {
    html = renderPrivacyPage();
  } else {
    homeView.hidden = false;
    pageView.hidden = true;
    pageView.innerHTML = '';
    populateHomeDynamicSections();
    document.title = ROUTE_TITLES.home;
    setActiveNav('');
    return;
  }

  homeView.hidden = true;
  pageView.hidden = false;
  pageView.innerHTML = html;
  document.title = title;
  setActiveNav(activeNavKey);
  renderTurnstileWidgets();
  if (page === 'checkout') void loadShippingOptions();
  if (page === 'product' && state.apiOnline && !state.demoCatalog) void loadProductReviews(arg);

  // Sync top search input when navigating to search
  const navSearch = document.querySelector('#gn-search-input');
  if (navSearch && page === 'search') navSearch.value = arg;

  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
}

function navigate(route) {
  const target = route ? `#${encodeURI(route)}` : '#';
  if (location.hash === target || (!route && !location.hash)) {
    renderRoute(target);
  } else {
    location.hash = target;
  }
}

function openDrawer() {
  if (!drawer || !drawerBackdrop) return;
  drawer.classList.add('is-open');
  drawerBackdrop.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  drawer.querySelector('button, a, input')?.focus();
}

function closeDrawer() {
  if (!drawer || !drawerBackdrop) return;
  drawer.classList.remove('is-open');
  drawerBackdrop.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function addItemToBag(productKey, size) {
  const product = getProduct(productKey);
  if (!product || !size) return;
  const rowKey = `${product.key}-${size}`;
  const existing = state.bag.get(rowKey);
  state.bag.set(rowKey, {
    product,
    size,
    quantity: (existing?.quantity || 0) + 1,
  });
  persistState();
  syncRemoteCart();
  updateHeaderBadges();
  showToast(`Added ${product.name} (${size}) to your bag`, 'View Bag', 'bag');
}

function toggleSaved(productKey, triggerBtn) {
  const product = getProduct(productKey);
  if (!product) return;
  const nowSaved = !state.saved.has(productKey);
  if (nowSaved) state.saved.add(productKey);
  else state.saved.delete(productKey);
  persistState();
  syncRemoteWishlist(productKey, nowSaved);
  updateHeaderBadges();

  document.querySelectorAll(`[data-save="${productKey}"]`).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(nowSaved));
    if (btn.classList.contains('hoc-card-fav')) {
      btn.setAttribute(
        'aria-label',
        `${nowSaved ? 'Remove' : 'Save'} ${product.name} ${nowSaved ? 'from' : 'to'} wishlist`
      );
      const path = btn.querySelector('svg');
      if (path) path.setAttribute('fill', nowSaved ? 'currentColor' : 'none');
    } else {
      btn.innerHTML = `${nowSaved ? 'Saved to Wishlist' : 'Favorite'} <svg width="18" height="18" viewBox="0 0 24 24" fill="${
        nowSaved ? 'currentColor' : 'none'
      }" aria-hidden="true"><path stroke="currentColor" stroke-width="1.6" d="M16.794 3.75c1.324 0 2.568.516 3.504 1.451a4.96 4.96 0 010 7.008L12 20.508l-8.299-8.299a4.96 4.96 0 010-7.007A4.923 4.923 0 017.205 3.75c1.324 0 2.568.516 3.504 1.451l.76.76.531.531.53-.531.76-.76a4.926 4.926 0 013.504-1.451"/></svg>`;
    }
  });

  showToast(
    nowSaved ? `Saved ${product.name} to Wishlist` : `Removed ${product.name} from Wishlist`,
    nowSaved ? 'View' : '',
    nowSaved ? 'wishlist' : ''
  );

  // If on wishlist page and item was removed, re-render cleanly.
  if (decodeURI(location.hash.slice(1)) === 'wishlist' && !nowSaved) {
    renderRoute('wishlist', { scrollTop: false });
  } else if (triggerBtn) {
    triggerBtn.focus({ preventScroll: true });
  }
}

let cartSyncTimer;
function syncRemoteCart() {
  if (!state.apiOnline || !state.user) return;
  clearTimeout(cartSyncTimer);
  cartSyncTimer = setTimeout(() => {
    api.cart.sync(
      [...state.bag.values()].map((row) => ({
        productKey: row.product.key,
        size: row.size,
        quantity: row.quantity,
      })),
      state.promoCode
    ).catch((error) => console.error('[API] Cart sync failed:', error));
  }, 250);
}

function syncRemoteWishlist(productKey, saved) {
  if (!state.apiOnline || !state.user) return;
  const action = saved ? api.wishlist.add(productKey) : api.wishlist.remove(productKey);
  action.catch((error) => console.error('[API] Wishlist sync failed:', error));
}

function renderTurnstileWidgets() {
  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  if (!siteKey || !document.querySelector('[data-turnstile]')) return;

  const render = () => {
    document.querySelectorAll('[data-turnstile]:not([data-widget-id])').forEach((container) => {
      const widgetId = window.turnstile?.render(container, {
        sitekey: siteKey,
        callback(token) {
          const input = container.closest('form')?.querySelector('[name="turnstileToken"]');
          if (input) input.value = token;
        },
        'expired-callback'() {
          const input = container.closest('form')?.querySelector('[name="turnstileToken"]');
          if (input) input.value = '';
        },
      });
      if (widgetId !== undefined) container.dataset.widgetId = String(widgetId);
    });
  };

  if (window.turnstile) {
    render();
    return;
  }
  let script = document.querySelector('#hoc-turnstile-script');
  if (!script) {
    script = document.createElement('script');
    script.id = 'hoc-turnstile-script';
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', render, { once: true });
    document.head.append(script);
  } else {
    script.addEventListener('load', render, { once: true });
  }
}

async function loadShippingOptions() {
  const form = document.querySelector('#hoc-checkout-form');
  const methodSelect = form?.querySelector('#hoc-shipping-method');
  if (!form || !methodSelect || !state.apiOnline) return;
  const stateField = form.querySelector('[name="state"]');
  const feeLabel = document.querySelector('#hoc-shipping-cost');
  const note = document.querySelector('#hoc-shipping-note');
  const totalLabel = document.querySelector('#hoc-checkout-total');

  try {
    const result = await api.shipping.rates(stateField.value, bagTotal());
    const rates = result.data?.rates || [];
    if (!rates.length) throw new Error('No delivery options are available for this address.');
    const preferred = methodSelect.value;
    methodSelect.innerHTML = rates
      .map((rate) => `<option value="${esc(rate.id)}">${esc(rate.label)} — ${money(rate.fee)}</option>`)
      .join('');
    methodSelect.value = rates.some((rate) => rate.id === preferred) ? preferred : rates[0].id;
    const selected = rates.find((rate) => rate.id === methodSelect.value);
    if (feeLabel) feeLabel.textContent = money(selected.fee);
    if (note) note.textContent = `${selected.label} · ${selected.eta}`;
    if (totalLabel) totalLabel.textContent = money(bagTotal() + selected.fee);
  } catch (error) {
    if (note) note.textContent = error.message || 'Delivery could not be calculated. Please try again.';
  }
}

async function loadProductReviews(productKey) {
  try {
    const result = await api.products.reviews(productKey);
    state.reviewsByProduct.set(productKey, result.data || []);
    const container = document.querySelector('#hoc-product-reviews');
    if (!container || !container.isConnected) return;
    container.innerHTML = result.data?.length
      ? result.data
          .map(
            (review) => `<article class="hoc-info-card"><strong>${esc(review.authorName)} · ${'★'.repeat(review.rating)}</strong><h3>${esc(review.title || 'Customer review')}</h3><p>${esc(review.comment)}</p><p class="hoc-card-subtitle">${esc(review.fitFeedback)}${review.verifiedPurchase ? ' · Verified purchase' : ''}</p></article>`
          )
          .join('')
      : '<p>No reviews yet. Be the first to share your experience.</p>';
  } catch (error) {
    console.error('[API] Product reviews could not be loaded:', error);
    const container = document.querySelector('#hoc-product-reviews');
    if (container) container.textContent = 'Reviews are temporarily unavailable.';
  }
}

async function hydrateApiStore() {
  try {
    const health = await api.health();
    if (health.database !== 'connected') return;
    state.apiOnline = true;

    const productsResponse = await api.products.list({ limit: 100 });
    if (productsResponse.data?.length) {
      state.demoCatalog = productsResponse.data.some((product) => product.isDemoData);
      replaceProducts(productsResponse.data);
      state.saved = new Set([...state.saved].filter((key) => getProduct(key)));
      state.bag = new Map(
        [...state.bag.entries()]
          .map(([key, row]) => {
            const product = getProduct(row.product.key);
            return product ? [key, { ...row, product }] : null;
          })
          .filter(Boolean)
      );
    } else state.demoCatalog = true;

    if (state.promoCode) {
      try {
        const promo = await api.promos.validate(state.promoCode, bagSubtotal());
        state.promoCode = promo.data.code;
        state.promoDiscount = promo.data.discount;
      } catch {
        state.promoCode = '';
        state.promoDiscount = 0;
        persistState();
      }
    }

    if (getApiToken() || state.user) {
      try {
        const currentUser = await api.auth.me();
        setAuthUser(currentUser.data?.user || null);
      } catch {
        try {
          const refreshed = await api.auth.refresh();
          setApiToken(refreshed.data?.accessToken || '');
          const currentUser = await api.auth.me();
          setAuthUser(currentUser.data?.user || null);
        } catch {
          setApiToken('');
          setAuthUser(null);
        }
      }

      if (state.user) {
        const remoteCart = await api.cart.get();
        if (state.bag.size) {
          await api.cart.sync(
            [...state.bag.values()].map((row) => ({
              productKey: row.product.key,
              size: row.size,
              quantity: row.quantity,
            })),
            state.promoCode
          );
        } else {
          for (const row of remoteCart.data?.items || []) {
            const product = getProduct(row.productKey);
            if (product) state.bag.set(`${product.key}-${row.size}`, { product, size: row.size, quantity: row.quantity });
          }
        }
        const remoteWishlist = await api.wishlist.get();
        for (const key of remoteWishlist.data?.keys || []) state.saved.add(key);
        for (const key of state.saved) await api.wishlist.add(key);
        persistState();
      }
    }
  } catch (error) {
    state.apiOnline = false;
    if (import.meta.env.VITE_API_URL) console.warn('[API] Store API is unavailable:', error.message);
  }

  updateHeaderBadges();
  renderRoute(location.hash, { scrollTop: false });
}

async function handlePaymentCallback() {
  const hashQuery = location.hash.includes('?') ? location.hash.split('?').slice(1).join('?') : '';
  const params = new URLSearchParams(location.search || hashQuery);
  const status = params.get('status');
  const transactionId = params.get('transaction_id');
  const txRef = params.get('tx_ref');
  if (!status || !transactionId || !txRef) return;

  history.replaceState(null, '', `${location.pathname}${location.hash.split('?')[0]}`);
  if (!state.apiOnline || status.toLowerCase() !== 'successful') {
    showToast(status.toLowerCase() === 'successful' ? 'Payment could not be verified.' : 'Payment was not completed.');
    navigate('checkout');
    return;
  }

  try {
    const result = await api.payments.verifyFlutterwave(transactionId, txRef);
    state.lastOrder = result.data.order;
    state.bag.clear();
    state.promoCode = '';
    state.promoDiscount = 0;
    persistState();
    syncRemoteCart();
    updateHeaderBadges();
    navigate('order-confirmation');
  } catch (error) {
    showToast(error.message || 'Payment verification failed. Please contact support.');
    navigate('checkout');
  }
}

/* Global Event Delegation */
document.addEventListener('click', (event) => {
  const el = event.target.closest('a, button');
  if (!el) return;

  if (el.hasAttribute('data-toggle-auth')) {
    state.authMode = state.authMode === 'login' ? 'register' : 'login';
    renderRoute('account', { scrollTop: false });
    return;
  }
  if (el.hasAttribute('data-forgot-password')) {
    state.authMode = 'forgot';
    renderRoute('account', { scrollTop: false });
    return;
  }
  if (el.hasAttribute('data-return-auth')) {
    state.authMode = 'login';
    state.resetToken = '';
    renderRoute('account', { scrollTop: false });
    return;
  }
  if (el.hasAttribute('data-logout')) {
    api.auth.logout().catch((error) => console.error('[API] Sign out failed:', error));
    setApiToken('');
    setAuthUser(null);
    state.authMode = 'login';
    renderRoute('account', { scrollTop: false });
    showToast('You have signed out.');
    return;
  }

  if (el.hasAttribute('data-open-drawer')) {
    event.preventDefault();
    return openDrawer();
  }
  if (el.hasAttribute('data-close-drawer')) {
    event.preventDefault();
    return closeDrawer();
  }

  // Mobile search icon opens drawer and focuses search
  if (el.hasAttribute('data-open-search')) {
    event.preventDefault();
    openDrawer();
    setTimeout(() => drawer?.querySelector('input[type="search"]')?.focus(), 80);
    return;
  }

  // Carousel prev/next buttons
  if (el.matches('[data-carousel-prev], [data-carousel-next]')) {
    const section = el.closest('[data-carousel-section]');
    const slider = section?.querySelector('.hoc-slider');
    const item = slider?.querySelector('li');
    if (slider && item) {
      const step = item.getBoundingClientRect().width + 12;
      slider.scrollBy({
        left: el.hasAttribute('data-carousel-next') ? step : -step,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
    return;
  }

  // Toggle PLP filter panel (desktop collapse / mobile drawer)
  if (el.hasAttribute('data-toggle-filters')) {
    const isMobile = window.matchMedia('(max-width: 959px)').matches;
    const filters = document.querySelector('#hoc-filters');
    const layout = document.querySelector('#hoc-plp-layout');
    const label = document.querySelector('#hoc-filter-toggle-label');
    if (isMobile && filters) {
      filters.classList.add('is-mobile-open');
      document.body.style.overflow = 'hidden';
    } else if (layout) {
      state.showFilters = !state.showFilters;
      layout.classList.toggle('is-filters-hidden', !state.showFilters);
      el.setAttribute('aria-expanded', String(state.showFilters));
      if (label) label.textContent = state.showFilters ? 'Hide Filters' : 'Show Filters';
    }
    return;
  }

  if (el.hasAttribute('data-close-filters')) {
    document.querySelector('#hoc-filters')?.classList.remove('is-mobile-open');
    document.body.style.overflow = '';
    return;
  }

  // Filter swatch / size button toggle
  if (el.dataset.filterToggle) {
    const set = state.filters[el.dataset.filterToggle];
    const val = el.dataset.filterValue;
    if (set instanceof Set && val) {
      if (set.has(val)) set.delete(val);
      else set.add(val);
      updateCatalogResultsOnly();
    }
    return;
  }

  // Remove individual active filter chip
  if (el.dataset.removeFilter) {
    const type = el.dataset.removeFilter;
    const val = el.dataset.filterValue;
    if (type === 'query') state.filters.query = '';
    else if (type === 'onlyNew') state.filters.onlyNew = false;
    else if (type === 'onlyBest') state.filters.onlyBest = false;
    else if (state.filters[type] instanceof Set) state.filters[type].delete(val);
    updateCatalogResultsOnly();
    return;
  }

  if (el.hasAttribute('data-clear-filters')) {
    resetFilters();
    updateCatalogResultsOnly();
    return;
  }

  // PDP gallery thumbnail switch
  if (el.dataset.galleryIdx !== undefined) {
    const idx = Number(el.dataset.galleryIdx);
    const route = decodeURI(location.hash.slice(1));
    const key = route.startsWith('product=') ? route.slice('product='.length) : '';
    const product = getProduct(key);
    if (product && product.gallery[idx]) {
      state.activeGalleryIndex = idx;
      const stageImg = document.querySelector('#hoc-pdp-main-img');
      if (stageImg) stageImg.src = img(product.gallery[idx]);
      document.querySelectorAll('[data-gallery-idx]').forEach((t, i) => {
        t.classList.toggle('is-active', i === idx);
        t.setAttribute('aria-selected', String(i === idx));
      });
    }
    return;
  }

  // PDP size selector
  if (el.dataset.pickSize) {
    state.selectedSize = el.dataset.pickSize;
    document.querySelectorAll('[data-pick-size]').forEach((btn) => {
      const active = btn.dataset.pickSize === state.selectedSize;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    const err = document.querySelector('#hoc-size-error');
    if (err) err.hidden = true;
    return;
  }

  // PDP add to bag
  if (el.dataset.addToBag) {
    if (!state.selectedSize) {
      const err = document.querySelector('#hoc-size-error');
      if (err) err.hidden = false;
      document.querySelector('[data-pick-size]')?.focus();
      return;
    }
    addItemToBag(el.dataset.addToBag, state.selectedSize);
    return;
  }

  // Wishlist save toggle
  if (el.dataset.save) {
    event.preventDefault();
    return toggleSaved(el.dataset.save, el);
  }

  // Bag actions
  const bagKey = el.dataset.bagMinus || el.dataset.bagPlus || el.dataset.bagRemove || el.dataset.bagSave;
  if (bagKey && state.bag.has(bagKey)) {
    const row = state.bag.get(bagKey);
    if (el.dataset.bagSave) {
      state.saved.add(row.product.key);
      state.bag.delete(bagKey);
      syncRemoteWishlist(row.product.key, true);
      showToast(`Moved ${row.product.name} to Wishlist`, 'View', 'wishlist');
    } else if (el.dataset.bagRemove || (el.dataset.bagMinus && row.quantity === 1)) {
      state.bag.delete(bagKey);
      showToast(`Removed ${row.product.name} from bag`);
    } else {
      row.quantity += el.dataset.bagPlus ? 1 : -1;
    }
    persistState();
    syncRemoteCart();
    updateHeaderBadges();
    renderRoute('bag', { scrollTop: false });
    return;
  }

  // Size guide cm/in toggle
  if (el.dataset.sizeUnit) {
    state.sizeUnit = el.dataset.sizeUnit;
    renderRoute('size-guide', { scrollTop: false });
    return;
  }

  // Newsletter preference pill visual sync
  if (el.matches('label.hoc-chip') && el.querySelector('input[name="prefs"]')) {
    const input = el.querySelector('input[name="prefs"]');
    requestAnimationFrame(() => el.classList.toggle('is-active', input.checked));
    return;
  }

  // Close header dropdown details & mobile drawer when navigating any hash link
  const rawHref = el.getAttribute('href');
  if (rawHref && (rawHref.startsWith('#') || rawHref === './' || rawHref === './index.html')) {
    if (rawHref === '#main-content') return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    document.querySelectorAll('header details[open]').forEach((d) => {
      d.open = false;
    });
    closeDrawer();
    if (rawHref === './' || rawHref === './index.html') {
      event.preventDefault();
      navigate('');
    }
  }
});

// Close drawer when clicking backdrop or pressing Escape
drawerBackdrop?.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeDrawer();
    document.querySelector('#hoc-filters')?.classList.remove('is-mobile-open');
    document.body.style.overflow = '';
    document.querySelectorAll('header details[open]').forEach((d) => {
      d.open = false;
    });
  }
});

// PLP live filtering & sorting
document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.matches('[data-filter-group]')) {
    const set = state.filters[target.dataset.filterGroup];
    if (set instanceof Set) {
      if (target.checked) set.add(target.value);
      else set.delete(target.value);
      updateCatalogResultsOnly();
    }
  } else if (target.matches('[data-filter-bool]')) {
    state.filters[target.dataset.filterBool] = target.checked;
    updateCatalogResultsOnly();
  } else if (target.id === 'hoc-plp-sort') {
    state.filters.sort = target.value;
    updateCatalogResultsOnly();
  } else if (target.matches('#hoc-checkout-form [name="state"], #hoc-shipping-method')) {
    void loadShippingOptions();
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'hoc-plp-query') {
    state.filters.query = event.target.value;
    updateCatalogResultsOnly();
  }
});

// Forms: Global search, Drawer search, Quick-Add, Promo, Newsletter, Checkout
document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.id === 'hoc-search' || form.id === 'hoc-drawer-search-form') {
    event.preventDefault();
    const q = form.querySelector('input[type="search"]')?.value.trim() || '';
    closeDrawer();
    navigate(q ? `search=${q}` : 'shop');
    return;
  }

  if (form.dataset.quickAdd) {
    event.preventDefault();
    const size = new FormData(form).get('size');
    addItemToBag(form.dataset.quickAdd, String(size));
    return;
  }

  if (form.id === 'hoc-promo-form') {
    event.preventDefault();
    const code = String(new FormData(form).get('promo') || '').trim().toUpperCase();
    state.promoCode = code;
    state.promoDiscount = 0;
    if (code && state.apiOnline) {
      try {
        const result = await api.promos.validate(code, bagSubtotal());
        state.promoCode = result.data.code;
        state.promoDiscount = result.data.discount;
        showToast(`Promo code ${result.data.code} applied`);
      } catch (error) {
        state.promoCode = '';
        showToast(error.message || 'This promo code could not be applied.');
      }
    } else if (code === 'COLOR10' || code === 'WELCOME10') {
      showToast(`Promo code ${code} applied (demo)`);
    } else if (!code) {
      showToast('Promo code cleared');
    } else {
      state.promoCode = '';
      showToast('That promo code is not available in the demo.');
    }
    persistState();
    renderRoute('bag', { scrollTop: false });
    return;
  }

  if (form.id === 'hoc-auth-form') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const errorEl = document.querySelector('#hoc-auth-error');
    const submitButton = form.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    if (errorEl) errorEl.hidden = true;
    try {
      const result =
        state.authMode === 'register'
          ? await api.auth.register(data)
          : await api.auth.login(data);
      setApiToken(result.data.accessToken);
      setAuthUser(result.data.user);
      await api.cart.sync(
        [...state.bag.values()].map((row) => ({
          productKey: row.product.key,
          size: row.size,
          quantity: row.quantity,
        })),
        state.promoCode
      );
      await Promise.all([...state.saved].map((key) => api.wishlist.add(key)));
      showToast(state.authMode === 'register' ? 'Your account is ready.' : 'Welcome back.');
      renderRoute('account', { scrollTop: false });
    } catch (error) {
      if (errorEl) {
        errorEl.textContent = error.message || 'Unable to sign in. Please try again.';
        errorEl.hidden = false;
      }
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
    return;
  }

  if (form.id === 'hoc-recovery-form') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const status = document.querySelector('#hoc-recovery-status');
    const submitButton = form.querySelector('[type="submit"]');
    if (status) status.textContent = '';
    if (submitButton) submitButton.disabled = true;
    try {
      if (state.authMode === 'reset') {
        await api.auth.resetPassword(state.resetToken, String(data.password));
        if (status) status.textContent = 'Your password has been updated. Sign in with your new password.';
        state.authMode = 'login';
        state.resetToken = '';
      } else {
        await api.auth.forgotPassword(String(data.email), String(data.turnstileToken || ''));
        if (status) status.textContent = 'If an account exists for that email, a password reset link has been sent.';
        form.reset();
      }
    } catch (error) {
      if (status) status.textContent = error.message || 'Unable to update your password right now.';
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
    return;
  }

  if (form.id === 'hoc-review-form') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const productKey = String(data.productKey);
    const status = document.querySelector('#hoc-review-status');
    const submitButton = form.querySelector('[type="submit"]');
    if (status) status.textContent = '';
    if (submitButton) submitButton.disabled = true;
    try {
      await api.products.addReview(productKey, {
        authorName: String(data.authorName || '').trim() || undefined,
        rating: Number(data.rating),
        title: String(data.title || '').trim(),
        comment: String(data.comment || '').trim(),
        fitFeedback: String(data.fitFeedback),
      });
      form.reset();
      if (status) status.textContent = 'Thanks for sharing your review.';
      await loadProductReviews(productKey);
    } catch (error) {
      if (status) status.textContent = error.message || 'Unable to submit your review.';
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
    return;
  }

  if (form.id === 'hoc-contact-form') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const status = document.querySelector('#hoc-contact-status');
    const submitButton = form.querySelector('[type="submit"]');
    if (status) status.textContent = '';
    if (submitButton) submitButton.disabled = true;
    try {
      if (!state.apiOnline) {
        throw new Error('The contact service is unavailable. Please try again later.');
      }
      await api.contact.send(data);
      form.reset();
      if (status) status.textContent = 'Thanks for getting in touch. Our studio team will reply shortly.';
    } catch (error) {
      if (status) status.textContent = error.message || 'Unable to send your message right now.';
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
    return;
  }

  if (form.id === 'hoc-newsletter-form') {
    event.preventDefault();
    const data = new FormData(form);
    const email = String(data.get('email') || '').trim();
    const preferences = data.getAll('prefs').map(String);
    const statusEl = document.querySelector('#hoc-newsletter-status');
    if (statusEl) statusEl.textContent = '';
    try {
      if (state.apiOnline) {
        await api.newsletter.subscribe(email, preferences, String(data.get('turnstileToken') || ''));
        if (statusEl) statusEl.textContent = 'You are subscribed to House of Colors updates.';
        showToast('You are on the list.');
      } else {
        if (import.meta.env.PROD) {
          throw new Error('Newsletter sign-up is temporarily unavailable. Please try again later.');
        }
        state.newsletter = email;
        state.newsletterPrefs = preferences;
        persistState();
        if (statusEl) statusEl.textContent = 'Demo signup saved in this browser only. Connect the API to subscribe.';
        showToast('Demo signup saved locally.');
      }
    } catch (error) {
      if (statusEl) statusEl.textContent = error.message || 'Unable to subscribe right now.';
    }
    return;
  }

  if (form.id === 'hoc-newsletter-unsubscribe-form') {
    event.preventDefault();
    const email = String(new FormData(form).get('email') || '').trim();
    const status = document.querySelector('#hoc-newsletter-status');
    const submitButton = form.querySelector('[type="submit"]');
    if (status) status.textContent = '';
    if (submitButton) submitButton.disabled = true;
    try {
      if (!state.apiOnline) {
        throw new Error('Unsubscribe is temporarily unavailable. Please try again later.');
      }
      await api.newsletter.unsubscribe(email);
      if (email.toLowerCase() === state.newsletter.toLowerCase()) {
        state.newsletter = '';
        persistState();
      }
      if (status) status.textContent = 'Your email has been unsubscribed from House of Colors updates.';
    } catch (error) {
      if (status) status.textContent = error.message || 'Unable to unsubscribe right now.';
    } finally {
      if (submitButton?.isConnected) submitButton.disabled = false;
    }
    return;
  }

  if (form.id === 'hoc-checkout-form') {
    event.preventDefault();
    const data = new FormData(form);
    const submitButton = form.querySelector('[type="submit"]');
    const errorEl = document.querySelector('#hoc-checkout-error');
    if (submitButton) submitButton.disabled = true;
    if (errorEl) errorEl.hidden = true;

    if (state.apiOnline) {
      try {
        const firstName = String(data.get('firstName') || '').trim();
        const lastName = String(data.get('lastName') || '').trim();
        const orderResponse = await api.orders.create({
          customerName: `${firstName} ${lastName}`.trim(),
          customerEmail: String(data.get('email') || '').trim(),
          customerPhone: String(data.get('phone') || '').trim(),
          shippingAddress: {
            street: String(data.get('address') || '').trim(),
            city: String(data.get('city') || '').trim(),
            state: String(data.get('state') || '').trim(),
            country: 'Nigeria',
          },
          shippingMethodId: String(data.get('shippingMethodId') || ''),
          items: [...state.bag.values()].map((row) => ({
            productKey: row.product.key,
            size: row.size,
            quantity: row.quantity,
          })),
          promoCode: state.promoCode,
        });
        const order = orderResponse.data.order;
        state.lastOrder = order;
        const callback = new URL(window.location.href);
        callback.hash = '';
        callback.search = '';
        const payment = await api.payments.initFlutterwave(order.orderNumber, callback.toString());
        if (!payment.data?.paymentLink) throw new Error('Payment could not be started. Please try again.');
        window.location.assign(payment.data.paymentLink);
      } catch (error) {
        if (errorEl) {
          errorEl.textContent = error.message || 'Unable to place your order. Please try again.';
          errorEl.hidden = false;
        }
        if (submitButton?.isConnected) submitButton.disabled = false;
      }
      return;
    }

    if (import.meta.env.PROD) {
      if (errorEl) {
        errorEl.textContent = 'Checkout is temporarily unavailable. Please try again later.';
        errorEl.hidden = false;
      }
      if (submitButton?.isConnected) submitButton.disabled = false;
      return;
    }

    const name = `${String(data.get('firstName') || '').trim()} ${String(data.get('lastName') || '').trim()}`.trim();
    const total = money(bagTotal() || bagSubtotal());
    form.closest('.hoc-bag-layout')?.setAttribute('hidden', '');
    const confirmBox = document.querySelector('#hoc-checkout-confirm');
    const confirmMsg = document.querySelector('#hoc-checkout-confirm-msg');
    if (confirmMsg) confirmMsg.textContent = `Thank you, ${name}. Your demo order totaling ${total} was saved locally. No payment was charged and no shipment was created.`;
    if (confirmBox) confirmBox.hidden = false;
    state.bag.clear();
    state.promoCode = '';
    state.promoDiscount = 0;
    persistState();
    updateHeaderBadges();
    showToast('Demo order recorded');
  }
});

// Broken image safeguard
function imageFallback(imageEl) {
  if (!imageEl.isConnected) return;
  const fallback = document.createElement('span');
  fallback.className = 'hoc-image-fallback';
  fallback.textContent = imageEl.alt || 'House of Colors';
  imageEl.replaceWith(fallback);
}

document.addEventListener(
  'error',
  (event) => {
    if (event.target instanceof HTMLImageElement) imageFallback(event.target);
  },
  true
);

// Hash routing
window.addEventListener('hashchange', () => {
  renderRoute(location.hash);
});

// Initial boot
populateHomeDynamicSections();
updateHeaderBadges();
renderRoute(location.hash, { scrollTop: false });
void (async () => {
  await hydrateApiStore();
  await handlePaymentCallback();
})();
