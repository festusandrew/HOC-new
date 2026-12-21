const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
let accessToken = '';

export function setApiToken(token) {
  accessToken = token || '';
}

export function getApiToken() {
  return accessToken;
}

async function request(path, { method = 'GET', body, headers = {}, retry = true } = {}) {
  const opts = {
    method,
    credentials: 'include',
    headers: {
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
  };
  if (body !== undefined) {
    opts.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, opts);

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    try {
      const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        if (refreshData?.data?.accessToken) {
          setApiToken(refreshData.data.accessToken);
          return request(path, { method, body, headers, retry: false });
        }
      }
    } catch {
      // Refresh failed; fall through
    }
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = payload.code;
    err.details = payload.details;
    throw err;
  }
  return payload;
}

export const api = {
  health: () => request('/health'),

  auth: {
    register: (data) => request('/auth/register', { method: 'POST', body: data }),
    login: (data) => request('/auth/login', { method: 'POST', body: data }),
    refresh: () => request('/auth/refresh', { method: 'POST' }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),
    forgotPassword: (email, turnstileToken = '') =>
      request('/auth/forgot-password', { method: 'POST', body: { email, turnstileToken } }),
    resetPassword: (token, password) =>
      request('/auth/reset-password', { method: 'POST', body: { token, password } }),
  },

  users: {
    updateProfile: (data) => request('/users/me', { method: 'PATCH', body: data }),
    updatePassword: (data) => request('/users/me/password', { method: 'PATCH', body: data }),
    addresses: () => request('/users/me/addresses'),
    addAddress: (data) => request('/users/me/addresses', { method: 'POST', body: data }),
    updateAddress: (id, data) => request(`/users/me/addresses/${id}`, { method: 'PATCH', body: data }),
    deleteAddress: (id) => request(`/users/me/addresses/${id}`, { method: 'DELETE' }),
  },

  products: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      }
      const query = qs.toString();
      return request(`/products${query ? `?${query}` : ''}`);
    },
    get: (key) => request(`/products/${encodeURIComponent(key)}`),
    create: (data) => request('/products', { method: 'POST', body: data }),
    update: (id, data) => request(`/products/${id}`, { method: 'PATCH', body: data }),
    remove: (id) => request(`/products/${id}`, { method: 'DELETE' }),
    reviews: (key) => request(`/products/${encodeURIComponent(key)}/reviews`),
    addReview: (key, data) => request(`/products/${encodeURIComponent(key)}/reviews`, { method: 'POST', body: data }),
    removeReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),
  },

  collections: {
    list: () => request('/collections'),
    get: (slug) => request(`/collections/${encodeURIComponent(slug)}`),
    create: (data) => request('/collections', { method: 'POST', body: data }),
    update: (id, data) => request(`/collections/${id}`, { method: 'PATCH', body: data }),
    remove: (id) => request(`/collections/${id}`, { method: 'DELETE' }),
  },

  stories: {
    list: () => request('/stories'),
    get: (id) => request(`/stories/${encodeURIComponent(id)}`),
    create: (data) => request('/stories', { method: 'POST', body: data }),
    update: (id, data) => request(`/stories/${id}`, { method: 'PATCH', body: data }),
    remove: (id) => request(`/stories/${id}`, { method: 'DELETE' }),
  },

  cart: {
    get: () => request('/cart'),
    sync: (items, promoCode = '') => request('/cart', { method: 'PUT', body: { items, promoCode } }),
    clear: () => request('/cart', { method: 'DELETE' }),
  },

  wishlist: {
    get: () => request('/wishlist'),
    add: (key) => request(`/wishlist/${encodeURIComponent(key)}`, { method: 'POST' }),
    remove: (key) => request(`/wishlist/${encodeURIComponent(key)}`, { method: 'DELETE' }),
  },

  promos: {
    validate: (code, subtotal) => request('/promos/validate', { method: 'POST', body: { code, subtotal } }),
    list: () => request('/promos'),
    create: (data) => request('/promos', { method: 'POST', body: data }),
    remove: (id) => request(`/promos/${id}`, { method: 'DELETE' }),
  },

  shipping: {
    rates: (state, subtotal) => request('/shipping/rates', { method: 'POST', body: { state, subtotal } }),
  },

  orders: {
    create: (data) => request('/orders', { method: 'POST', body: data }),
    list: () => request('/orders'),
    get: (orderNumber, email = '') =>
      request(`/orders/${encodeURIComponent(orderNumber)}${email ? `?email=${encodeURIComponent(email)}` : ''}`),
    updateStatus: (id, data) => request(`/orders/${id}/status`, { method: 'PATCH', body: data }),
    cancel: (id) => request(`/orders/${id}/cancel`, { method: 'POST' }),
  },

  payments: {
    initFlutterwave: (orderNumber, redirectUrl) =>
      request('/payments/flutterwave/initialize', { method: 'POST', body: { orderNumber, redirectUrl } }),
    verifyFlutterwave: (transactionId, txRef) =>
      request(
        `/payments/flutterwave/verify?transaction_id=${encodeURIComponent(transactionId)}&tx_ref=${encodeURIComponent(
          txRef
        )}`
      ),
    refundFlutterwave: (orderId, amount) =>
      request('/payments/flutterwave/refund', {
        method: 'POST',
        body: { orderId, ...(amount === undefined ? {} : { amount }) },
      }),
  },

  uploads: {
    sign: (folder) => request('/uploads/sign', { method: 'POST', body: folder ? { folder } : {} }),
    signedImage: async (file, folder = 'products') => {
      const signatureResponse = await request('/uploads/sign', { method: 'POST', body: { folder } });
      const signature = signatureResponse.data;
      if (signature?.mode !== 'live') {
        throw new Error(signature?.message || 'Cloudinary signed uploads are not configured.');
      }

      const form = new FormData();
      form.append('api_key', signature.apiKey);
      form.append('timestamp', String(signature.timestamp));
      form.append('signature', signature.signature);
      form.append('folder', signature.folder);
      form.append('file', file);
      const response = await fetch(signature.uploadUrl, { method: 'POST', body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error?.message || `Cloudinary upload failed (${response.status}).`);
      }
      return {
        success: true,
        data: {
          url: payload.secure_url,
          publicId: payload.public_id,
          width: payload.width,
          height: payload.height,
          format: payload.format,
        },
      };
    },
    image: (file) => {
      const form = new FormData();
      form.append('image', file);
      return request('/uploads/image', { method: 'POST', body: form });
    },
    remove: (publicId) => request(`/uploads/${encodeURIComponent(publicId)}`, { method: 'DELETE' }),
  },

  newsletter: {
    subscribe: (email, preferences, turnstileToken = '') =>
      request('/newsletter/subscribe', { method: 'POST', body: { email, preferences, turnstileToken } }),
    unsubscribe: (email) => request('/newsletter/unsubscribe', { method: 'POST', body: { email } }),
    subscribers: () => request('/newsletter/subscribers'),
  },

  contact: {
    send: (data) => request('/contact', { method: 'POST', body: data }),
    list: () => request('/contact'),
    update: (id, data) => request(`/contact/${id}`, { method: 'PATCH', body: data }),
  },

  admin: {
    dashboard: () => request('/admin/dashboard'),
    customers: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/admin/customers${query ? `?${query}` : ''}`);
    },
  },
};
