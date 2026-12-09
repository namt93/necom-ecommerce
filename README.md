# Necom

Necom is a side-project e-commerce app built as a small microservice monorepo: three Express + TypeScript services and a React storefront. The plan is to add an API gateway and Stripe payments.

> **Status:** 🚧 Work in progress. The monorepo, the service skeletons (health checks only), the anonymous product list in the web app and the local PostgreSQL setup (Docker Compose, per-service database connection, migration scripts) exist. Everything else in this README is **planned**.

## Architecture

```
          Web (React + Vite) ──── login ────▶ Auth0                  (planned)
                 │
                 ▼
         ┌───────────────┐
         │  API Gateway  │   NGINX: routing, TLS, security headers   (planned)
         └───────┬───────┘
       ┌─────────┼───────────┐
       ▼         ▼           ▼
      User     Product     Order ◀──── Stripe webhooks        (planned)
     Service   Service    Service ────▶ Stripe API            (planned)
       │         │           │
       │         │           │    each service verifies Auth0
       │         │           │    access tokens itself (planned)
       └─────────┼───────────┘
                 ▼
     PostgreSQL (one DB per service)                (order: no tables yet)
```

### Services

| Service     | Responsibility                                                                      | Port | Status                                               |
| ----------- | ----------------------------------------------------------------------------------- | ---- | ---------------------------------------------------- |
| **User**    | Profile, roles, saved addresses, feature flags (planned). Login is handled by Auth0 | 3013 | ✅ Skeleton (`/health` only), plus the `users` table |
| **Product** | Products, categories, prices, stock                                                 | 3012 | ✅ Skeleton (`/health` only)                         |
| **Order**   | Cart, checkout, order status, Stripe payments + webhooks                            | 3011 | ✅ Skeleton (`/health` only)                         |
| **Web**     | Storefront UI                                                                       | 5173 | ✅ Product list (anonymous)                          |
| **Gateway** | Single entry point: routes `/api/users`, `/api/products`, `/api/orders`             | 8080 | 📝 Planned                                           |

### Design rules

1. **Database per service.** Each service owns its own database, and no service reads another service's tables.
2. **REST only.** Services talk to each other over plain HTTP. There's no message broker for now.
3. **Each service verifies the Auth0 token itself (planned).** Services check the access token's signature, issuer, audience and expiry with `express-oauth2-jwt-bearer`, and read the user id from the token's `sub` (never the email). The gateway doesn't authenticate, and there is no `X-User-Id` header.
4. **Only the Order service talks to Stripe.** No other service holds Stripe keys.

## Authentication and authorization (planned)

Nothing here is built yet, and Auth0 isn't set up.

