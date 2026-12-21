import {
  BRAND_PALETTE,
  CATEGORIES,
  COLLECTIONS,
  COLOR_SWATCHES,
  FAQS,
  FITS,
  PRICE_RANGES,
  SIZES,
  SIZE_CHART,
  getProduct,
  img,
  logoWordmark,
  products,
  stories,
} from './data.js';
import {
  bagCount,
  bagDiscount,
  bagSubtotal,
  bagTotal,
  esc,
  href,
  money,
  state,
} from './state.js';

const chevronSvg = () =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const heartSvg = (filled = false) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" aria-hidden="true"><path stroke="currentColor" stroke-width="1.6" d="M16.794 3.75c1.324 0 2.568.516 3.504 1.451a4.96 4.96 0 010 7.008L12 20.508l-8.299-8.299a4.96 4.96 0 010-7.007A4.923 4.923 0 017.205 3.75c1.324 0 2.568.516 3.504 1.451l.76.76.531.531.53-.531.76-.76a4.926 4.926 0 013.504-1.451"/></svg>`;

const breadcrumb = (items) => `
  <nav class="hoc-breadcrumb" aria-label="Breadcrumb">
    ${items
      .map((item, idx) =>
        idx === items.length - 1
          ? `<span aria-current="page">${esc(item.label)}</span>`
          : `<a href="${href(item.route)}">${esc(item.label)}</a><span aria-hidden="true">/</span>`
      )
      .join('')}
  </nav>`;

export function renderProductCard(product, { showAddSize = false } = {}) {
  const isSaved = state.saved.has(product.key);
  const swatchCount = product.swatches?.length || 1;
  return `
    <article class="hoc-card" data-product-card="${esc(product.key)}">
      <div class="hoc-card-media-wrap">
        <a href="${href(`product=${product.key}`)}" aria-label="${esc(product.name)}">
          <img src="${img(product.gallery[0])}" alt="${esc(product.name)} in ${esc(product.color)}" loading="lazy">
        </a>
        <button
          type="button"
          class="hoc-card-fav"
          data-save="${esc(product.key)}"
          aria-pressed="${isSaved}"
          aria-label="${isSaved ? 'Remove' : 'Save'} ${esc(product.name)} ${isSaved ? 'from' : 'to'} wishlist"
        >${heartSvg(isSaved)}</button>
      </div>
      ${product.badge ? `<span class="hoc-card-tag">${esc(product.badge)}</span>` : ''}
      <h3 class="hoc-card-title">
        <a href="${href(`product=${product.key}`)}">${esc(product.name)}</a>
      </h3>
      <p class="hoc-card-subtitle">${esc(product.category)} · ${esc(product.color)}</p>
      <div class="hoc-card-swatches" aria-label="${swatchCount} ${swatchCount === 1 ? 'color' : 'colors'} available">
        ${(product.swatches || [{ label: product.color, hex: product.colorHex, target: product.key }])
          .map(
            (sw) =>
              `<a class="hoc-swatch-dot${sw.target === product.key ? ' is-active' : ''}" href="${href(
                `product=${sw.target}`
              )}" style="background:${esc(sw.hex)}" title="${esc(sw.label)}" aria-label="View in ${esc(sw.label)}"></a>`
          )
          .join('')}
        <span class="hoc-check-count" style="margin-left:4px">${swatchCount} ${
          swatchCount === 1 ? 'Color' : 'Colors'
        }</span>
      </div>
      <p class="hoc-card-price">${money(product.price)}</p>
      ${
        showAddSize
          ? `<form class="hoc-quick-add" data-quick-add="${esc(product.key)}" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
               <select name="size" aria-label="Select size for ${esc(product.name)}" style="flex:1;min-width:88px;min-height:36px;border-radius:30px;border:1px solid var(--hoc-line-strong);padding:4px 12px;font-size:13px;background:#fff">
                 ${SIZES.map((s) => `<option value="${s}">${s}</option>`).join('')}
               </select>
               <button type="submit" class="hoc-btn hoc-btn--sm">Add to Bag</button>
             </form>`
          : ''
      }
    </article>`;
}

export function getFilteredProducts(baseList = products) {
  const f = state.filters;
  const q = f.query.trim().toLowerCase();
  const list = baseList.filter((p) => {
    if (f.onlyNew && !p.isNew) return false;
    if (f.onlyBest && !p.isBestSeller) return false;
    if (f.categories.size && !f.categories.has(p.category)) return false;
    if (f.colors.size && !f.colors.has(p.color)) return false;
    if (f.fits.size && !f.fits.has(p.fit)) return false;
    if (f.sizes.size && !p.sizes.some((s) => f.sizes.has(s))) return false;
    if (f.collections.size && !p.collections.some((c) => f.collections.has(c))) return false;
    if (f.priceRanges.size) {
      const inRange = [...f.priceRanges].some((id) => {
        const range = PRICE_RANGES.find((r) => r.id === id);
        return range && p.price >= range.min && p.price <= range.max;
      });
      if (!inRange) return false;
    }
    if (q) {
      const hay = `${p.name} ${p.subtitle} ${p.category} ${p.color} ${p.fit} ${p.collections.join(' ')} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (f.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (f.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (f.sort === 'newest') list.sort((a, b) => Number(b.isNew) - Number(a.isNew));
  else if (f.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function activeFilterChips() {
  const f = state.filters;
  const chips = [];
  if (f.query.trim()) chips.push({ type: 'query', value: f.query.trim(), label: `Search: “${f.query.trim()}”` });
  if (f.onlyNew) chips.push({ type: 'onlyNew', value: 'true', label: 'New Arrivals' });
  if (f.onlyBest) chips.push({ type: 'onlyBest', value: 'true', label: 'Best Sellers' });
  for (const v of f.categories) chips.push({ type: 'categories', value: v, label: v });
  for (const v of f.colors) chips.push({ type: 'colors', value: v, label: v });
  for (const v of f.sizes) chips.push({ type: 'sizes', value: v, label: `Size: ${v}` });
  for (const v of f.fits) chips.push({ type: 'fits', value: v, label: `Fit: ${v}` });
  for (const v of f.collections) chips.push({ type: 'collections', value: v, label: v });
  for (const id of f.priceRanges) {
    const r = PRICE_RANGES.find((x) => x.id === id);
    if (r) chips.push({ type: 'priceRanges', value: id, label: r.label });
  }
  return chips;
}

function countBy(fn) {
  const counts = {};
  for (const p of products) {
    const keys = fn(p);
    for (const k of Array.isArray(keys) ? keys : [keys]) {
      counts[k] = (counts[k] || 0) + 1;
    }
  }
  return counts;
}

export function renderCatalogResultsHtml(filtered) {
  const chips = activeFilterChips();
  const chipsHtml = chips.length
    ? `<div class="hoc-active-filters" aria-label="Active filters">
         ${chips
           .map(
             (c) =>
               `<button type="button" class="hoc-active-chip" data-remove-filter="${esc(c.type)}" data-filter-value="${esc(
                 c.value
               )}" aria-label="Remove filter ${esc(c.label)}">${esc(c.label)} <span aria-hidden="true">×</span></button>`
           )
           .join('')}
         <button type="button" class="hoc-clear-btn" data-clear-filters>Clear All</button>
       </div>`
    : '';

  const pagination = state.catalogPagination;
  const pager =
    pagination && pagination.pages > 1
      ? `<nav class="hoc-pagination" aria-label="Catalog pages">
           <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-catalog-page="${pagination.page - 1}"${pagination.page <= 1 ? ' disabled' : ''}>Previous</button>
           <span>Page ${pagination.page} of ${pagination.pages} · ${pagination.total} items</span>
           <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-catalog-page="${pagination.page + 1}"${pagination.page >= pagination.pages ? ' disabled' : ''}>Next</button>
         </nav>`
      : '';

  if (!filtered.length) {
    return `${chipsHtml}
      <div class="hoc-empty-state">
        <h2>No pieces match your filters</h2>
        <p>Try clearing a color, size, or search term to see more of the collection.</p>
        <button type="button" class="hoc-btn" data-clear-filters>Reset All Filters</button>
      </div>${pager}`;
  }

  return `${chipsHtml}
    <div class="hoc-plp-grid">
      ${filtered.map((p) => renderProductCard(p)).join('')}
    </div>${pager}`;
}

export function renderCatalogPage({ title = 'All Clothing', subtitle = '', breadcrumbLabel = 'Shop' } = {}) {
  const filtered = getFilteredProducts();
  const f = state.filters;
  const catCounts = countBy((p) => p.category);
  const fitCounts = countBy((p) => p.fit);
  const colCounts = countBy((p) => p.collections);
  const apiColors = (state.catalogFacets.colors || []).map((item) => item._id).filter(Boolean);
  const colorEntries = Object.entries({
    ...COLOR_SWATCHES,
    ...Object.fromEntries(apiColors.map((color) => [color, COLOR_SWATCHES[color] || '#d8d8d8'])),
  });
  const facetCount = (facet, value, fallback) =>
    state.catalogFacets[facet]?.find((item) => item._id === value)?.count ?? fallback;
  const priceFacetKeys = {
    'under-35': 'under35',
    '35-55': 'from35to55',
    '55-80': 'from55to80',
    'over-80': 'over80',
  };

  const quickPills = [
    { label: 'All Clothing', route: 'shop', active: !f.categories.size && !f.onlyNew && !f.onlyBest && !f.collections.size },
    ...CATEGORIES.map((c) => ({
      label: c,
      route: `shop=${c}`,
      active: f.categories.size === 1 && f.categories.has(c) && !f.onlyNew && !f.onlyBest,
    })),
    { label: 'New Arrivals', route: 'new-arrivals', active: f.onlyNew },
    { label: 'Best Sellers', route: 'best-sellers', active: f.onlyBest },
    { label: 'In Full Color', route: 'collection=in-full-color', active: f.collections.has('In Full Color') },
    { label: 'The Occasion Edit', route: 'collection=occasion-edit', active: f.collections.has('The Occasion Edit') },
  ];

  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: breadcrumbLabel }])}

      <div class="hoc-plp-header">
        <div>
          <h1 class="hoc-plp-title">${esc(title)} <span class="hoc-plp-count" id="hoc-plp-count">(${filtered.length})</span></h1>
          ${subtitle ? `<p class="hoc-card-subtitle" style="margin-top:4px">${esc(subtitle)}</p>` : ''}
        </div>
        <div class="hoc-plp-controls">
          <button type="button" class="hoc-plp-toggle-btn" data-toggle-filters aria-expanded="${state.showFilters}">
            <span id="hoc-filter-toggle-label">${state.showFilters ? 'Hide Filters' : 'Show Filters'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
          </button>
          <label class="hoc-plp-sort-wrap">
            <span>Sort By:</span>
            <select id="hoc-plp-sort" aria-label="Sort products">
              <option value="featured"${f.sort === 'featured' ? ' selected' : ''}>Featured</option>
              <option value="newest"${f.sort === 'newest' ? ' selected' : ''}>Newest</option>
              <option value="price-desc"${f.sort === 'price-desc' ? ' selected' : ''}>Price: High–Low</option>
              <option value="price-asc"${f.sort === 'price-asc' ? ' selected' : ''}>Price: Low–High</option>
              <option value="name"${f.sort === 'name' ? ' selected' : ''}>Name: A–Z</option>
            </select>
          </label>
        </div>
      </div>

      <div class="hoc-quick-pills" role="navigation" aria-label="Quick categories">
        ${quickPills
          .map(
            (pill) =>
              `<a class="hoc-chip${pill.active ? ' is-active' : ''}" href="${href(pill.route)}">${esc(pill.label)}</a>`
          )
          .join('')}
      </div>

      <div class="hoc-plp-layout${state.showFilters ? '' : ' is-filters-hidden'}" id="hoc-plp-layout">
        <aside class="hoc-filters" id="hoc-filters" aria-label="Filter products">
          <div class="hoc-filters-mobile-head">
            <strong style="font-size:18px">Filters</strong>
            <button type="button" class="hoc-btn hoc-btn--sm" data-close-filters>Done</button>
          </div>

          <div class="hoc-filter-search">
            <input
              type="search"
              id="hoc-plp-query"
              placeholder="Filter by name, color, fabric..."
              value="${esc(f.query)}"
              aria-label="Filter catalog"
            >
          </div>

          <details class="hoc-filter-group" open>
            <summary>Category ${chevronSvg()}</summary>
            <div class="hoc-filter-options">
              ${CATEGORIES.map(
                (cat) => `
                  <label class="hoc-check">
                    <span class="hoc-check-left">
                      <input type="checkbox" data-filter-group="categories" value="${esc(cat)}"${
                        f.categories.has(cat) ? ' checked' : ''
                      }>
                      <span>${esc(cat)}</span>
                    </span>
                    <span class="hoc-check-count">(${facetCount('categories', cat, catCounts[cat] || 0)})</span>
                  </label>`
              ).join('')}
            </div>
          </details>

          <details class="hoc-filter-group" open>
            <summary>Shop by Price ${chevronSvg()}</summary>
            <div class="hoc-filter-options">
              ${PRICE_RANGES.map(
                (range) => `
                  <label class="hoc-check">
                    <span class="hoc-check-left">
                      <input type="checkbox" data-filter-group="priceRanges" value="${esc(range.id)}"${
                        f.priceRanges.has(range.id) ? ' checked' : ''
                      }>
                      <span>${esc(range.label)}</span>
                    </span>
                    <span class="hoc-check-count">(${state.catalogFacets.priceRanges?.[0]?.[priceFacetKeys[range.id]] ?? products.filter((p) => p.price >= range.min && p.price <= range.max).length})</span>
                  </label>`
              ).join('')}
            </div>
          </details>

          <details class="hoc-filter-group" open>
            <summary>Color ${chevronSvg()}</summary>
            <div class="hoc-color-grid">
              ${colorEntries
                .map(
                  ([name, hex]) => `
                    <button
                      type="button"
                      class="hoc-color-option${f.colors.has(name) ? ' is-active' : ''}"
                      data-filter-toggle="colors"
                      data-filter-value="${esc(name)}"
                      aria-pressed="${f.colors.has(name)}"
                    >
                      <span class="hoc-color-circle" style="background:${hex}"></span>
                      <span>${esc(name)}</span>
                    </button>`
                )
                .join('')}
            </div>
          </details>

          <details class="hoc-filter-group" open>
            <summary>Size ${chevronSvg()}</summary>
            <div class="hoc-size-grid">
              ${SIZES.map(
                (size) => `
                  <button
                    type="button"
                    class="hoc-size-btn${f.sizes.has(size) ? ' is-active' : ''}"
                    data-filter-toggle="sizes"
                    data-filter-value="${size}"
                    aria-pressed="${f.sizes.has(size)}"
                  >${size}</button>`
              ).join('')}
            </div>
          </details>

          <details class="hoc-filter-group" open>
            <summary>The Edits ${chevronSvg()}</summary>
            <div class="hoc-filter-options">
              ${COLLECTIONS.map(
                (col) => `
                  <label class="hoc-check">
                    <span class="hoc-check-left">
                      <input type="checkbox" data-filter-group="collections" value="${esc(col.name)}"${
                        f.collections.has(col.name) ? ' checked' : ''
                      }>
                      <span>${esc(col.name)}</span>
                    </span>
                    <span class="hoc-check-count">(${facetCount('collections', col.name, colCounts[col.name] || 0)})</span>
                  </label>`
              ).join('')}
            </div>
          </details>

          <details class="hoc-filter-group">
            <summary>Fit & Silhouette ${chevronSvg()}</summary>
            <div class="hoc-filter-options">
              ${FITS.map(
                (fit) => `
                  <label class="hoc-check">
                    <span class="hoc-check-left">
                      <input type="checkbox" data-filter-group="fits" value="${esc(fit)}"${
                        f.fits.has(fit) ? ' checked' : ''
                      }>
                      <span>${esc(fit)}</span>
                    </span>
                    <span class="hoc-check-count">(${facetCount('fits', fit, fitCounts[fit] || 0)})</span>
                  </label>`
              ).join('')}
            </div>
          </details>

          <details class="hoc-filter-group">
            <summary>Highlights ${chevronSvg()}</summary>
            <div class="hoc-filter-options">
              <label class="hoc-check">
                <span class="hoc-check-left">
                  <input type="checkbox" data-filter-bool="onlyNew"${f.onlyNew ? ' checked' : ''}>
                  <span>New Arrivals</span>
                </span>
                <span class="hoc-check-count">(${products.filter((p) => p.isNew).length})</span>
              </label>
              <label class="hoc-check">
                <span class="hoc-check-left">
                  <input type="checkbox" data-filter-bool="onlyBest"${f.onlyBest ? ' checked' : ''}>
                  <span>Best Sellers</span>
                </span>
                <span class="hoc-check-count">(${products.filter((p) => p.isBestSeller).length})</span>
              </label>
            </div>
          </details>
        </aside>

        <section aria-live="polite" id="hoc-plp-results">
          ${renderCatalogResultsHtml(filtered)}
        </section>
      </div>
    </div>`;
}

