# Just Friends store (build 1)

Custom storefront: Next.js (App Router) + TypeScript, Postgres via Drizzle, and a
hosted-redirect checkout behind a `PaymentProvider` interface.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No database setup is needed for local development. With `DATABASE_URL` unset the
app uses an embedded Postgres (PGlite) stored in `./.data`, and creates and seeds
it on first use. Delete `./.data` (with the dev server stopped) to reset it.

```bash
npm run test:e2e   # 11 checks of the purchase path on a throwaway database
npm run typecheck
npm run build
```

## Before launch

1. **Database.** Create a Postgres database, set `DATABASE_URL`, then run
   `npm run db:migrate` and `npm run db:seed`.
2. **Payments.** Only the `mock` provider exists (a labelled test page; no money
   moves, and it refuses to run in production). Pick PayFast, Yoco or Paystack,
   implement `src/lib/payments/types.ts` in a new file and register it in
   `src/lib/payments/index.ts`. Nothing else in checkout needs to change.
3. **Email.** `src/lib/email.ts` only writes to the server log. Connect a provider
   so order confirmations and order-lookup links are actually sent.
4. **Placeholders.** Prices, stock, descriptions and the delivery rate in
   `src/db/seed-data.ts` are placeholders. So is everything in [square brackets]
   on the contact, returns, size guide, privacy and terms pages.
5. **Environment.** Copy `.env.example` to `.env.local` and set a long random
   `PAYMENT_WEBHOOK_SECRET` and the real `APP_URL`.
6. **Not built yet.** Bot challenge (Turnstile) on checkout and order lookup;
   the rate limiter is in-memory and suits a single server only; CI with secret
   scanning and dependency audit; an admin screen (catalogue edits are made in
   `seed-data.ts` or directly in the database for now).

## Where things are

| Path | What |
| --- | --- |
| `src/db/schema.ts` | All tables. Money is integer cents in ZAR, VAT-inclusive. |
| `src/db/seed-data.ts` | The starting catalogue (products, variants, images, delivery, discount). |
| `src/lib/pricing.ts` | Server-side cart pricing. The browser only sends variant IDs and quantities. |
| `src/lib/orders.ts` | Checkout (reservations, pending order) and webhook handling (idempotent, amount-checked, atomic stock decrement). |
| `src/lib/payments/` | Provider interface, webhook signature, mock provider. |
| `src/lib/catalog.ts` | Cached catalogue reads, filtering, live availability. |
| `src/app/` | Pages: home, `/products` (listing and search), `/products/[slug]`, `/checkout`, `/order/[token]`, `/order-lookup`, static pages, error pages. |
| `src/app/globals.css` | Design tokens: colours, type scale, buttons. |
| `public/products/` | Product photos, cropped to 4:5. |

## How an order flows

1. Checkout reprices the cart from the database, locks the variants, checks
   stock minus live reservations, and creates a `pending` order plus reservations
   (15 minutes by default, `RESERVATION_TTL_MINUTES`).
2. The shopper is redirected to the provider's hosted page. Card data never
   reaches this app.
3. The provider calls `/api/webhooks/payment`. The signature is verified over the
   raw body, the event ID is stored under a unique constraint (repeats are
   no-ops), the payment is re-fetched from the provider, and the amount and
   currency must match the order. Only then is stock decremented and the order
   marked `paid`. The browser's return URL only displays the order.
4. Orders that need a person (amount mismatch, or paid after the reservation
   expired and stock ran out) are flagged with `needs_review`.

## Adding or changing products

Edit `PRODUCTS` in `src/db/seed-data.ts`, put 4:5 images in `public/products/`,
then reset the dev database. On a live database, insert or update rows directly.
A product with `status: "draft"` is hidden and cannot be bought.
