# Ecommerce Microservices

A side-project e-commerce app built as a small microservice monorepo: three Express + TypeScript services and a React storefront. The plan is to add an API gateway, PostgreSQL, and Stripe payments.

> **Status:** 🚧 Work in progress. The monorepo, the service skeletons (health checks only) and the web scaffold exist. Everything else in this README is **planned**.

## Architecture

```
          Web (React + Vite)
                 │
                 ▼
         ┌───────────────┐
         │  API Gateway  │   NGINX: routing + JWT validation   (planned)
         └───────┬───────┘
       ┌─────────┼───────────┐
       ▼         ▼           ▼
      User     Product     Order ◀──── Stripe webhooks        (planned)
     Service   Service    Service ────▶ Stripe API            (planned)
       │         │           │
       └─────────┼───────────┘
                 ▼
     PostgreSQL (one DB per service)                          (planned)
```

### Services

| Service     | Responsibility                                            | Port | Status                    |
|-------------|-----------------------------------------------------------|------|---------------------------|
| **User**    | Register, login, issue JWT, profile, feature flags        | 3001 | ✅ Skeleton (`/health` only) |
| **Product** | Products, categories, prices, stock                       | 3002 | ✅ Skeleton (`/health` only) |
| **Order**   | Cart, checkout, order status, Stripe payments + webhooks  | 3003 | ✅ Skeleton (`/health` only) |
| **Web**     | Storefront UI                                             | 5173 | ✅ Vite scaffold           |
| **Gateway** | Single entry point: routes `/api/users`, `/api/products`, `/api/orders` | 8080 | 📝 Planned |

### Design rules

1. **Database per service.** Each service owns its own database, and no service reads another service's tables.
2. **REST only.** Services talk to each other over plain HTTP. There's no message broker for now.
3. **Auth at the gateway.** The gateway validates the JWT and forwards the user id to services in the `X-User-Id` header.
4. **Only the Order service talks to Stripe.** No other service holds Stripe keys.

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

| Area            | Technology                                             | Status     |
|-----------------|--------------------------------------------------------|------------|
| Runtime         | Node.js 22                                             | ✅ In use  |
| Monorepo        | npm workspaces (`packages/*`, `services/*`, `web`)     | ✅ In use  |
| Backend         | Express 5 + TypeScript (ESM, strict), `tsx watch` in dev | ✅ In use |
| Frontend        | React + TypeScript + Vite                              | ✅ In use  |
| Linting / format | ESLint (flat config, typescript-eslint) + Prettier    | ✅ In use  |
| Gateway         | NGINX                                                  | 📝 Planned |
| Database        | PostgreSQL (ORM not chosen yet)                        | 📝 Planned |
| Payments        | Stripe Checkout + webhooks                             | 📝 Planned |
| Local environment | Docker Compose                                       | 📝 Planned |
| Infrastructure  | Terraform                                              | 📝 Planned |

## Project structure

```
ecommerce/
├── config/
│   └── flags.json            # feature flag values (empty for now)
├── packages/
│   ├── flags/                # feature flag library (placeholder)
│   └── shared/               # shared code (placeholder)
├── services/
│   ├── user/                 # Express service, port 3001
│   ├── product/              # Express service, port 3002
│   └── order/                # Express service, port 3003
├── web/                      # React + Vite storefront
├── eslint.config.mjs
├── tsconfig.base.json
├── .prettierrc
├── .nvmrc
├── package.json
│
├── gateway/                  # 📝 planned: NGINX config
├── infra/terraform/          # 📝 planned
│   ├── modules/              #    network, database, app-server, dns
│   └── environments/prod/
└── docker-compose.yml        # 📝 planned
```

## Getting started

### Prerequisites