- [Auth0](https://auth0.com) handles sign-up, login, social login, password reset and email verification, and issues the tokens. Our services never see or store a password.
- Each service verifies the Auth0 access token itself and identifies the user by the token's `sub`.
- Each service that verifies tokens keeps its own small copy of the verification setup in `src/middleware/`. A shared package is only considered if the copies drift apart or a fourth service needs them.
- Every query on user-owned data (cart, orders, addresses) filters by `sub`. Someone else's resource returns 404.
- The user service keeps a `users` table keyed by `sub` with a `customer` or `admin` role, created on the first `GET /users/me`. Admin-only endpoints ask the user service for the role and deny the request if it can't be reached. A single `requireAdmin` middleware in the calling service makes that check and caches the role for up to a minute, never caching a failure as an allow.
- Hiding UI in the web app is not security. The server always enforces access.
- Web token storage is undecided: in memory (the Auth0 SPA SDK default) is safer; refresh tokens in `localStorage` would be a deliberate trade-off against XSS.

## Checkout flow with Stripe (planned)

Payments will use [Stripe Checkout](https://docs.stripe.com/payments/checkout), Stripe's hosted payment page, so card details never touch our servers. The result arrives through a webhook, so checkout happens in two steps:

```
Step 1: start checkout (synchronous)
POST /api/orders/checkout
  1. Order → Product : check prices and stock, then reserve stock
  2. Order           : create order (status = PENDING)
  3. Order → Stripe  : create Checkout Session (expires in 30 minutes)
  4. Browser is redirected to the Stripe-hosted payment page

Step 2: payment result (asynchronous, via webhook)
Stripe → Order service
  ├─ checkout.session.completed → order status = PAID
  └─ checkout.session.expired   → order status = CANCELLED
                                  Order → Product: restore stock
```

- The webhook is public (no JWT). It's secured by verifying the `Stripe-Signature` header against the **raw** request body.
- Stripe may deliver an event more than once, so duplicate event ids are ignored.
- An order is never marked `PAID` from the success redirect, only from the webhook.

## Tech stack

| Area              | Technology                                                                        | Status     |
| ----------------- | --------------------------------------------------------------------------------- | ---------- |
| Runtime           | Node.js 22                                                                        | ✅ In use  |
| Monorepo          | npm workspaces (`packages/*`, `services/*`, `web`)                                | ✅ In use  |
| Backend           | Express 5 + TypeScript (ESM, strict), `tsx watch` in dev                          | ✅ In use  |
| Frontend          | React 18 + TypeScript + Vite, Material UI 5, TanStack Query, React Router 7, Jest | ✅ In use  |
| Linting / format  | ESLint (flat config, typescript-eslint) + Prettier                                | ✅ In use  |
| CI                | GitHub Actions (free `ubuntu-latest` runners)                                     | ✅ In use  |
| Gateway           | NGINX                                                                             | 📝 Planned |
| Authentication    | Auth0                                                                             | 📝 Planned |
| Database          | PostgreSQL 17, Sequelize, umzug migrations                                        | ✅ In use  |
| Payments          | Stripe Checkout + webhooks                                                        | 📝 Planned |
| Local environment | Docker Compose (PostgreSQL)                                                       | ✅ In use  |
| Infrastructure    | Terraform                                                                         | 📝 Planned |

## Project structure

```
ecommerce/
├── .github/workflows/        # CI: check.code.yml, test.web.yml, test.product.yml
├── config/
│   └── flags.json            # feature flag values (empty for now)
├── docker/
│   └── postgres/
│       └── init.sh           # creates one database and role per service
├── packages/
│   ├── flags/                # feature flag library (placeholder)
│   └── shared/               # shared code (placeholder)
├── services/
│   ├── user/                 # Express service, port 3013
│   ├── product/              # Express service, port 3012
│   └── order/                # Express service, port 3011
│                             #   each has .env.example, src/config.ts, src/db.ts and a migration runner
#   (product and user: db/migrate.ts and db/migrations/, plus the product's db/seed.ts seed; order: src/migrate.ts)
├── web/                      # React + Vite storefront
├── .env.example              # Docker Compose settings (copy to .env)
├── docker-compose.yml        # PostgreSQL for local development
├── eslint.config.mjs
├── tsconfig.base.json
├── .prettierrc
├── .nvmrc
├── package.json
│
├── gateway/                  # 📝 planned: NGINX config
└── infra/terraform/          # 📝 planned
    ├── modules/              #    network, database, app-server, dns
    └── environments/prod/
```

## Getting started

### Prerequisites

- Node.js 22 and npm. If you use [nvm](https://github.com/nvm-sh/nvm), run `nvm use` (the repo has an `.nvmrc`).

### Install

```bash
git clone https://github.com/namt93/necom-ecommerce.git
cd necom-ecommerce
npm install
```

### Start PostgreSQL

Docker Compose runs one PostgreSQL container with a separate database and login role per service (`user_db`, `product_db`, `order_db`). A role can only connect to its own database.

```bash
cp .env.example .env              # then set real passwords in .env
docker compose up -d --wait       # PostgreSQL on localhost:6001
```

The databases and roles are created only the first time, when the data volume is empty. If you change a username or password in `.env` afterwards, reset the volume with `docker compose down -v` (this deletes all data), then run `docker compose up -d --wait` again.

### Configure the services

Each service reads its settings from its own `.env`:

```bash
cp services/user/.env.example services/user/.env       # repeat for product and order
```

Set `DB_PASSWORD` to the matching password from the root `.env` (`USER_DB_PASSWORD` for the user service, and so on). A service refuses to start if a required variable is missing, or if it can't connect to its database.

### Run a service

```bash
npm run dev -w services/user      # also: services/product, services/order
curl localhost:3013/health        # {"status":"ok","service":"user"}
```

`PORT` falls back to the service default (3013 / 3012 / 3011).

### Run migrations

```bash
npm run db:migrate -w services/product         # run pending migrations
npm run db:migrate:undo -w services/product    # revert the last one
```

Migrations live in `services/<name>/db/migrations/`: a frozen SQL baseline in `files/`, plus one TypeScript migration per later change. `db:migrate` loads the baseline into an empty database and skips it otherwise, then applies pending migrations, each in its own transaction. `db:migrate:undo` reverts only the last TypeScript migration, never the baseline. To reset a local database use `docker compose down -v`.

The product and user services are on this layout; the order service still uses `src/migrate.ts`. The product baseline has `categories`, `products`, `product_variants` (SKU, `price`, `sale_price` and `stock` live here, in whole VND), `product_images` (relative `path`), and the option tables `option_types`, `option_values` (shared lookup data with integer ids) and `variant_option_values` for size, colour and similar choices. The user baseline has `users` (`sub`, `role` `customer` or `admin`, display name, avatar URL).

### Seed development data

The product service can fill its database with a fixed development catalog: 3 categories (Áo thun nam and Áo khoác thể thao nam with 42 products each, Áo sơ mi nam with 41), 125 products in total, 992 variants in sizes S to XL and colours Đen and Trắng, and 372 placeholder image paths. The image files don't exist. Product names combine a style and a material from per-category lists in `catalog.ts`, for example `Áo thun nam basic cotton`.

```bash
npm run db:migrate -w services/product         # the tables must exist first
npm run db:seed -w services/product            # add the development catalog
```

- **Safe to re-run.** Each run only adds what's missing, and never updates or deletes rows. Each step prints how many rows it created and skipped, so a second run reports 0 created.
- **All or nothing.** The whole seed runs in one transaction, so a failure leaves the database unchanged and exits with a non-zero code.
- **Development only.** It refuses to run when `NODE_ENV=production`.
- **Same data every time.** It uses no random values, so every fresh database gets the same catalog (the database generates the ids).
- **Test cases included.** A few products exercise the list page's edge cases:
  - `Áo sơ mi nam oxford silk` is inactive and never listed.
  - `Áo thun nam pocket cotton` has no variants, so it has no price.
  - `Áo khoác nam running ripstop` has no images.
  - `Áo thun nam v-neck modal` is out of stock.
  - Every third product in each category (42 in total) is on sale at 85% of its price.

To start over with a clean database and fresh data:

```bash
docker compose down -v                         # deletes all local data
docker compose up -d --wait
npm run db:migrate -w services/product
npm run db:migrate -w services/user
npm run db:seed -w services/product
```

The seed lives in `services/product/db/seed.ts` and `services/product/db/fake-data/`, and the data itself is in `fake-data/data/catalog.ts`.

### Run the web app

```bash
cp web/.env.example web/.env      # optional: VITE_ASSET_BASE is the base URL for product images (empty by default)
npm run dev -w web                # http://localhost:5173
npm run test -w web               # Jest + React Testing Library + msw
```

The home page is the product list: search, sort and pagination, with the state in the URL (`?search=`, `?sort=newest|name-asc|name-desc`, `?page=`). Visitors don't log in. The dev server proxies `/api/products` to the product service on port 3012, so start it too (`npm run dev -w services/product`). Login is planned; the code has the seams for it but no login feature yet. `web/src` is organised as described in `AGENTS.md`.

### Checks

```bash
npm run type-check                # type-check every workspace that has the script
npm run lint                      # lint all workspaces
npm run format:check              # check Prettier formatting
npm run build                     # build all workspaces
npm run test -w web               # web tests
npm run test:coverage -w web      # web tests with coverage, fails below 85%
npm run test:unit -w services/product       # product unit tests, no database needed
npm run test:e2e -w services/product        # product e2e tests: start PostgreSQL and run db:migrate first
npm run test:coverage -w services/product   # unit + e2e with coverage, fails below 90%
```

Each service also has `dev`, `build`, `start` (runs `dist/index.js`), `type-check`, `lint`, `db:migrate` and `db:migrate:undo` scripts. The product service also has `db:seed`, `test:unit`, `test:e2e` and `test:coverage`.

Only `web/` and `services/product` have tests. Don't use the root `npm test`: it fails because the placeholder packages still have npm's default `test` script.

A pre-commit hook (husky + lint-staged) lints the staged `.ts` and `.tsx` files with `--max-warnings 0` and runs Prettier on every staged file. `npm install` installs it.

### CI

GitHub Actions runs on pull requests (any base branch) and on pushes to `main`:

| Workflow                 | What it runs                                                                                            | When                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 👀 Check                 | four parallel jobs: Type-check, Lint (`--max-warnings 0`), Format, Build                                | always                                                               |
| 👀 Dependency review     | fails when the PR adds a runtime dependency with a known vulnerability                                  | pull requests                                                        |
| 👀 Missing tests         | fails when a changed source file in `web/src/` or `services/product/src/` has no test next to it        | pull requests                                                        |
| 🧪 Web tests             | `npm run test:coverage -w web`                                                                          | `web/` or root package files change                                  |
| 🧪 Product service tests | `npm run test:coverage -w services/product` (unit + e2e) against PostgreSQL started with Docker Compose | `services/product/`, its database setup or root package files change |

It uses only free `ubuntu-latest` runners and needs no secrets. Details are in `AGENTS.md` under "CI".

## Environment variables

Root `.env` (read by Docker Compose, copy from `.env.example`):

| Variable                                         | Description                          | Example       |
| ------------------------------------------------ | ------------------------------------ | ------------- |
| `DB_PORT`                                        | Host port PostgreSQL is published on | `6001`        |
| `DB_SUPERUSER_USERNAME`, `DB_SUPERUSER_PASSWORD` | PostgreSQL admin account             | `postgres`    |
| `USER_DB_USERNAME`, `USER_DB_PASSWORD`           | Login role that owns `user_db`       | `user_svc`    |
| `PRODUCT_DB_USERNAME`, `PRODUCT_DB_PASSWORD`     | Login role that owns `product_db`    | `product_svc` |
| `ORDER_DB_USERNAME`, `ORDER_DB_PASSWORD`         | Login role that owns `order_db`      | `order_svc`   |

Service `.env` (`services/<name>/.env`, copy from `.env.example`):

| Variable                | Description                                  | Example                                  | Status     |
| ----------------------- | -------------------------------------------- | ---------------------------------------- | ---------- |
| `PORT`                  | Port a service listens on (optional)         | `3013`                                   | ✅ In use  |
| `DB_HOST`               | PostgreSQL host                              | `localhost`                              | ✅ In use  |
| `DB_PORT`               | PostgreSQL port (same as the root `DB_PORT`) | `6001`                                   | ✅ In use  |
| `DB_NAME`               | The service's own database                   | `user_db`                                | ✅ In use  |
| `DB_USER`               | The service's own role                       | `user_svc`                               | ✅ In use  |
| `DB_PASSWORD`           | That role's password                         | `change-me-user`                         | ✅ In use  |
| `AUTH0_ISSUER_BASE_URL` | Auth0 tenant URL that issues access tokens   | `https://<tenant>.auth0.com/`            | 📝 Planned |
| `AUTH0_AUDIENCE`        | API identifier the access token must target  | `https://api.<your-domain>`              | 📝 Planned |
| `STRIPE_SECRET_KEY`     | Stripe secret key (Order service only)       | `sk_test_...`                            | 📝 Planned |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for verifying Stripe webhooks | `whsec_...`                              | 📝 Planned |
| `CHECKOUT_SUCCESS_URL`  | Where Stripe redirects after payment         | `http://localhost:5173/checkout/success` | 📝 Planned |
| `CHECKOUT_CANCEL_URL`   | Where Stripe redirects on cancel             | `http://localhost:5173/cart`             | 📝 Planned |

Web `.env` (`web/.env`, copy from `web/.env.example`). `VITE_` values ship to the browser, so they are public, never secrets:

| Variable               | Description                            | Example                     | Status     |
| ---------------------- | -------------------------------------- | --------------------------- | ---------- |
| `VITE_ASSET_BASE`      | Base URL for product images (optional) | _(empty)_                   | ✅ In use  |
| `VITE_AUTH0_DOMAIN`    | Auth0 tenant domain                    | `<tenant>.auth0.com`        | 📝 Planned |
| `VITE_AUTH0_CLIENT_ID` | Auth0 application's public client id   | `<client-id>`               | 📝 Planned |
| `VITE_AUTH0_AUDIENCE`  | API identifier to request tokens for   | `https://api.<your-domain>` | 📝 Planned |

> Never commit real keys or passwords. `.env` files are git-ignored; only `.env.example` files are committed.

## Feature flags (planned)

- **Definitions:** `packages/flags` will hold typed flag definitions, plus:
  - `isEnabled(flag, { userId })` for services
  - a `useFlag` hook for React
- **Values:** `config/flags.json` will store each flag's `enabled` state, rollout percent, and user allow list. The file is empty (`{}`) for now.
- **Web app:** gets flags already evaluated for the current user from `GET /api/users/me/flags`, so flag rules never ship to the browser.

## Infrastructure (planned)

Terraform will live in `infra/terraform/`:

- `modules/` holds reusable pieces: `network`, `database`, `app-server`, `dns`.
- `environments/prod/` wires the modules together for production.
- State is stored remotely. Secrets and `*.tfvars` files are never committed.
