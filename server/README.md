# House of Colors — Node.js Backend API

Production-ready REST API powering House of Colors with:
- **MongoDB** (`mongoose`) — products, collections, stories, users, addresses, carts, wishlists, orders, reviews, promos, newsletter, contact messages
- **Flutterwave v3** — hosted checkout initialization, server-side verification, idempotent webhook handler, refunds
- **Brevo (Sendinblue)** — transactional emails (welcome, password reset, order confirmation, shipping updates, contact alerts) & newsletter list sync
- **Cloudinary** — signed direct uploads, server-side image upload via `multer`, transformation URLs, deletion
- **Cloudflare** — real-IP rate limiting (`CF-Connecting-IP`), optional **Turnstile** bot protection on auth/contact/newsletter routes, proxy trust

## Quick Start

```bash
cd server
cp .env.example .env   # Fill in your MongoDB, Flutterwave, Brevo, Cloudinary & JWT secrets
npm install
npm run seed           # Seeds 12 demo products, 4 collections, 5 stories, promos, and admin user
npm run dev            # Runs API on http://localhost:5000
npm test               # Runs backend configuration tests
```

## Running with PM2

```bash
# Install PM2 globally (or locally via npx)
npm i -g pm2

# Start the API in production mode
pm2 start npm --name "house-of-colors-api" -- run start

# Optional: save the process list and auto-start on system boot
pm2 save
pm2 startup

# View logs
pm2 logs

# Stop and delete the process
pm2 delete house-of-colors-api
```

Health check: `GET http://localhost:5000/api/health`

The seed catalog is intentionally retained for development and is marked as sample data. Production order creation rejects sample products; update product records with real descriptions, prices, imagery, inventory, and `isDemoData: false` before accepting live orders.

Production startup validates MongoDB, distinct strong JWT secrets, live Flutterwave credentials, Brevo, Cloudinary, the HTTPS storefront URL, and a strong admin seed password. The API will not start with the demo payment configuration or a failed MongoDB connection.

## Complete Endpoint Reference

### Health
- `GET /api/health` — DB status & integration readiness (`configured` vs `demo`)

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register customer + send Brevo welcome email
- `POST /api/auth/login` — Sign in, issue JWT access token + HttpOnly refresh cookie
- `POST /api/auth/refresh` — Rotate refresh token & issue new access token
- `POST /api/auth/logout` — Revoke refresh token & clear cookie
- `POST /api/auth/forgot-password` — Generate reset token + send Brevo email
- `POST /api/auth/reset-password` — Verify token & update password
- `GET /api/auth/me` — Current authenticated user

### Users & Addresses (`/api/users`) — Auth required
- `PATCH /api/users/me` — Update profile name/phone
- `PATCH /api/users/me/password` — Change password
- `GET /api/users/me/addresses` — List saved addresses
- `POST /api/users/me/addresses` — Add address
- `PATCH /api/users/me/addresses/:id` — Update address
- `DELETE /api/users/me/addresses/:id` — Remove address

### Catalog & Editorial (`/api`)
- `GET /api/products` — Query params: `q`, `category`, `color`, `size`, `fit`, `collection`, `minPrice`, `maxPrice`, `priceRanges`, `isNew`, `isBestSeller`, `sort`, `page`, `limit` (returns `pagination` + live `facets`)
- `GET /api/products/:keyOrId` — Product detail + related items
- `POST /api/products` *(admin)* — Create product
- `PATCH /api/products/:id` *(admin)* — Update product
- `DELETE /api/products/:id` *(admin)* — Delete product
- `GET /api/products/:key/reviews` — List product reviews
- `POST /api/products/:key/reviews` — Submit review (auto-marks verified purchase when signed in)
- `DELETE /api/reviews/:id` *(owner/admin)* — Delete review
- `GET /api/collections` / `GET /api/collections/:slug` — Public reads return active collections; admins can read inactive collections too
- `POST /api/collections`, `PATCH /api/collections/:id`, `DELETE /api/collections/:id` *(admin)*
- `GET /api/stories` / `GET /api/stories/:id` — Public reads return published stories; admins can list drafts
- `POST /api/stories`, `PATCH /api/stories/:id`, `DELETE /api/stories/:id` *(admin)*