- Node.js 22 and npm. If you use [nvm](https://github.com/nvm-sh/nvm), run `nvm use` (the repo has an `.nvmrc`).

### Install

```bash
git clone https://github.com/namt93/ecommerce.git
cd ecommerce
npm install
```

### Run a service

```bash
npm run dev -w services/user      # also: services/product, services/order
curl localhost:3001/health        # {"status":"ok","service":"user"}
```

Each service reads its port from `PORT` and falls back to its default (3001 / 3002 / 3003).

### Run the web app

```bash
npm run dev -w web                # http://localhost:5173
```

### Checks

```bash
npm run type-check                # type-check every workspace that has the script
npm run lint                      # lint all workspaces
npm run build                     # build all workspaces
```

Each service also has `dev`, `build`, `start` (runs `dist/index.js`), `type-check` and `lint` scripts.

There are no tests yet. `npm test` currently fails because the placeholder packages still have npm's default `test` script.

> **Coming soon:** `docker compose up` to start everything at once, and a `.env.example` to copy to `.env`. Neither exists yet.

## Environment variables

| Variable                | Description                                  | Example                                          | Status     |
|-------------------------|----------------------------------------------|--------------------------------------------------|------------|
| `PORT`                  | Port a service listens on                    | `3001`                                           | ✅ In use  |
| `POSTGRES_USER`         | Postgres user                                | `postgres`                                       | 📝 Planned |
| `POSTGRES_PASSWORD`     | Postgres password                            | `postgres`                                       | 📝 Planned |
| `DATABASE_URL`          | Per-service connection string                | `postgresql://postgres:postgres@db:5432/user_db` | 📝 Planned |
| `JWT_SECRET`            | Secret used to sign and verify JWTs          | `change-me`                                      | 📝 Planned |
| `STRIPE_SECRET_KEY`     | Stripe secret key (Order service only)       | `sk_test_...`                                    | 📝 Planned |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for verifying Stripe webhooks | `whsec_...`                                      | 📝 Planned |
| `CHECKOUT_SUCCESS_URL`  | Where Stripe redirects after payment         | `http://localhost:5173/checkout/success`         | 📝 Planned |
| `CHECKOUT_CANCEL_URL`   | Where Stripe redirects on cancel             | `http://localhost:5173/cart`                     | 📝 Planned |

> Never commit real keys. `.env` files are git-ignored.

## API overview

### Available today

Called directly on each service (there's no gateway yet):

| Method | Endpoint                        | Response                                   |
|--------|---------------------------------|--------------------------------------------|
| GET    | `localhost:3001/health`         | `{ "status": "ok", "service": "user" }`    |
| GET    | `localhost:3002/health`         | `{ "status": "ok", "service": "product" }` |
| GET    | `localhost:3003/health`         | `{ "status": "ok", "service": "order" }`   |

### Planned (through the gateway at `localhost:8080/api`)

| Method | Endpoint             | Service | Auth             |
|--------|----------------------|---------|------------------|
| GET    | `/users/me`          | User    | Yes              |
| GET    | `/users/me/flags`    | User    | Yes              |
| GET    | `/products`          | Product | No               |
| GET    | `/products/:id`      | Product | No               |
| POST   | `/orders/checkout`   | Order   | Yes              |
| GET    | `/orders`            | Order   | Yes              |
| GET    | `/orders/:id`        | Order   | Yes              |

`POST /orders/checkout` will return `{ orderId, checkoutUrl }`, and the web app redirects the browser to `checkoutUrl`.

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

## Roadmap

- [x] Monorepo scaffold (npm workspaces, TypeScript, ESLint, Prettier)
- [x] Service skeletons with `/health` (user, product, order)
- [x] Web scaffold (React + Vite)
- [ ] Docker Compose for local development
- [ ] PostgreSQL, one database per service
- [ ] User service: register / login / JWT
- [ ] Product service: products and stock
- [ ] Order service: cart and checkout
- [ ] Order service: Stripe Checkout + webhooks
- [ ] API gateway (NGINX)
- [ ] Feature flags (`packages/flags`, `config/flags.json`)
- [ ] Storefront pages
- [ ] Terraform infrastructure
- [ ] *(Later)* Refunds
- [ ] *(Later)* Queue + notification service for emails
- [ ] *(Later)* Search
