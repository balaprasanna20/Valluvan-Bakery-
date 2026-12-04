# Valluvan Bakery & Cafe storefront

## Local setup

- Install dependencies with `npm install`.
- Copy `.env.example` to `.env.local` and set a long random `AUTH_SECRET` plus unique `ADMIN_EMAIL` and `ADMIN_PASSWORD` values.
- Run `npm run dev` and visit `/admin` to manage products, stock, orders, customer support, reviews, messages, and offers.

The development-only admin credentials are `admin@valluvan.local` / `ValluvanAdmin123!`. Set your own credentials before deploying. Production mode disables these development defaults and requires `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

## Email delivery

Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `.env.local`. Resend requires a verified sending domain/address. Until both settings are valid, messages are saved in the admin outbox and registration/reset flows expose development codes only while running locally. The app does not contain or generate a Resend API key.

The `/api/admin/jobs` endpoint schedules abandoned-cart reminders, birthday/anniversary coupons, and review requests. Set `CRON_SECRET` and call it periodically with `Authorization: Bearer <CRON_SECRET>` (for example, hourly). Admins can also run it from `/admin`.

## Store behavior

- Product prices, stock checks, coupon eligibility, and order totals are validated on the server.
- Checkout is a simulated test mode. UPI/card success or failure is selected in the UI; no gateway charges real money. COD creates a pending-payment order.
- Orders, carts, users, coupons, reviews, support tickets, and local email messages are stored in `.local-data/store.json` for this single-process demo.
- Before multi-instance or production use, move this file-backed store to a transactional database and configure backups. It is ignored by Git because it contains personal customer/order data.
- Order invoices are available as PDF downloads from the signed-in account.