export function renderCollectionsPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Collections' }])}
      <div class="hoc-editorial-center" style="padding-top:16px">
        <p class="hoc-pdp-eyebrow">House of Colors Edits</p>
        <h1 class="hoc-display-heading">THE COLOR EDIT</h1>
        <p class="hoc-editorial-copy">Go head-to-toe in a single saturated shade, or mix calm Lagos neutrals with one bold focal piece.</p>
      </div>

      ${COLLECTIONS.map((col) => {
        const colItems = products.filter((p) => p.collections.includes(col.name));
        return `
          <section class="hoc-collection-band">
            <div class="hoc-collection-media">
              <img src="${img(col.image)}" alt="${esc(col.name)}" loading="lazy">
            </div>
            <div>
              <p class="hoc-pdp-eyebrow">${esc(col.eyebrow)}</p>
              <h2 class="hoc-display-heading" style="font-size:clamp(28px,3.6vw,48px)">${esc(col.name)}</h2>
              <p class="hoc-editorial-copy" style="margin-inline:0">${esc(col.description)}</p>
              <p class="hoc-card-subtitle" style="margin-top:12px">${colItems.length} curated pieces</p>
              <div class="hoc-hero-actions">
                <a class="hoc-btn" href="${href(`collection=${col.id}`)}">Shop ${esc(col.name)}</a>
                <a class="hoc-btn hoc-btn--outline" href="${href('shop')}">View All Clothing</a>
              </div>
            </div>
          </section>`;
      }).join('')}

      <section style="padding-top:48px">
        <div class="hoc-section-head">
          <h2 class="hoc-section-title">Featured Across the Edits</h2>
          <a class="hoc-section-link" href="${href('shop')}">Shop All (${products.length}) →</a>
        </div>
        <div class="hoc-plp-grid">
          ${products.slice(0, 6).map((p) => renderProductCard(p)).join('')}
        </div>
      </section>
    </div>`;
}

export function renderProductPage(product) {
  const isSaved = state.saved.has(product.key);
  const activeImg = product.gallery[state.activeGalleryIndex] || product.gallery[0];
  const stylePairs = (product.styleWith || []).map(getProduct).filter(Boolean);
  const related = products.filter((p) => p.key !== product.key).slice(0, 6);
  const renderReview = (review) => {
    const canRemove =
      state.user &&
      (state.user.role === 'admin' || (review.user && String(review.user) === String(state.user._id)));
    return `<article class="hoc-info-card">
      <strong>${esc(review.authorName)} · ${'★'.repeat(review.rating)}</strong>
      <h3>${esc(review.title || 'Customer review')}</h3>
      <p>${esc(review.comment)}</p>
      <p class="hoc-card-subtitle">${esc(review.fitFeedback)}${review.verifiedPurchase ? ' · Verified purchase' : ''}</p>
      ${canRemove ? `<button type="button" class="hoc-clear-btn" data-remove-review="${esc(review._id)}" data-product-key="${esc(product.key)}">Delete review</button>` : ''}
    </article>`;
  };

  return `
    <div class="hoc-page">
      ${breadcrumb([
        { label: 'Home', route: '' },
        { label: 'Shop', route: 'shop' },
        { label: product.category, route: `shop=${product.category}` },
        { label: product.name },
      ])}

      <div class="hoc-pdp-grid">
        <div class="hoc-pdp-gallery">
          <div class="hoc-pdp-thumbs" role="tablist" aria-label="Product views">
            ${product.gallery
              .map(
                (key, i) => `
                  <button
                    type="button"
                    class="hoc-pdp-thumb${i === state.activeGalleryIndex ? ' is-active' : ''}"
                    data-gallery-idx="${i}"
                    role="tab"
                    aria-selected="${i === state.activeGalleryIndex}"
                    aria-label="View image ${i + 1}"
                  >
                    <img src="${img(key)}" alt="${esc(product.name)} angle ${i + 1}">
                  </button>`
              )
              .join('')}
          </div>
          <div class="hoc-pdp-stage">
            <img id="hoc-pdp-main-img" src="${img(activeImg)}" alt="${esc(product.name)} in ${esc(product.color)}">
            ${product.badge ? `<span class="hoc-pdp-stage-badge">★ ${esc(product.badge)}</span>` : ''}
          </div>
        </div>

        <div class="hoc-pdp-buybox">
          ${product.isNew ? `<p class="hoc-pdp-eyebrow">New Arrival</p>` : ''}
          <h1 class="hoc-pdp-title">${esc(product.name)}</h1>
          <p class="hoc-pdp-subtitle">${esc(product.category)} · ${esc(product.subtitle)}</p>
          <p class="hoc-pdp-price">${money(product.price)}</p>

          <div class="hoc-pdp-section-label">
            <span>Color: ${esc(product.color)}</span>
          </div>
          <div class="hoc-pdp-color-swatches">
            ${product.swatches
              .map(
                (sw) => `
                  <a class="hoc-pdp-color-pill${sw.target === product.key ? ' is-active' : ''}" href="${href(
                    `product=${sw.target}`
                  )}">
                    <span class="hoc-swatch-dot" style="background:${esc(sw.hex)}"></span>
                    <span>${esc(sw.label)}</span>
                  </a>`
              )
              .join('')}
          </div>

          <div class="hoc-pdp-section-label">
            <span>Select Size</span>
            <a href="${href('size-guide')}">Size Guide</a>
          </div>
          <div class="hoc-pdp-sizes" role="radiogroup" aria-label="Select size">
            ${product.sizes
              .map(
                (size) => `
                  <button
                    type="button"
                    class="hoc-pdp-size-btn${state.selectedSize === size ? ' is-active' : ''}"
                    data-pick-size="${size}"
                    role="radio"
                    aria-checked="${state.selectedSize === size}"
                  >${size}</button>`
              )
              .join('')}
          </div>
          <p class="hoc-pdp-size-error" id="hoc-size-error" hidden>Please select a size to add this piece to your bag.</p>

          <div class="hoc-pdp-ctas">
            <button type="button" class="hoc-btn hoc-btn--full" data-add-to-bag="${esc(product.key)}">
              Add to Bag
            </button>
            <button
              type="button"
              class="hoc-btn hoc-btn--outline hoc-btn--full"
              data-save="${esc(product.key)}"
              aria-pressed="${isSaved}"
            >
              ${isSaved ? 'Saved to Wishlist' : 'Favorite'} ${heartSvg(isSaved)}
            </button>
          </div>

          <p class="hoc-card-subtitle" style="margin-top:14px;font-size:13px">
            ${state.demoCatalog || !state.apiOnline ? 'Sample catalog · ' : ''}Fit: <strong>${esc(product.fit)}</strong> · ${esc(product.origin)}
          </p>

          <div class="hoc-pdp-accordions">
            <details class="hoc-accordion" open>
              <summary>Description &amp; Fit ${chevronSvg()}</summary>
              <div class="hoc-accordion-body">
                <p>${esc(product.description)}</p>
                <p><strong>Fit note:</strong> ${esc(product.modelNote)}</p>
              </div>
            </details>
            <details class="hoc-accordion">
              <summary>Fabric &amp; Care ${chevronSvg()}</summary>
              <div class="hoc-accordion-body">
                <p>${esc(product.fabric)}</p>
                <p>${esc(product.care)}</p>
              </div>
            </details>
            <details class="hoc-accordion">
              <summary>Shipping &amp; Returns ${chevronSvg()}</summary>
              <div class="hoc-accordion-body">
                <p>Available delivery services and fees are calculated for your destination at checkout. See <a href="${href('shipping')}" style="color:inherit;text-decoration:underline">Shipping &amp; Returns</a> for details.</p>
                ${state.demoCatalog || !state.apiOnline ? '<p>Sample catalog items cannot be purchased.</p>' : ''}
              </div>
            </details>
          </div>

          ${
            stylePairs.length
              ? `<div class="hoc-style-with">
                   <h3>Style It With</h3>
                   <div class="hoc-style-with-list">
                     ${stylePairs
                       .map(
                         (item) => `
                           <a class="hoc-style-mini" href="${href(`product=${item.key}`)}">
                             <img src="${img(item.gallery[0])}" alt="${esc(item.name)}">
                             <div>
                               <strong>${esc(item.name)}</strong>
                               <span>${esc(item.color)} · ${money(item.price)}</span>
                             </div>
                           </a>`
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }
        </div>
      </div>

      <section style="padding-top:64px">
        <div class="hoc-section-head">
          <h2 class="hoc-section-title">Customer Reviews${product.ratingCount ? ` (${product.ratingCount})` : ''}</h2>
        </div>
        <div id="hoc-product-reviews" class="hoc-prose" aria-live="polite">
          ${
            state.reviewsByProduct.get(product.key)?.length
              ? state.reviewsByProduct
                  .get(product.key)
                  .map(renderReview)
                  .join('')
              : '<p>No reviews yet. Be the first to share your experience.</p>'
          }
        </div>
        ${
          state.apiOnline && !state.demoCatalog
            ? `<form id="hoc-review-form" class="hoc-form-grid" style="max-width:620px;margin-top:24px">
                 <input type="hidden" name="productKey" value="${esc(product.key)}">
                 <label class="hoc-field">Your name<input name="authorName" autocomplete="name" minlength="2" maxlength="80"></label>
                 <label class="hoc-field">Rating<select name="rating" required><option value="5">5 — Excellent</option><option value="4">4 — Great</option><option value="3">3 — Good</option><option value="2">2 — Fair</option><option value="1">1 — Poor</option></select></label>
                 <label class="hoc-field hoc-field--full">Title<input name="title" maxlength="120"></label>
                 <label class="hoc-field hoc-field--full">Your review<textarea name="comment" rows="4" required minlength="5" maxlength="1200"></textarea></label>
                 <label class="hoc-field hoc-field--full">Fit feedback<select name="fitFeedback"><option>True to Size</option><option>Runs Small</option><option>Runs Large</option></select></label>
                 <p class="hoc-field--full" id="hoc-review-status" role="status" aria-live="polite"></p>
                 <button class="hoc-btn hoc-field--full" type="submit">Submit Review</button>
               </form>`
            : ''
        }
      </section>
      <section style="padding-top:64px">
        <div class="hoc-section-head">
          <h2 class="hoc-section-title">You Might Also Like</h2>
          <a class="hoc-section-link" href="${href('shop')}">Shop All →</a>
        </div>
        <div class="hoc-plp-grid">
          ${related.slice(0, 3).map((p) => renderProductCard(p)).join('')}
        </div>
      </section>
    </div>`;
}

