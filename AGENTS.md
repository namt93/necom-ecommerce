# AGENTS.md

AI-agnostic guidance for working in this repository.

## Core principles

- Simplicity first. Make only the changes that are requested or clearly necessary. No extra features, refactors or "improvements".
- Don't design for hypothetical future requirements. Don't create helpers for one-time operations.
- Extract shared logic instead of duplicating it.
- Write complete, working code. Never truncate with `// rest of implementation` and never leave TODO placeholders.
- If information is missing and continuing would need a workaround, stop and ask. Don't ship a "for now" solution.
- Don't add code comments unless asked.
- Tests: add or update tests only for the code you changed. If you notice problems elsewhere in the suite, report them; don't fix them unasked.

## Security

- Never commit secrets. Keys go in `.env` files (gitignored). Commit only `.env.example`, with placeholders.
- Use Stripe test-mode keys only (`sk_test_...`).
- Never log passwords, JWTs, Stripe secrets, or customer personal data (emails, addresses, phone numbers).
- Validate all input at service boundaries.
- Hash passwords. Never return password hashes from an API.
- Never handle card data. Stripe Checkout's hosted page collects it.
- Stripe webhook:
  - Verify the `Stripe-Signature` header against the raw request body.
  - Make the handler idempotent: store processed event ids and ignore duplicates.
  - Mark an order `PAID` only from the webhook, never from the success redirect.
  - Compute amounts on the server from the Product service's prices, never from client input.

## Architecture rules

- Monorepo with npm workspaces: `packages/*`, `services/*`, `web`.
- Services, each Express 5 + TypeScript:
  - `services/user`: port 3001
  - `services/product`: port 3002
  - `services/order`: port 3003
- Database per service. A service touches only its own database and never reads another service's tables.
- Services talk to each other only over REST. Put every call to another service in the calling service's `src/clients/` folder.
- Only the Order service talks to Stripe. Cart and payments are modules inside the Order service, not separate services.
- Orders store a snapshot of the product name and price at purchase time.
- API gateway (planned): NGINX on port 8080. It validates the JWT and forwards the user id in the `X-User-Id` header.
- Until the gateway exists, the web app reaches services through Vite's dev proxy (`server.proxy` in `web/vite.config.ts`). The proxy isn't configured yet.
- `packages/shared` is for plumbing only: logger, errors, auth middleware, and the types services send each other. Never put business logic or database models in it.
- `packages/flags` is for feature flags:
  - Declare every flag in the definitions file, with a safe default of `false`.
  - Services use `isEnabled(flag, { userId })`. The web app uses `useFlag`.
  - Flag values live in `config/flags.json`.
  - Remove a flag once its feature is fully rolled out.
- Both packages are empty placeholders today (only a `package.json`).

## Service folder layout

Use this layout in every service. Today each service has only `src/index.ts`, so add the other files as you need them.

```
src/
  index.ts        start the server
  app.ts          Express app, routes, error handler
  config.ts       read and validate env vars
  db.ts
  modules/<feature>/
    <feature>.routes.ts
    <feature>.controller.ts   HTTP only (read req, send res)
    <feature>.service.ts      business logic
    <feature>.repository.ts   database access
    <feature>.schema.ts       request validation
  clients/        HTTP calls to other services
migrations/       this service's database only
```

- Group code by feature inside `modules/`, not by layer.

## Code conventions

- TypeScript strict mode. No `any`. Give function parameters explicit types.
- Services are ESM with `NodeNext` module resolution, so relative imports must end in `.js` (for example `import { app } from './app.js'`).
- Express 5 forwards errors from async handlers to the error middleware. Don't wrap handlers in try/catch just to call `next(err)`.
- Naming:
  - PascalCase for React components and types
  - camelCase for variables and functions
  - UPPER_SNAKE_CASE for constants
  - kebab-case for directories
- Formatting: Prettier with single quotes (`.prettierrc`).
- Linting: ESLint flat config with typescript-eslint. The root config is `eslint.config.mjs`; `web/` has its own `eslint.config.js`.
- Web app (`web/`, React + TypeScript + Vite):
  - Organize `web/src/` into `api/` (fetch functions), `pages/`, `components/`, `hooks/` and `types/`.
  - Call only `/api/...` paths, never a service port directly.

## Commands

Only these work today. Don't invent others.

- `npm install`: run at the repo root only.
- `npm run dev -w services/<name>`, where `<name>` is `user`, `product` or `order`.
- `npm run dev -w web` (serves http://localhost:5173).
- `npm run build`, `npm run type-check`, `npm run lint`: run across all workspaces.
- `npm i <pkg> -w services/<name>`: install a dependency into one workspace.

Notes:
- `npm run type-check` skips `web/`, which has no `type-check` script. `npm run build` type-checks `web/` through `tsc -b`.
- Don't use `npm test`. There's no test runner, and the placeholder packages' default `test` scripts make it fail.

## Current status

- Built so far: the scaffold, `GET /health` on each service, and the Vite starter app.
- Planned next, in order:
  1. Docker Compose with PostgreSQL, plus Sequelize
  2. Product service and the product pages
  3. User service: register, login, JWT
  4. NGINX gateway
  5. Order service: cart, then checkout, then Stripe
- Later: feature flags, and Terraform under `infra/terraform/`.
- There's no CI and no test runner yet. Don't reference them as if they exist.

## Working style

- Before changes that touch 3+ files, change a schema, or change an API contract, propose a short plan and wait for approval.
- Just do small fixes.
- Before saying a task is done, run `npm run type-check` and `npm run lint`. For `web/` changes, also run `npm run build`. Report the results honestly, including failures.
- Git:
  - Use conventional commits: `feat(order): ...`, `fix(product): ...`, `chore: ...`.
  - Work on feature branches named like `feat/<short-name>`.
  - Never commit or push unless asked.