### Cart, Wishlist, Promos, Shipping & Orders (`/api`)
- `GET / PUT / DELETE /api/cart` *(auth)* — Sync shopping bag to MongoDB
- `GET /api/wishlist` *(auth)*, `POST / DELETE /api/wishlist/:productKey` *(auth)*
- `POST /api/promos/validate` — Validate discount code against subtotal
- `GET / POST / DELETE /api/promos` *(admin)* — Manage promo codes
- `POST /api/shipping/rates` — Nigeria shipping calculator (Lagos Express, Lagos Standard, Major Cities, Nationwide, Victoria Island Studio Pickup)
- `POST /api/orders` — Create pending order with server-recalculated totals & promo usage
- `GET /api/orders` *(auth)* — Own orders (or all orders for admin)
- `GET /api/orders/:orderNumber` — Owner/admin or `?email=` guest lookup
- `PATCH /api/orders/:id/status` *(admin)* — Update fulfillment status + send Brevo email
- `POST /api/orders/:id/cancel` *(owner/admin)* — Cancel unshipped order

### Payments — Flutterwave (`/api/payments/flutterwave`)
- `POST /api/payments/flutterwave/initialize` — Generate Flutterwave Standard payment link (or demo callback link if keys unset)
- `GET /api/payments/flutterwave/verify?transaction_id=&tx_ref=` — Server-side verification, amount/currency match, mark paid, clear cart, send Brevo receipt
- `POST /api/payments/flutterwave/webhook` — Verifies `verif-hash`, idempotent event tracking
- `POST /api/payments/flutterwave/refund` *(admin)* — Process refund

### Uploads — Cloudinary (`/api/uploads`) — Admin required
- `POST /api/uploads/sign` — Signed direct-upload params
- `POST /api/uploads/image` — Server upload (`multipart/form-data`, field `image`)
- `DELETE /api/uploads/:publicId` — Destroy asset

### Newsletter, Contact & Admin
- `POST /api/newsletter/subscribe` — Saves to MongoDB & syncs contact to Brevo
- `POST /api/newsletter/unsubscribe` — Marks unsubscribed & blacklists in Brevo
- `GET /api/newsletter/subscribers` *(admin)*
- `POST /api/contact` — Saves inquiry & emails admin via Brevo
- `GET /api/contact` *(admin)*, `PATCH /api/contact/:id` *(admin)*
- `GET /api/admin/dashboard` *(admin)* — Revenue, order counts, customer count, subscribers, open inquiries, recent orders
- `GET /api/admin/customers` *(admin)* — Paginated customer directory with optional `q` search

The storefront admin dashboard is available at `#admin` after signing in with an admin account. It consumes dashboard, order, customer, product, collection, story, promo, upload, inquiry, subscriber, and refund endpoints. Customer data is limited to name, email, phone, and join date in the admin directory. Collection deletion also removes the deleted collection name from product assignments.

The storefront includes account profile, password, address, order history, guest order lookup, eligible unpaid-order cancellation, and review deletion workflows. Catalog search, filters, sorting, live facets, and pagination use the API; product detail pages fetch the API detail route. Admins can create, edit, publish, and delete collections and stories, upload product images through Cloudinary signed uploads, and delete media assets by Cloudinary public ID. Remove an image URL from products before deleting its asset.

### Frontend connection notes

- The storefront loads products, collections, and published stories from the API when the database is connected; static catalog content remains the fallback when the API is unavailable.
- Flutterwave checkout initializes payment on the server and verifies the returned transaction server-side. Configure live `FLW_SECRET_KEY`, `FLW_SECRET_HASH`, `FLW_CALLBACK_URL`, and a reachable public webhook URL before production. A live provider transaction cannot be tested without configured Flutterwave credentials.
- The payment webhook is called by Flutterwave, not by the browser. Configure its URL as `https://<api-host>/api/payments/flutterwave/webhook` in the Flutterwave dashboard.
- Shipping rates are estimates from the local calculator, not a connected courier service. Live carrier rates, labels, and tracking still require a chosen provider and credentials.

## Suggested additional services

- **Shipping**: integrate Terminal Africa, Shipbubble, or a Nigerian courier API for live labels, tracking, and delivery quotes; the current rates are configurable estimates.
- **Monitoring**: Sentry for API/frontend exceptions and uptime monitoring for the API health endpoint.
- **Caching and jobs**: Upstash Redis for distributed rate limits and a durable job queue for email, order updates, and webhook retries once traffic requires it.
- **SMS/WhatsApp**: Termii for Nigerian order and delivery notifications, with opt-in and delivery-failure handling.
- **Product analytics**: PostHog or privacy-focused Plausible; avoid adding analytics until consent and retention requirements are settled.