export function renderBagPage() {
  const count = bagCount();
  const subtotal = bagSubtotal();
  const discount = bagDiscount();
  const total = bagTotal();
  const rows = [...state.bag.entries()];

  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Shopping Bag' }])}
      <h1 class="hoc-plp-title" style="margin-bottom:24px">Bag <span class="hoc-plp-count">(${count} ${
        count === 1 ? 'item' : 'items'
      })</span></h1>

      ${
        !rows.length
          ? `<div class="hoc-empty-state">
               <h2>Your bag is empty</h2>
               <p>Explore the House of Colors collection and add pieces you love.</p>
               <a class="hoc-btn" href="${href('shop')}">Explore the Shop</a>
             </div>
             <section style="padding-top:48px">
               <h2 class="hoc-section-title" style="margin-bottom:20px">Popular Right Now</h2>
               <div class="hoc-plp-grid">
                 ${products.filter((p) => p.isBestSeller).slice(0, 3).map((p) => renderProductCard(p)).join('')}
               </div>
             </section>`
          : `<div class="hoc-bag-layout">
               <div>
                 ${
                   state.demoCatalog || !state.apiOnline
                     ? '<div class="hoc-preview-banner">Sample storefront data is shown for demonstration. Try promo code <strong>COLOR10</strong>.</div>'
                     : ''
                 }
                 ${rows
                   .map(
                     ([key, row]) => `
                       <article class="hoc-bag-item">
                         <a href="${href(`product=${row.product.key}`)}">
                           <img src="${img(row.product.gallery[0])}" alt="${esc(row.product.name)}">
                         </a>
                         <div>
                           <div class="hoc-bag-item-head">
                             <div>
                               <h2 class="hoc-bag-item-title">
                                 <a href="${href(`product=${row.product.key}`)}">${esc(row.product.name)}</a>
                               </h2>
                               <p class="hoc-bag-meta">${esc(row.product.category)} · ${esc(row.product.color)} · Size ${esc(
                                 row.size
                               )}</p>
                             </div>
                             <strong>${money(row.product.price * row.quantity)}</strong>
                           </div>
                           <div class="hoc-bag-actions">
                             <div class="hoc-qty-stepper" aria-label="Quantity">
                               <button type="button" data-bag-minus="${esc(key)}" aria-label="Decrease quantity of ${esc(
                                 row.product.name
                               )}">−</button>
                               <span>${row.quantity}</span>
                               <button type="button" data-bag-plus="${esc(key)}" aria-label="Increase quantity of ${esc(
                                 row.product.name
                               )}">+</button>
                             </div>
                             <button type="button" class="hoc-clear-btn" data-bag-save="${esc(key)}">Move to Wishlist</button>
                             <button type="button" class="hoc-clear-btn" data-bag-remove="${esc(key)}">Remove</button>
                           </div>
                         </div>
                       </article>`
                   )
                   .join('')}
               </div>

               <aside class="hoc-summary-card" aria-label="Order summary">
                 <h2>Summary</h2>
                 <form class="hoc-promo-form" id="hoc-promo-form">
                   <input type="text" name="promo" placeholder="Promo code (e.g. COLOR10)" value="${esc(
                     state.promoCode
                   )}" aria-label="Promo code">
                   <button type="submit" class="hoc-btn hoc-btn--outline hoc-btn--sm">Apply</button>
                 </form>
                 <div class="hoc-summary-row">
                   <span>Subtotal</span>
                   <span>${money(subtotal)}</span>
                 </div>
                 ${
                   discount
                     ? `<div class="hoc-summary-row" style="color:var(--hoc-vermilion)">
                          <span>Promo (${esc(state.promoCode.toUpperCase())})</span>
                          <span>−${money(discount)}</span>
                        </div>`
                     : ''
                 }
                 <div class="hoc-summary-row">
                   <span>Delivery</span>
                   <span>Calculated at checkout</span>
                 </div>
                 <div class="hoc-summary-row hoc-summary-total">
                   <span>Estimated Total</span>
                   <span>${money(total)}</span>
                 </div>
                 <a class="hoc-btn hoc-btn--full" href="${href('checkout')}">Continue to Checkout</a>
                 <a class="hoc-btn hoc-btn--outline hoc-btn--full" style="margin-top:10px" href="${href(
                   'shop'
                 )}">Continue Shopping</a>
               </aside>
             </div>`
      }
    </div>`;
}

export function renderWishlistPage() {
  const savedItems = products.filter((p) => state.saved.has(p.key));
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Wishlist' }])}
      <h1 class="hoc-plp-title" style="margin-bottom:24px">Favorites <span class="hoc-plp-count">(${
        savedItems.length
      })</span></h1>
      ${
        savedItems.length
          ? `<div class="hoc-plp-grid">
               ${savedItems.map((p) => renderProductCard(p, { showAddSize: true })).join('')}
             </div>`
          : `<div class="hoc-empty-state">
               <h2>You haven’t saved any pieces yet</h2>
               <p>Tap the heart icon on any piece to build your shortlist.</p>
               <a class="hoc-btn" href="${href('shop')}">Explore the Shop</a>
             </div>`
      }
    </div>`;
}

