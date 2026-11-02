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
  - `services/user`: port 3013
  - `services/product`: port 3012
  - `services/order`: port 3011
- Database per service. A service touches only its own database and never reads another service's tables.
  - Locally, one PostgreSQL container (`docker-compose.yml`, port 6001) holds `user_db`, `product_db` and `order_db`. Each database has its own login role, and a role can't connect to the other databases.
- Services talk to each other only over REST. Put every call to another service in the calling service's `src/clients/` folder.
- Only the Order service talks to Stripe. Cart and payments are modules inside the Order service, not separate services.
- Orders store a snapshot of the product name and price at purchase time.
- API gateway (planned): NGINX on port 8080. It validates the JWT and forwards the user id in the `X-User-Id` header.
- Until the gateway exists, the web app reaches services through Vite's dev proxy (`server.proxy` in `web/vite.config.ts`). Only `/api/products` is proxied so far, to port 3012 with the path unchanged, because the product service serves everything under `/api` (for example `/api/health`, `/api/products`). Add one entry per service as the web app starts calling it.
- `packages/shared` is for plumbing only: logger, errors, auth middleware, and the types services send each other. Never put business logic or database models in it.
- `packages/flags` is for feature flags:
  - Declare every flag in the definitions file, with a safe default of `false`.
  - Services use `isEnabled(flag, { userId })`. The web app uses `useFlag`.
  - Flag values live in `config/flags.json`.
  - Remove a flag once its feature is fully rolled out.
- Both packages are empty placeholders today (only a `package.json`).

## Service folder layout

Use this layout in every service. Today each service has `index.ts`, `config.ts` and `db.ts`, so add the other files as you need them.

```
src/
  index.ts        start the server
  app.ts          Express app, routes, error handler
  config.ts       read and validate env vars
  db.ts           Sequelize connection, registers the models
  models/         sequelize-typescript table classes, shared by resources
  resources/<resource>/
    routes/         map a URL to a controller
    controllers/    HTTP only (validate req, call the service, send res), one file per action
    services/       business logic and response types, never touches models
    models/         database access, the only layer that imports the table models in src/models
    schemas/        zod request validation, imports no other layer
db/
  migrate.ts      CLI behind the db:migrate scripts (up, down)
  migrations/     this service's database only
    files/        baseline schema, db_schema_<YYYYMMDD>.sql
    steps/        index.ts: runSQLMigrations, runMigrations, MigrationContext
    <YYYYMMDDHHmmss>-<name>.ts   later changes, each with up and down
```

- Group code by resource, then by layer, inside `resources/`.
- Add `src/clients/` only when a service first calls another service (Order will call Product).

## Database migrations

