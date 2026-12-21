# House of Colors

Responsive storefront with a static demo catalog and an optional Node.js API. The browser keeps the demo experience when the API is unavailable; with a connected API it loads MongoDB products and enables customer accounts, saved carts and wishlists, promo validation, shipping quotes, newsletter subscriptions, order creation, and Flutterwave checkout.

Administrators can sign in through the Account page and open the dashboard at `#admin`. It manages products, orders, promo codes, uploaded product images, contact inquiries, newsletter subscribers, and payment refunds using the protected API. Customer-directory and collection/story editing are not currently provided by the API.

## Frontend

Requires Node.js 20 or newer.

```powershell
npm install
npm run dev
npm run build
npm run preview
```

Copy `.env.example` to `.env` and set `VITE_API_URL` to the API's `/api` URL. Set `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` when Turnstile verification is enabled on the backend.

## API

See [server/README.md](./server/README.md) for the full endpoint list, configuration, integration setup, and production requirements. The initial seed catalog is sample data and cannot be purchased when `NODE_ENV=production`.

## Recommended supporting services

Use a shipping provider such as Terminal Africa or Shipbubble for live Nigerian delivery rates and tracking. Add Sentry for error monitoring, Upstash Redis for distributed rate limiting/queues as traffic grows, and Termii only if SMS notifications are needed. Analytics such as PostHog or Plausible should be added after privacy and consent requirements are decided.