export function renderCheckoutPage() {
  const rows = [...state.bag.values()];
  const subtotal = bagSubtotal();
  const discount = bagDiscount();
  const total = bagTotal();
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Bag', route: 'bag' }, { label: 'Checkout' }])}
      <h1 class="hoc-plp-title" style="margin-bottom:20px">Checkout</h1>
      ${
        state.apiOnline
          ? state.demoCatalog
            ? '<p class="hoc-preview-banner">The connected catalog still contains sample products. Replace or mark these products as live before accepting production orders.</p>'
            : ''
          : '<p class="hoc-preview-banner">Demo checkout is active. Connect the API to place real orders and accept payments.</p>'
      }
      ${
        !rows.length
          ? `<div class="hoc-empty-state">
               <h2>Your bag is empty</h2>
               <p>Add items to your bag before checking out.</p>
               <a class="hoc-btn" href="${href('shop')}">Shop Clothing</a>
             </div>`
          : `<div class="hoc-bag-layout">
               <form id="hoc-checkout-form" class="hoc-form-grid">
                 <h2 class="hoc-field--full" style="margin:0 0 4px;font-size:20px">Delivery Details</h2>
                 <label class="hoc-field">First name<input name="firstName" required placeholder="Ada"></label>
                 <label class="hoc-field">Last name<input name="lastName" required placeholder="Okafor"></label>
                 <label class="hoc-field hoc-field--full">Email address<input name="email" type="email" required placeholder="you@example.com"></label>
                 <label class="hoc-field">Phone number<input name="phone" type="tel" autocomplete="tel" placeholder="+234"></label>
                 <label class="hoc-field hoc-field--full">Street address<input name="address" required placeholder="14 Adeola Odeku Street, Victoria Island"></label>
                 <label class="hoc-field">City<input name="city" required value="Lagos"></label>
                 <label class="hoc-field">State
                   <select name="state">
                     <option>Lagos</option>
                     <option>FCT Abuja</option>
                     <option>Rivers</option>
                     <option>Oyo</option>
                     <option>Enugu</option>
                     <option>Other</option>
                   </select>
                 </label>
                 <label class="hoc-field hoc-field--full">Delivery method
                   <select name="shippingMethodId" id="hoc-shipping-method">
                     <option value="lagos-standard">Lagos Standard Delivery</option>
                   </select>
                 </label>
                 <p class="hoc-field--full" id="hoc-checkout-error" role="alert" hidden></p>
                 ${
                   state.apiOnline && import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
                     ? '<div class="hoc-field--full" data-turnstile></div><input type="hidden" name="turnstileToken">'
                     : ''
                 }
                 <div class="hoc-field--full" style="margin-top:8px">
                   <button type="submit" class="hoc-btn hoc-btn--full">Place Order &amp; Pay</button>
                 </div>
               </form>
               <aside class="hoc-summary-card">
                 <h2>In Your Bag</h2>
                 ${rows
                   .map(
                     (row) => `
                       <div class="hoc-summary-row">
                         <span>${esc(row.product.name)} (${esc(row.size)}) × ${row.quantity}</span>
                         <span>${money(row.product.price * row.quantity)}</span>
                       </div>`
                   )
                   .join('')}
                 <div class="hoc-summary-row" style="margin-top:14px;border-top:1px solid var(--hoc-line-strong);padding-top:12px">
                   <span>Subtotal</span><span id="hoc-checkout-subtotal">${money(subtotal)}</span>
                 </div>
                 ${
                   discount
                     ? `<div class="hoc-summary-row" style="color:var(--hoc-vermilion)"><span>Discount</span><span>−${money(
                         discount
                       )}</span></div>`
                     : ''
                 }
                 <div class="hoc-summary-row"><span>Delivery fee</span><span id="hoc-shipping-cost">—</span></div>
                 <p class="hoc-editorial-copy" id="hoc-shipping-note" style="margin:8px 0">Delivery is calculated for your destination.</p>
                 <div class="hoc-summary-row hoc-summary-total">
                   <span>Total</span><span id="hoc-checkout-total">${money(total)}</span>
                 </div>
                 <a class="hoc-btn hoc-btn--outline hoc-btn--full" href="${href('bag')}">Back to Bag</a>
               </aside>
             </div>`
      }
      <div id="hoc-checkout-confirm" hidden style="margin-top:24px" class="hoc-empty-state">
        <h2>Order Confirmed</h2>
        <p id="hoc-checkout-confirm-msg"></p>
        <a class="hoc-btn" href="${href('shop')}">Continue Exploring</a>
      </div>
    </div>`;
}

export function renderOrderConfirmationPage(order) {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Order Confirmation' }])}
      <div class="hoc-empty-state">
        <h1>Thank you for your order</h1>
        <p>${order ? `Order ${esc(order.orderNumber)} is confirmed. A receipt will be sent to ${esc(order.customerEmail)}.` : 'Your payment status is being checked.'}</p>
        ${order ? `<p>Total paid: ${money(order.total)}</p>` : ''}
        <a class="hoc-btn" href="${href('shop')}">Continue Shopping</a>
      </div>
    </div>`;
}

