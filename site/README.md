# ליבי במזרח — site

Static landing page + native order form + password-protected admin page,
built for Cloudflare Pages (static hosting) + Cloudflare Pages Functions
(serverless API) + Cloudflare D1 (database).

## Structure

- `public/` — everything served as-is: the landing page, `/order/` (customer
  order form), and the hidden admin path.
- `functions/` — Cloudflare Pages Functions (serverless API routes), mapped
  automatically from file paths under `functions/api/...` to `/api/...`.
- `schema.sql` — D1 table definition for `orders`.
- `wrangler.toml` — Cloudflare project config (needs a real D1 database id
  once the database is created — see below).

## Local development

```
cd site
npx wrangler@4 pages dev public \
  --d1 DB=libi-bamizrach-orders \
  --binding ADMIN_PASSWORD=<pick-a-password> \
  --binding SESSION_SECRET=<any-long-random-string> \
  --binding BIT_PHONE=<your-bit-phone-number>
```

First time only, apply the schema to the local D1 database (the exact
command depends on wrangler's local state layout — ask Claude to help if
it doesn't "just work", this part is a bit fiddly locally).

## Required environment variables / secrets (set in Cloudflare dashboard before going live)

| Name | Purpose |
|---|---|
| `ADMIN_PASSWORD` | Password for the admin page login. |
| `SESSION_SECRET` | Random long string used to sign admin login sessions. Generate once, keep secret, never reuse elsewhere. |
| `BIT_PHONE` | Your Bit-linked phone number, shown to customers in payment instructions after they submit an order. |
| `ADMIN_ALERT_EMAIL` *(optional)* | Email address to notify when a new order comes in. |
| `RESEND_API_KEY` *(optional)* | API key from [resend.com](https://resend.com) (free tier) used to send that alert email. Leave unset to disable alert emails entirely — orders still work fine without it. |
| `RESEND_FROM` *(optional)* | "From" address for alert emails (must be a domain verified in Resend). |

## Admin page

Lives at a long, unguessable path (currently `/panel-d4b572c77366/`) rather
than `/admin/` — not indexed, not linked from anywhere on the site. Still
requires the admin password to see anything. If this URL ever leaks, ask
Claude to rename the folder to a fresh random path.

## Database

Create the real (non-local) D1 database once, before first deploy:

```
npx wrangler@4 d1 create libi-bamizrach-orders
```

Copy the `database_id` it prints into `wrangler.toml` (replacing
`REPLACE_WITH_REAL_D1_DATABASE_ID`), then apply the schema:

```
npx wrangler@4 d1 execute libi-bamizrach-orders --remote --file=schema.sql
```

## Pricing

Box price and delivery fee are set in `functions/_lib/pricing.js` — change
them there (not in the HTML) if prices change, since the server always
recomputes the total rather than trusting whatever the browser sends.

## Not built yet (deliberately deferred)

- Shipment-tracking emails ("your order shipped") and thank-you emails —
  the DB already has a `fulfillment_status` / `shipped_at` column and a
  "mark as shipped" button in the admin page so this can be added later
  without a schema change.
- Actual Cloudflare hosting/deployment — this repo is ready to deploy but
  hasn't been pushed to a live Cloudflare Pages project yet.