- Each service has its own `db/` folder, database and migrations, as in the layout above. Nothing is shared between services.
- `db:migrate` runs `runSQLMigrations`, then the pending `.ts` migrations through umzug. `runSQLMigrations` loads the baseline SQL file only into an empty database. If the `public` schema already has tables, it logs that and skips it. The SQL file has no `BEGIN` or `COMMIT`, because the runner applies it in one transaction.
- The baseline file is frozen once applied. Never edit it. Every later schema change is a new `<YYYYMMDDHHmmss>-<name>.ts` migration with both `up` and `down`.
- Each migration runs in its own transaction. It exports `up({ sequelize, transaction })` and `down({ sequelize, transaction })` (type `MigrationContext`), and must pass `transaction` to every query. There is no transaction around the whole batch, so a failure rolls back only the migration that failed, and the umzug tracking table stays accurate.
- Scripts: `npm run db:migrate -w services/<name>` runs pending migrations. `npm run db:migrate:undo -w services/<name>` reverts only the last applied `.ts` migration. The baseline can't be undone. To reset a local database, use `docker compose down -v`.
- Only `services/product` is on this layout so far. `user` and `order` still have `src/migrate.ts` and read `migrations/`, and move to this layout when their baselines are added.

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
- Web app (`web/`, React 18 + TypeScript + Vite + Material UI 5 + TanStack Query 5 + React Router 7 in library mode):
  - Call only `/api/...` paths, never a service port directly.
  - Imports use `@/` across folders and `./` only within one folder, never `../`. Import from `react-router`, never `react-router-dom`.
  - Route components (`routes/`) use default exports. Everything else uses named exports.
  - No code comments, no `any`, and every user-visible string lives in `constants/copy.ts` (Vietnamese).
  - Layout of `web/src/`:

    ```
    main.tsx                entry: createRoot, StrictMode, <App />
    App.tsx                 providers: QueryClient (+ devtools) > StyledEngineProvider > ThemeProvider > ErrorBoundary > CssBaseline > BrowserRouter > <Root />
    config.ts               reads import.meta.env (VITE_ASSET_BASE). VITE_ variables are public, never put secrets in them
    routes/                 page-level views, default exports (Root.tsx, not-found.tsx, products/)
    routes-config/          the route table: routes.tsx (ROUTES), types.ts (AppRoute), handle.tsx (RenderRoutes, renderRoute), PrivateRoute.tsx
    modules/<feature>/      multi-file features embedded in routes: index.ts (single entry), components/, hooks/
    components/<name>/      shared generic UI, one folder per component
    hooks/                  generic hooks (useDebouncedValue)
    services/request.ts     axios instance, apiUrls, typed get, AppQueryOptions
    services/api/<resource>/index.ts   TanStack hooks (useQuery<Resource>), no bare fetchers
    services/auth/useAuth.ts           the only thing callers use for auth state
    config/routeNames.ts    ROUTE_NAMES path constants
    constants/copy.ts       every user-visible string
    theme/theme.ts          MUI createTheme
    types/                  hand-written API types, matching the services
    utils/                  pure helpers (formatPrice)
    test/                   setup.ts, test-utils.tsx
    ```

  - What goes where:
    - `routes/` holds what a URL renders. `modules/` holds multi-file features that routes embed. `components/` holds generic UI reused across features.
    - Data hooks live in `services/api/<resource>/index.ts`, not next to components.
    - A route is `{ path, key, loginRequired?, component?, routes? }` in `routes-config/routes.tsx`. A route without `component` renders `<Outlet />`.
    - Use Material UI directly. No custom design-system package or wrapper library.
    - Tests sit next to the code (`*.test.ts(x)`), import `describe`, `it`, `expect`, `vi` from `vitest`, and render through `@/test/test-utils`. Mock your own hooks (`vi.mock('@/services/api/products')`), never TanStack Query.
  - Login (planned): not built yet. There are four seams, so login changes only their insides:
    1. `useAuth()` in `services/auth/useAuth.ts` returns `{ isAuthenticated, user }` and is anonymous-only today. Callers depend on this hook only.
    2. `renderRoute` wraps a route in `PrivateRoute` when `loginRequired` is true. `PrivateRoute` redirects to `ROUTE_NAMES.login` with `state.returnTo`. No route uses it yet.
    3. `ROUTE_NAMES.login` is `/login`. There is no login page yet.
    4. `services/request.ts` exports the axios instance, so a request interceptor can attach a token.
    When login arrives: `useAuth` reads real state, a login page is added to `ROUTES`, and the interceptor attaches the token. Nothing else changes. Token storage is still undecided (see the security review skill).

## Commands

Only these work today. Don't invent others.

- `npm install`: run at the repo root only.
- `npm run dev -w services/<name>`, where `<name>` is `user`, `product` or `order`.
- `docker compose up -d --wait`: start local PostgreSQL. Copy `.env.example` to `.env` first, and each service's `.env.example` to its own `.env`.
- `docker compose down`: stop it. Add `-v` only to wipe the data, for example after changing database usernames or passwords.
- `npm run db:migrate -w services/<name>`: run pending migrations from `services/<name>/db/migrations/`.
- `npm run db:migrate:undo -w services/<name>`: revert the last migration.
- `npm run dev -w web` (serves http://localhost:5173).
- `npm run test -w web`: run the web tests once (Vitest).
- `npm run build`, `npm run type-check`, `npm run lint`: run across all workspaces.
- `npm i <pkg> -w services/<name>`: install a dependency into one workspace.

Notes:
- `npm run type-check` skips `web/`, which has no `type-check` script. `npm run build` type-checks `web/` through `tsc -b`.
- Don't use the root `npm test`. The placeholder packages' default `test` scripts make it fail. Only `web/` has a test runner; use `npm run test -w web`.

## Current status

- Built so far: the scaffold, `GET /health` on each service, local PostgreSQL with Docker Compose, per-service config, database connection and migration scripts, `GET /products` on the product service (paginated, filterable by category and name search), and the product service's baseline schema (categories, products, product variants with SKU, price, sale price and stock, product images, and option tables for size and colour). Prices are whole VND and stock lives on variants. The user and order databases have no tables yet. The web app has the anonymous product list at `/` (search, sort, pagination, state in the URL) with the login seams in place but no login. The product database has no seed data yet.
- Planned next, in order:
  1. Rest of the product service and the product pages (detail endpoint, categories endpoint, category filter)
  2. User service: register, login, JWT
  3. NGINX gateway
  4. Order service: cart, then checkout, then Stripe
- Later: feature flags, and Terraform under `infra/terraform/`.
- There's no CI, and the services have no test runner. Don't reference them as if they exist.

## Working style

- Before changes that touch 3+ files, change a schema, or change an API contract, propose a short plan and wait for approval.
- Just do small fixes.
- Before saying a task is done, run `npm run type-check` and `npm run lint`. For `web/` changes, also run `npm run build`. Report the results honestly, including failures.
- Git:
  - Use conventional commits: `feat(order): ...`, `fix(product): ...`, `chore: ...`.
  - Work on feature branches named like `feat/<short-name>`.
  - Never commit or push unless asked.