export function renderStoryPage(story) {
  const featured = story.featuredKeys.map(getProduct).filter(Boolean);
  const prev = stories[(story.index - 1 + stories.length) % stories.length];
  const next = stories[(story.index + 1) % stories.length];
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Inside House of Colors', route: 'about' }, { label: story.title }])}
      <article class="hoc-story-hero">
        <p class="hoc-pdp-eyebrow">${esc(story.eyebrow)} · ${esc(story.readTime)}</p>
        <h1 class="hoc-display-heading" style="font-size:clamp(32px,4.8vw,62px)">${esc(story.title)}</h1>
        <p class="hoc-editorial-copy" style="margin-inline:0">${esc(story.excerpt)}</p>
        <img src="${img(story.key)}" alt="${esc(story.title)}">
        <div class="hoc-prose">
          ${story.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>
      </article>

      <section style="padding-top:56px">
        <div class="hoc-section-head">
          <h2 class="hoc-section-title">Featured in This Story</h2>
          <a class="hoc-section-link" href="${href('shop')}">Shop All →</a>
        </div>
        <div class="hoc-plp-grid">
          ${featured.map((p) => renderProductCard(p)).join('')}
        </div>
      </section>

      <nav style="display:flex;justify-content:space-between;gap:16px;padding-top:48px;border-top:1px solid var(--hoc-line);margin-top:48px;flex-wrap:wrap" aria-label="More stories">
        <a class="hoc-btn hoc-btn--outline" href="${href(`story=${prev.index}`)}">← ${esc(prev.title)}</a>
        <a class="hoc-btn" href="${href(`story=${next.index}`)}">${esc(next.title)} →</a>
      </nav>
    </div>`;
}

export function renderAboutPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'About' }])}
      <div class="hoc-editorial-center" style="padding-top:12px">
        <img src="${logoWordmark()}" alt="House of Colors" class="hoc-editorial-wordmark">
        <h1 class="hoc-display-heading">COLOR, WITH ROOM TO BREATHE</h1>
        <p class="hoc-editorial-copy">We’re a contemporary Nigerian fashion brand inspired by Lagos architecture, golden afternoon light, and clothes designed to live comfortably in your everyday rotation.</p>
      </div>

      <div class="hoc-feature-banner" style="border-radius:6px;margin-top:16px">
        <img src="${img('campaign')}" alt="House of Colors Lagos campaign">
        <div class="hoc-feature-overlay">
          <h2>Built in Lagos</h2>
          <p>Relaxed silhouettes. Intentional natural fabrics. Pigment meant to be noticed.</p>
        </div>
      </div>

      <section style="padding-top:56px">
        <h2 class="hoc-section-title">The Core Palette</h2>
        <p class="hoc-card-subtitle" style="margin-top:6px">Every collection shares one coherent palette so seasons layer naturally together.</p>
        <div class="hoc-palette-grid">
          ${BRAND_PALETTE.map(
            (sw) => `
              <div class="hoc-palette-card">
                <div class="hoc-palette-swatch" style="background:${sw.hex}"></div>
                <div class="hoc-palette-meta">
                  <strong>${esc(sw.name)}</strong>
                  <code>${sw.hex}</code>
                  <p>${esc(sw.note)}</p>
                </div>
              </div>`
          ).join('')}
        </div>
      </section>

      <section style="padding-top:56px">
        <div class="hoc-section-head">
          <h2 class="hoc-section-title">Inside the Journal</h2>
        </div>
        <div class="hoc-plp-grid">
          ${stories
            .map(
              (s) => `
                <a class="hoc-story-card" href="${href(`story=${s.index}`)}">
                  <div class="hoc-story-card-media"><img src="${img(s.key)}" alt="${esc(s.title)}" loading="lazy"></div>
                  <h3>${esc(s.title)}</h3>
                  <p>${esc(s.excerpt)}</p>
                </a>`
            )
            .join('')}
        </div>
      </section>
    </div>`;
}

export function renderAccountPage(accountData = {}) {
  if (state.authMode === 'forgot' || state.authMode === 'reset') {
    const resetting = state.authMode === 'reset';
    return `
      <div class="hoc-page">
        ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Account' }])}
        <div style="max-width:560px;margin:0 auto">
          <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">${resetting ? 'Choose a new password' : 'Reset your password'}</h1>
          <form id="hoc-recovery-form" class="hoc-form-grid" style="margin-top:24px">
            ${
              resetting
                ? '<label class="hoc-field hoc-field--full">New password<input name="password" type="password" autocomplete="new-password" required minlength="8"></label>'
                : '<label class="hoc-field hoc-field--full">Account email<input name="email" type="email" autocomplete="email" required></label>'
            }
            ${
              !resetting && import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
                ? '<div class="hoc-field--full" data-turnstile></div><input type="hidden" name="turnstileToken">'
                : ''
            }
            <p class="hoc-field--full" id="hoc-recovery-status" role="status" aria-live="polite"></p>
            <button type="submit" class="hoc-btn hoc-field--full">${resetting ? 'Update Password' : 'Send Reset Link'}</button>
            <button type="button" class="hoc-btn hoc-btn--outline hoc-field--full" data-return-auth>Back to Sign In</button>
          </form>
        </div>
      </div>`;
  }

  if (state.apiOnline && state.user) {
    const addresses = accountData.addresses || [];
    const orders = accountData.orders || [];
    return `
      <div class="hoc-page">
        ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Account' }])}
        <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Welcome, ${esc(state.user.name)}</h1>
        <p class="hoc-editorial-copy" style="margin-inline:0">${esc(state.user.email)}</p>
        <p id="hoc-account-status" role="status" aria-live="polite"></p>
        <div class="hoc-info-cards">
          <div class="hoc-info-card"><h3>Favorites (${state.saved.size})</h3><a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('wishlist')}">Open Wishlist</a></div>
          <div class="hoc-info-card"><h3>Shopping Bag (${bagCount()})</h3><a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('bag')}">Open Bag</a></div>
          <div class="hoc-info-card">
            <h3>Account</h3>
            ${state.user.role === 'admin' ? `<a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('admin')}">Open Admin Dashboard</a>` : ''}
            <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-logout>Sign Out</button>
          </div>
        </div>

        <section class="hoc-admin-section">
          <h2 class="hoc-section-title">Personal details</h2>
          <form id="hoc-profile-form" class="hoc-form-grid hoc-account-form">
            <label class="hoc-field">Name<input name="name" value="${esc(state.user.name)}" required minlength="2" maxlength="100"></label>
            <label class="hoc-field">Phone<input name="phone" value="${esc(state.user.phone || '')}" maxlength="30" autocomplete="tel"></label>
            <label class="hoc-field hoc-field--full">Email<input value="${esc(state.user.email)}" disabled></label>
            <button type="submit" class="hoc-btn hoc-field--full">Save details</button>
          </form>
          <form id="hoc-password-form" class="hoc-form-grid hoc-account-form">
            <h3 class="hoc-field--full">Change password</h3>
            <label class="hoc-field hoc-field--full">Current password<input name="currentPassword" type="password" autocomplete="current-password" required></label>
            <label class="hoc-field hoc-field--full">New password<input name="newPassword" type="password" autocomplete="new-password" minlength="8" required></label>
            <button type="submit" class="hoc-btn hoc-field--full">Update password</button>
          </form>
        </section>

        <section class="hoc-admin-section">
          <h2 class="hoc-section-title">Saved delivery addresses</h2>
          ${
            addresses.length
              ? `<div class="hoc-info-cards">${addresses
                  .map(
                    (address) => `<article class="hoc-info-card">
                      <h3>${esc(address.label || 'Address')}${address.isDefault ? ' · Default' : ''}</h3>
                      <p>${esc(address.firstName)} ${esc(address.lastName)}<br>${esc(address.street)}<br>${esc(address.city)}, ${esc(address.state)} ${esc(address.postalCode || '')}<br>${esc(address.phone || '')}</p>
                      <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-edit-address="${esc(address._id)}">Edit</button>
                      <button type="button" class="hoc-clear-btn" data-delete-address="${esc(address._id)}">Delete</button>
                    </article>`
                  )
                  .join('')}</div>`
              : '<p>No saved addresses yet.</p>'
          }
          <form id="hoc-address-form" class="hoc-form-grid hoc-account-form">
            <input type="hidden" name="addressId">
            <h3 class="hoc-field--full" id="hoc-address-form-title">Add an address</h3>
            <label class="hoc-field">Label<input name="label" value="Home" maxlength="40"></label>
            <label class="hoc-field">Phone<input name="phone" maxlength="30" autocomplete="tel"></label>
            <label class="hoc-field">First name<input name="firstName" required maxlength="60"></label>
            <label class="hoc-field">Last name<input name="lastName" required maxlength="60"></label>
            <label class="hoc-field hoc-field--full">Street<input name="street" required minlength="3" maxlength="200"></label>
            <label class="hoc-field">City<input name="city" required minlength="2" maxlength="80"></label>
            <label class="hoc-field">State<input name="state" required minlength="2" maxlength="80"></label>
            <label class="hoc-field">Country<input name="country" value="Nigeria" maxlength="80"></label>
            <label class="hoc-field">Postal code<input name="postalCode" maxlength="20"></label>
            <label class="hoc-field hoc-field--full"><span><input name="isDefault" type="checkbox"> Make default address</span></label>
            <div class="hoc-field--full hoc-admin-inline-form">
              <button type="submit" class="hoc-btn">Save address</button>
              <button type="button" class="hoc-btn hoc-btn--outline" data-clear-address>Clear</button>
            </div>
          </form>
        </section>

        <section class="hoc-admin-section">
          <h2 class="hoc-section-title">Your orders</h2>
          ${
            orders.length
              ? `<div class="hoc-table-wrap"><table class="hoc-table">
                  <thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
                  <tbody>${orders
                    .map(
                      (order) => `<tr>
                        <td>${esc(order.orderNumber)}<br>${esc(order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-NG') : '')}</td>
                        <td>${(order.items || []).map((item) => `${esc(item.name)} (${esc(item.size)}) × ${esc(item.quantity)}`).join('<br>')}</td>
                        <td>${money(order.total || 0)}</td>
                        <td>${esc(order.paymentStatus)}</td>
                        <td>${esc(order.orderStatus)}${order.trackingNumber ? `<br>Tracking: ${esc(order.trackingNumber)}` : ''}</td>
                        <td>${order.paymentStatus !== 'paid' && !['shipped', 'delivered', 'cancelled'].includes(order.orderStatus) ? `<button type="button" class="hoc-clear-btn" data-cancel-order="${esc(order._id)}">Cancel order</button>` : ''}</td>
                      </tr>`
                    )
                    .join('')}</tbody>
                </table></div>`
              : '<p>You have no signed-in orders yet.</p>'
          }
        </section>

        <section class="hoc-admin-section">
          <h2 class="hoc-section-title">Find a guest order</h2>
          <form id="hoc-order-lookup-form" class="hoc-admin-inline-form">
            <label class="hoc-field">Order number<input name="orderNumber" required></label>
            <label class="hoc-field">Order email<input name="email" type="email" required></label>
            <button type="submit" class="hoc-btn">Look up order</button>
          </form>
          <div id="hoc-order-lookup-result" aria-live="polite"></div>
        </section>
      </div>`;
  }

  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Account' }])}
      <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Your Space</h1>
      ${
        state.apiOnline
          ? `<p class="hoc-editorial-copy" style="margin-inline:0">${state.authMode === 'register' ? 'Create an account to save your bag and favorites.' : 'Sign in to your House of Colors account.'}</p>
             <form id="hoc-auth-form" class="hoc-form-grid" style="max-width:560px">
               ${state.authMode === 'register' ? '<label class="hoc-field hoc-field--full">Full name<input name="name" autocomplete="name" required minlength="2"></label>' : ''}
               <label class="hoc-field hoc-field--full">Email address<input name="email" type="email" autocomplete="email" required></label>
               <label class="hoc-field hoc-field--full">Password<input name="password" type="password" autocomplete="${state.authMode === 'register' ? 'new-password' : 'current-password'}" required minlength="8"></label>
               ${
                 import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
                   ? '<div class="hoc-field--full" data-turnstile></div><input type="hidden" name="turnstileToken">'
                   : ''
               }
               <p class="hoc-field--full" id="hoc-auth-error" role="alert" hidden></p>
               <button type="submit" class="hoc-btn hoc-field--full">${state.authMode === 'register' ? 'Create Account' : 'Sign In'}</button>
               ${state.authMode === 'login' ? '<button type="button" class="hoc-clear-btn hoc-field--full" data-forgot-password>Forgot your password?</button>' : ''}
               <button type="button" class="hoc-btn hoc-btn--outline hoc-field--full" data-toggle-auth>${state.authMode === 'register' ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
             </form>`
          : '<p class="hoc-editorial-copy" style="margin-inline:0">Sign-in is available when the store API is connected. Your demo bag and favorites remain saved in this browser.</p>'
      }
      <div class="hoc-info-cards">
        <div class="hoc-info-card">
          <h3>Favorites (${state.saved.size})</h3>
          <p>View and move your saved garments straight into your bag.</p>
          <a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('wishlist')}">Open Wishlist</a>
        </div>
        <div class="hoc-info-card">
          <h3>Shopping Bag (${bagCount()})</h3>
          <p>Review selected sizes and quantities.</p>
          <a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('bag')}">Open Bag</a>
        </div>
        <div class="hoc-info-card">
          <h3>Newsletter</h3>
          <p>${state.newsletter ? `Updates are set for: ${esc(state.newsletter)}` : 'Get early access to upcoming Lagos drops.'}</p>
          <a class="hoc-btn hoc-btn--outline hoc-btn--sm" href="${href('newsletter')}">Manage Preferences</a>
        </div>
      </div>
    </div>`;
}

export function renderNewsletterPage() {
  const prefs = ['New Arrivals', 'Matching Sets', 'The Occasion Edit', 'Journal & Lookbooks'];
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Newsletter' }])}
      <div style="max-width:600px;margin:20px auto 0">
        <p class="hoc-pdp-eyebrow">Stay in the Loop</p>
        <h1 class="hoc-display-heading" style="font-size:clamp(32px,4.5vw,52px)">FIRST WORD ON NEW COLOR</h1>
        <p class="hoc-editorial-copy" style="margin-inline:0">Get first access to new collections, launches, and stories from House of Colors.</p>
        <form id="hoc-newsletter-form" style="display:grid;gap:16px;margin-top:24px">
          <label class="hoc-field">Email address
            <input name="email" type="email" autocomplete="email" required placeholder="you@example.com" value="${esc(
              state.newsletter
            )}">
          </label>
          <div>
            <p style="font-size:14px;font-weight:600;margin:0 0 10px">What do you want to hear about?</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${prefs
                .map(
                  (pref) => `
                    <label class="hoc-chip${state.newsletterPrefs.includes(pref) ? ' is-active' : ''}" style="cursor:pointer">
                      <input type="checkbox" name="prefs" value="${esc(pref)}"${
                        state.newsletterPrefs.includes(pref) ? ' checked' : ''
                      } style="display:none">
                      <span>${esc(pref)}</span>
                    </label>`
                )
                .join('')}
            </div>
          </div>
          ${
            state.apiOnline && import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
              ? '<div data-turnstile></div><input type="hidden" name="turnstileToken">'
              : ''
          }
          <button type="submit" class="hoc-btn hoc-btn--full">Subscribe</button>
        </form>
        <p id="hoc-newsletter-status" style="margin-top:14px;font-weight:500;color:var(--hoc-ink)"></p>
        <form id="hoc-newsletter-unsubscribe-form" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:24px">
          <label class="hoc-field" style="flex:1;min-width:220px">Unsubscribe email
            <input name="email" type="email" autocomplete="email" required placeholder="you@example.com">
          </label>
          <button type="submit" class="hoc-btn hoc-btn--outline" style="align-self:end">Unsubscribe</button>
        </form>
      </div>
    </div>`;
}

export function renderHelpPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Help & FAQs' }])}
      <div style="max-width:820px;margin:0 auto">
        <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Contact &amp; FAQs</h1>
        <p class="hoc-editorial-copy" style="margin-inline:0;margin-bottom:28px">Everything you need to know about browsing, sizing, and previewing House of Colors.</p>
        <div class="hoc-pdp-accordions">
          ${FAQS.map(
            (faq, i) => `
              <details class="hoc-accordion"${i === 0 ? ' open' : ''}>
                <summary>${esc(faq.q)} ${chevronSvg()}</summary>
                <div class="hoc-accordion-body"><p>${esc(faq.a)}</p></div>
              </details>`
          ).join('')}
        </div>
        <div class="hoc-info-cards" style="margin-top:36px">
          <div class="hoc-info-card">
            <h3>Size Guide</h3>
            <p>Check cm/in measurements across Shirts, Trousers, and Dresses.</p>
            <a href="${href('size-guide')}" class="hoc-btn hoc-btn--outline hoc-btn--sm">View Chart</a>
          </div>
          <div class="hoc-info-card">
            <h3>Shipping &amp; Returns</h3>
            <p>Review delivery and returns information before placing an order.</p>
            <a href="${href('shipping')}" class="hoc-btn hoc-btn--outline hoc-btn--sm">Learn More</a>
          </div>
          <div class="hoc-info-card">
            <h3>Client Care</h3>
            <p>Direct contact details will be published once confirmed for launch.</p>
            <a href="${href('newsletter')}" class="hoc-btn hoc-btn--outline hoc-btn--sm">Get Updates</a>
          </div>
        </div>
        <section style="max-width:620px;margin:48px auto 0">
          <h2 class="hoc-section-title">Talk to our studio</h2>
          <p class="hoc-editorial-copy" style="margin:10px 0 24px">Questions about an order or a piece? Send our team a message.</p>
          <form id="hoc-contact-form" class="hoc-form-grid">
            <label class="hoc-field hoc-field--full">Name<input name="name" autocomplete="name" required minlength="2"></label>
            <label class="hoc-field hoc-field--full">Email address<input name="email" type="email" autocomplete="email" required></label>
            <label class="hoc-field hoc-field--full">Subject<input name="subject" required value="General Inquiry"></label>
            <label class="hoc-field hoc-field--full">Order number (optional)<input name="orderNumber"></label>
            <label class="hoc-field hoc-field--full">Message<textarea name="message" rows="5" required minlength="10"></textarea></label>
            ${
              state.apiOnline && import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY
                ? '<div class="hoc-field--full" data-turnstile></div><input type="hidden" name="turnstileToken">'
                : ''
            }
            <p class="hoc-field--full" id="hoc-contact-status" role="status" aria-live="polite"></p>
            <button type="submit" class="hoc-btn hoc-field--full">Send Message</button>
          </form>
        </section>
      </div>
    </div>`;
}

export function renderShippingPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Help', route: 'help' }, { label: 'Shipping & Returns' }])}
      <div style="max-width:820px;margin:0 auto">
        <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Shipping &amp; Returns</h1>
        <p class="hoc-editorial-copy" style="margin-inline:0">Delivery options and fees are calculated for your destination at checkout. These estimates are not live carrier quotes; confirm your courier and customer-facing returns policy before launch.</p>
        <div class="hoc-table-wrap" style="margin-top:24px">
          <table class="hoc-table">
            <thead>
              <tr><th>Region</th><th>Estimated Dispatch</th><th>Fee Status</th></tr>
            </thead>
            <tbody>
              <tr><td>Lagos (Island &amp; Mainland)</td><td>1–2 business days (estimate)</td><td>Calculated at checkout</td></tr>
              <tr><td>Abuja &amp; Major Cities</td><td>2–4 business days (estimate)</td><td>Calculated at checkout</td></tr>
              <tr><td>Other Nigerian States</td><td>4–7 business days (estimate)</td><td>Calculated at checkout</td></tr>
              <tr><td>International</td><td>Coming soon</td><td>Join newsletter</td></tr>
            </tbody>
          </table>
        </div>
        <div class="hoc-preview-banner" style="margin-top:28px">
          <strong>Returns:</strong> Contact our studio before returning an item. Publish and link your final returns and refund policy before accepting orders.
        </div>
      </div>
    </div>`;
}

export function renderSizeGuidePage() {
  const unit = state.sizeUnit === 'in' ? 'in' : 'cm';
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Help', route: 'help' }, { label: 'Size Guide' }])}
      <div style="max-width:860px;margin:0 auto">
        <div class="hoc-section-head" style="align-items:center">
          <div>
            <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Size Guide</h1>
            <p class="hoc-card-subtitle" style="margin-top:6px">Illustrative XS–XL reference chart. Final garment measurements will ship with the production catalog.</p>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="hoc-chip${unit === 'cm' ? ' is-active' : ''}" data-size-unit="cm">cm</button>
            <button type="button" class="hoc-chip${unit === 'in' ? ' is-active' : ''}" data-size-unit="in">in</button>
          </div>
        </div>
        ${Object.values(SIZE_CHART)
          .map(
            (section) => `
              <section style="margin-top:32px">
                <h2 class="hoc-section-title" style="font-size:20px">${esc(section.label)}</h2>
                <div class="hoc-table-wrap">
                  <table class="hoc-table">
                    <thead>
                      <tr>${section.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                      ${(unit === 'in' ? section.rowsIn : section.rowsCm)
                        .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </section>`
          )
          .join('')}
      </div>
    </div>`;
}

export function renderTermsPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Terms' }])}
      <div class="hoc-prose" style="margin-inline:0">
        <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px);margin-bottom:20px">Terms of Use</h1>
        <p>The website may display sample catalog products. Sample products are not available for purchase. Product descriptions, prices, images, sizes, and availability for live products are confirmed at checkout.</p>
        <p>A submitted order is subject to payment authorization, order confirmation, the delivery options offered at checkout, and the published returns policy. The final customer-facing sales and returns terms should be confirmed before launch.</p>
        <p>All House of Colors brand marks, photography, and editorial copy remain the property of their respective owners.</p>
      </div>
    </div>`;
}

export function renderPrivacyPage() {
  return `
    <div class="hoc-page">
      ${breadcrumb([{ label: 'Home', route: '' }, { label: 'Privacy' }])}
      <div class="hoc-prose" style="margin-inline:0">
        <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px);margin-bottom:20px">Privacy Notice</h1>
        <p>When the API is connected, account, cart, order, review, contact, and newsletter information is processed by the House of Colors service to provide the requested functionality. Payments are handled by Flutterwave, transactional email and newsletter delivery by Brevo, and product images by Cloudinary.</p>
        <p>Without the API, demo cart, wishlist, newsletter preferences, and the saved account display name are stored in this browser (<code>localStorage</code>); demo data is not submitted to a payment provider. Signed-in access tokens remain in memory, and refresh tokens are stored in an HTTP-only cookie.</p>
        <p>Use the site’s sign-out controls and clear browser storage on shared devices. Before launch, publish a privacy policy that identifies the data controller, retention periods, user rights, and contact details applicable to your business.</p>
      </div>
    </div>`;
}

export function renderAdminDashboard(data = null) {
    if (!data) {
      return `
        <div class="hoc-page">
          <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Store Administration</h1>
          <p id="hoc-admin-status" role="status">Loading dashboard data…</p>
        </div>`;
    }

    const {
      dashboard,
      orders = [],
      products: adminProducts = [],
      promos = [],
      messages = [],
      subscribers = [],
      customers = [],
      customerPagination = null,
      customerQuery = '',
      collections = [],
      stories: adminStories = [],
    } = data;
    const metrics = dashboard?.metrics || {};
    const orderStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const dateLabel = (value) => (value ? new Date(value).toLocaleDateString('en-NG') : '—');

    return `
      <div class="hoc-page hoc-admin">
        <div class="hoc-section-head">
          <div>
            <p class="hoc-pdp-eyebrow">House of Colors</p>
            <h1 class="hoc-display-heading" style="font-size:clamp(30px,4vw,48px)">Store Administration</h1>
          </div>
          <button type="button" class="hoc-btn hoc-btn--outline" data-admin-refresh>Refresh data</button>
        </div>
        <p id="hoc-admin-status" role="status" aria-live="polite"></p>

        <section class="hoc-admin-metrics" aria-label="Store metrics">
          ${[
            ['Paid revenue', money(metrics.paidRevenue || 0)],
            ['Orders', metrics.totalOrders || 0],
            ['Pending orders', metrics.pendingOrders || 0],
            ['Shipped orders', metrics.shippedOrders || 0],
            ['Active products', metrics.productCount || 0],
            ['Customers', metrics.userCount || 0],
            ['Subscribers', metrics.subscriberCount || 0],
            ['Open inquiries', metrics.openMessages || 0],
          ]
            .map(
              ([label, value]) => `
                <article class="hoc-info-card">
                  <p class="hoc-card-subtitle">${esc(label)}</p>
                  <strong class="hoc-admin-metric-value">${esc(value)}</strong>
                </article>`
            )
            .join('')}
        </section>

        <section class="hoc-admin-section" id="hoc-admin-orders">
          <h2 class="hoc-section-title">Orders</h2>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Fulfilment</th><th>Update</th></tr></thead>
              <tbody>
                ${
                  orders.length
                    ? orders
                        .map(
                          (order) => `
                            <tr>
                              <td><strong>${esc(order.orderNumber)}</strong><br>${esc(dateLabel(order.createdAt))}</td>
                              <td>${esc(order.customerName)}<br>${esc(order.customerEmail)}</td>
                              <td>${money(order.total || 0)}</td>
                              <td>${esc(order.paymentStatus)}</td>
                              <td>${esc(order.orderStatus)}</td>
                              <td>
                                <form data-admin-order-form="${esc(order._id)}" class="hoc-admin-inline-form">
                                  <select name="orderStatus" aria-label="Order status for ${esc(order.orderNumber)}">
                                    ${orderStatuses.map((status) => `<option value="${status}"${status === order.orderStatus ? ' selected' : ''}>${status}</option>`).join('')}
                                  </select>
                                  <input name="trackingNumber" value="${esc(order.trackingNumber || '')}" placeholder="Tracking number" aria-label="Tracking number">
                                  <button type="submit" class="hoc-btn hoc-btn--sm">Save</button>
                                </form>
                                ${
                                  order.paymentStatus === 'paid'
                                    ? `<button type="button" class="hoc-clear-btn" data-admin-refund="${esc(order._id)}">Refund payment</button>`
                                    : ''
                                }
                              </td>
                            </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="6">No orders yet.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section" id="hoc-admin-customers">
          <h2 class="hoc-section-title">Customers (${customerPagination?.total ?? customers.length})</h2>
          <form id="hoc-admin-customer-search-form" class="hoc-admin-inline-form">
            <label class="hoc-field">Search customers<input name="q" type="search" value="${esc(customerQuery)}" placeholder="Name, email, or phone"></label>
            <button type="submit" class="hoc-btn hoc-btn--outline">Search</button>
          </form>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th></tr></thead>
              <tbody>
                ${
                  customers.length
                    ? customers.map((customer) => `
                      <tr>
                        <td>${esc(customer.name)}</td>
                        <td><a href="mailto:${esc(customer.email)}">${esc(customer.email)}</a></td>
                        <td>${esc(customer.phone || '—')}</td>
                        <td>${esc(dateLabel(customer.createdAt))}</td>
                      </tr>`).join('')
                    : '<tr><td colspan="4">No customer accounts found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
          ${
            customerPagination && customerPagination.pages > 1
              ? `<nav class="hoc-pagination" aria-label="Customer pages">
                  <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-admin-customer-page="${customerPagination.page - 1}"${customerPagination.page <= 1 ? ' disabled' : ''}>Previous</button>
                  <span>Page ${customerPagination.page} of ${customerPagination.pages}</span>
                  <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-admin-customer-page="${customerPagination.page + 1}"${customerPagination.page >= customerPagination.pages ? ' disabled' : ''}>Next</button>
                </nav>`
              : ''
          }
        </section>

        <section class="hoc-admin-section" id="hoc-admin-products">
          <h2 class="hoc-section-title">Products</h2>
          <form id="hoc-admin-product-form" class="hoc-form-grid hoc-admin-form">
            <input type="hidden" name="editId">
            <label class="hoc-field">Product key<input name="key" required pattern="[a-z0-9-]+" maxlength="80"></label>
            <label class="hoc-field">Name<input name="name" required minlength="2" maxlength="120"></label>
            <label class="hoc-field">Subtitle<input name="subtitle" maxlength="120"></label>
            <label class="hoc-field">Category<select name="category" required>${CATEGORIES.map((category) => `<option>${esc(category)}</option>`).join('')}</select></label>
            <label class="hoc-field">Price (NGN)<input name="price" type="number" min="0" step="1" required></label>
            <label class="hoc-field">Color<input name="color" required minlength="2"></label>
            <label class="hoc-field">Color hex<input name="colorHex" value="#1142B8" pattern="#[0-9a-fA-F]{3,8}" required></label>
            <label class="hoc-field">Fit<select name="fit"><option>Relaxed</option><option>Boxy</option><option>Tailored</option><option>Fitted</option></select></label>
            <label class="hoc-field">Sizes (comma-separated)<input name="sizes" value="XS, S, M, L, XL"></label>
            <label class="hoc-field">Collections (comma-separated)<input name="collections"></label>
            <label class="hoc-field">Badge<input name="badge" maxlength="40"></label>
            <label class="hoc-field">Gallery URLs or asset keys (comma-separated)<input name="gallery"></label>
            <label class="hoc-field hoc-field--full">Description<textarea name="description" rows="3" required minlength="10" maxlength="2000"></textarea></label>
            <label class="hoc-field">Fabric<input name="fabric" maxlength="500"></label>
            <label class="hoc-field">Care instructions<input name="care" maxlength="500"></label>
            <label class="hoc-field">Origin<input name="origin" maxlength="200" value="Designed &amp; finished in Lagos, Nigeria."></label>
            <label class="hoc-field">Model note<input name="modelNote" maxlength="400"></label>
            <div class="hoc-field--full hoc-admin-checkboxes">
              <label><input name="isNewArrival" type="checkbox"> New arrival</label>
              <label><input name="isBestSeller" type="checkbox"> Best seller</label>
              <label><input name="isDemoData" type="checkbox"> Sample data</label>
              <label><input name="isActive" type="checkbox" checked> Active</label>
            </div>
            <div class="hoc-field--full hoc-admin-inline-form">
              <button type="submit" class="hoc-btn">Save product</button>
              <button type="button" class="hoc-btn hoc-btn--outline" data-admin-product-clear>Clear form</button>
            </div>
          </form>
          <form id="hoc-admin-upload-form" class="hoc-admin-inline-form">
            <label class="hoc-field">Upload product image<input type="file" name="image" accept="image/*" required></label>
            <button type="submit" class="hoc-btn hoc-btn--outline">Upload image</button>
            <span id="hoc-admin-upload-status" role="status"></span>
          </form>
          <form id="hoc-admin-delete-asset-form" class="hoc-admin-inline-form">
            <label class="hoc-field">Delete Cloudinary public ID<input name="publicId" required placeholder="folder/asset-name"></label>
            <button type="submit" class="hoc-btn hoc-btn--outline">Delete media asset</button>
            <span>Remove its URL from products before deleting a referenced image.</span>
          </form>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Product</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${
                  adminProducts.length
                    ? adminProducts
                        .map(
                          (product) => `
                            <tr>
                              <td>${esc(product.name)}<br><small>${esc(product.key)}</small></td>
                              <td>${money(product.price || 0)}</td>
                              <td>${product.isActive ? 'Active' : 'Hidden'}${product.isDemoData ? ' · Sample' : ''}</td>
                              <td class="hoc-admin-inline-form">
                                <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-admin-edit-product="${esc(product._id)}">Edit</button>
                                <button type="button" class="hoc-clear-btn" data-admin-delete-product="${esc(product._id)}">Delete</button>
                              </td>
                            </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="4">No products found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section" id="hoc-admin-collections">
          <h2 class="hoc-section-title">Collections</h2>
          <form id="hoc-admin-collection-form" class="hoc-form-grid hoc-admin-form">
            <input type="hidden" name="editId">
            <label class="hoc-field">Slug<input name="id" required pattern="[a-z0-9-]+" maxlength="80"></label>
            <label class="hoc-field">Name<input name="name" required minlength="2" maxlength="120"></label>
            <label class="hoc-field">Eyebrow<input name="eyebrow" maxlength="120"></label>
            <label class="hoc-field">Tagline<input name="tagline" maxlength="240"></label>
            <label class="hoc-field">Image URL<input name="image" maxlength="2000"></label>
            <label class="hoc-field">Hero image URL<input name="heroImage" maxlength="2000"></label>
            <label class="hoc-field">Display order<input name="sortOrder" type="number" min="0" step="1" value="0"></label>
            <label class="hoc-field hoc-field--full">Description<textarea name="description" rows="3" maxlength="2000"></textarea></label>
            <div class="hoc-field--full hoc-admin-checkboxes"><label><input name="isActive" type="checkbox" checked> Active</label></div>
            <div class="hoc-field--full hoc-admin-inline-form">
              <button type="submit" class="hoc-btn">Save collection</button>
              <button type="button" class="hoc-btn hoc-btn--outline" data-admin-collection-clear>Clear form</button>
            </div>
          </form>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Collection</th><th>Status</th><th>Order</th><th>Actions</th></tr></thead>
              <tbody>
                ${
                  collections.length
                    ? collections.map((collection) => `
                      <tr>
                        <td>${esc(collection.name)}<br><small>${esc(collection.id)}</small></td>
                        <td>${collection.isActive ? 'Active' : 'Hidden'}</td>
                        <td>${esc(collection.sortOrder || 0)}</td>
                        <td class="hoc-admin-inline-form">
                          <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-admin-edit-collection="${esc(collection._id)}">Edit</button>
                          <button type="button" class="hoc-clear-btn" data-admin-delete-collection="${esc(collection._id)}">Delete</button>
                        </td>
                      </tr>`).join('')
                    : '<tr><td colspan="4">No collections found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section" id="hoc-admin-stories">
          <h2 class="hoc-section-title">Stories</h2>
          <form id="hoc-admin-story-form" class="hoc-form-grid hoc-admin-form">
            <input type="hidden" name="editId">
            <label class="hoc-field">Index<input name="index" type="number" min="0" step="1" required></label>
            <label class="hoc-field">Slug<input name="slug" required pattern="[a-z0-9-]+" maxlength="120"></label>
            <label class="hoc-field">Key<input name="key" required maxlength="120"></label>
            <label class="hoc-field">Title<input name="title" required minlength="2" maxlength="160"></label>
            <label class="hoc-field">Eyebrow<input name="eyebrow" maxlength="120"></label>
            <label class="hoc-field">Read time<input name="readTime" maxlength="40"></label>
            <label class="hoc-field hoc-field--full">Excerpt<textarea name="excerpt" rows="2" required maxlength="500"></textarea></label>
            <label class="hoc-field hoc-field--full">Paragraphs (one per line)<textarea name="paragraphs" rows="5"></textarea></label>
            <label class="hoc-field hoc-field--full">Featured product keys (comma-separated)<input name="featuredKeys"></label>
            <div class="hoc-field--full hoc-admin-checkboxes"><label><input name="isPublished" type="checkbox" checked> Published</label></div>
            <div class="hoc-field--full hoc-admin-inline-form">
              <button type="submit" class="hoc-btn">Save story</button>
              <button type="button" class="hoc-btn hoc-btn--outline" data-admin-story-clear>Clear form</button>
            </div>
          </form>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Story</th><th>Status</th><th>Index</th><th>Actions</th></tr></thead>
              <tbody>
                ${
                  adminStories.length
                    ? adminStories.map((story) => `
                      <tr>
                        <td>${esc(story.title)}<br><small>${esc(story.slug)}</small></td>
                        <td>${story.isPublished ? 'Published' : 'Draft'}</td>
                        <td>${esc(story.index)}</td>
                        <td class="hoc-admin-inline-form">
                          <button type="button" class="hoc-btn hoc-btn--outline hoc-btn--sm" data-admin-edit-story="${esc(story._id)}">Edit</button>
                          <button type="button" class="hoc-clear-btn" data-admin-delete-story="${esc(story._id)}">Delete</button>
                        </td>
                      </tr>`).join('')
                    : '<tr><td colspan="4">No stories found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section" id="hoc-admin-promos">
          <h2 class="hoc-section-title">Promo codes</h2>
          <form id="hoc-admin-promo-form" class="hoc-admin-inline-form">
            <label class="hoc-field">Code<input name="code" required minlength="2" maxlength="32"></label>
            <label class="hoc-field">Description<input name="description" maxlength="200"></label>
            <label class="hoc-field">Type<select name="type"><option value="percent">Percent</option><option value="fixed">Fixed amount</option></select></label>
            <label class="hoc-field">Value<input name="value" type="number" min="0" step="any" required></label>
            <label class="hoc-field">Minimum subtotal<input name="minSubtotal" type="number" min="0" value="0"></label>
            <button type="submit" class="hoc-btn">Create promo</button>
          </form>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Code</th><th>Offer</th><th>Usage</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${
                  promos.length
                    ? promos
                        .map(
                          (promo) => `
                            <tr>
                              <td><strong>${esc(promo.code)}</strong><br>${esc(promo.description || '')}</td>
                              <td>${promo.type === 'percent' ? `${esc(promo.value)}%` : money(promo.value)}</td>
                              <td>${esc(promo.usedCount || 0)} / ${promo.usageLimit ? esc(promo.usageLimit) : 'unlimited'}</td>
                              <td>${promo.isActive ? 'Active' : 'Inactive'}</td>
                              <td><button type="button" class="hoc-clear-btn" data-admin-delete-promo="${esc(promo._id)}">Delete</button></td>
                            </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="5">No promo codes found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section" id="hoc-admin-messages">
          <h2 class="hoc-section-title">Contact inquiries</h2>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Received</th><th>From</th><th>Message</th><th>Manage</th></tr></thead>
              <tbody>
                ${
                  messages.length
                    ? messages
                        .map(
                          (message) => `
                            <tr>
                              <td>${esc(dateLabel(message.createdAt))}<br>${esc(message.subject)}</td>
                              <td>${esc(message.name)}<br>${esc(message.email)}${message.orderNumber ? `<br>Order ${esc(message.orderNumber)}` : ''}</td>
                              <td>${esc(message.message)}</td>
                              <td>
                                <form data-admin-message-form="${esc(message._id)}" class="hoc-admin-inline-form">
                                  <select name="status" aria-label="Inquiry status">
                                    ${['open', 'in_progress', 'resolved'].map((status) => `<option value="${status}"${status === message.status ? ' selected' : ''}>${status.replace('_', ' ')}</option>`).join('')}
                                  </select>
                                  <input name="adminNote" value="${esc(message.adminNote || '')}" placeholder="Internal note" aria-label="Internal note">
                                  <button type="submit" class="hoc-btn hoc-btn--sm">Save</button>
                                </form>
                              </td>
                            </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="4">No contact inquiries.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="hoc-admin-section">
          <h2 class="hoc-section-title">Newsletter subscribers (${subscribers.length})</h2>
          <div class="hoc-table-wrap">
            <table class="hoc-table">
              <thead><tr><th>Email</th><th>Preferences</th><th>Status</th><th>Subscribed</th></tr></thead>
              <tbody>
                ${
                  subscribers.length
                    ? subscribers
                        .map(
                          (subscriber) => `
                            <tr>
                              <td>${esc(subscriber.email)}</td>
                              <td>${esc((subscriber.preferences || []).join(', '))}</td>
                              <td>${esc(subscriber.status)}</td>
                              <td>${esc(dateLabel(subscriber.createdAt))}</td>
                            </tr>`
                        )
                        .join('')
                    : '<tr><td colspan="4">No subscribers found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>`;
}
