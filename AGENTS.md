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
- We never store or handle passwords; Auth0 does. Never add a password column or password hashing to a service.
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
- Services talk to each other only over REST. Put every call to another service, and the user service's call to Auth0's `/userinfo`, in the calling service's `src/clients/` folder.
- Only the Order service talks to Stripe. Cart and payments are modules inside the Order service, not separate services.
- Orders store a snapshot of the product name and price at purchase time.
- Product images: the database stores only a relative `path` (for example `images/fake-data/products/ao-thun-nam/01.jpg`), never a full URL. The web app builds the URL as `VITE_ASSET_BASE` + `/` + path. Locally the files live in `web/public/images/fake-data/products/<category-slug>/NN.jpg` (JPEG, 900x1200, 3:4, under about 200 KB, credits in `web/IMAGE_CREDITS.md`) and the base is empty. For S3 later, upload the same keys (`aws s3 sync web/public/images s3://<bucket>/images`) and set `VITE_ASSET_BASE` to the bucket or CloudFront URL. The seed gives each product up to 3 images from its category's folder, rotating through them. A category with no files (`imageCount: 0` in `db/fake-data/data/catalog.ts`) gets no image rows, so its cards show the placeholder.
- API gateway (planned): NGINX on port 8080. It handles routing, TLS, security headers and rate limiting. It doesn't do authentication.
- Until the gateway exists, the web app reaches services through Vite's dev proxy (`server.proxy` in `web/vite.config.ts`). `/api/products` is proxied to port 3012, `/api/cart` to port 3011, and `/api/users` and `/api/addresses` to port 3013, each with the path unchanged, because the services serve their API under `/api` (for example `/api/products`, `/api/users/me`, `/api/addresses`). The user service's health check is `GET /health`, not under `/api`. Add one entry per path prefix as the web app starts calling it.
- `packages/shared` is for plumbing only: logger, errors, and the types services send each other. Never put business logic, database models or token verification in it. Token verification lives in each service (see "Authentication and authorization").
- `packages/flags` is for feature flags:
  - Declare every flag in the definitions file, with a safe default of `false`.
  - Services use `isEnabled(flag, { userId })`. The web app uses `useFlag`.
  - Flag values live in `config/flags.json`.
  - Remove a flag once its feature is fully rolled out.
- `packages/shared` and `packages/flags` are empty placeholders today (only a `package.json`).
- `packages/api-types` (`@ecommerce/api-types`) is the HTTP contract: one hand-written OpenAPI 3.0.3 spec for every service behind `/api` (no `v1/` folder, because the API isn't versioned), plus the TypeScript types generated from it.
  - Layout: `openapi.yml` (info, servers, tags, paths), `resources/<resource>/` (one file per operation, `models/` for schemas), `shared/` (pagination, error body, shared 4xx and 5xx responses). Name model and shared response files in PascalCase, because the bundler uses the file name as the component name. Add each operation to `paths` in `openapi.yml`.
  - Workflow: edit the YAML, run `npm run build -w packages/api-types`, and commit the generated `bundled.yml` and `openapi.d.ts` with it. CI rebuilds and fails if they differ from what is committed.
  - Services and the web app import types with `import type { components, paths } from '@ecommerce/api-types/openapi'` and alias the response types from it instead of hand-writing them. Declare it as a `devDependency`, because only types are used.
  - Request validation stays in each service's zod schemas, and the spec states the same rules. Change both together. Nothing checks request rules against the spec, only response types and mounted routes.
    - The product and user services each have a unit test (`src/app.unit.test.ts`) that walks the routes mounted on the app and fails when one has no operation in the spec, or when a router's mount path matches no spec path. The health check is excluded, because every service serves one.
  - `npm run lint:spec -w packages/api-types` runs spectral (`.spectral.yml`) on the bundle. It is not named `lint` because the CI lint step passes `--max-warnings 0` to every workspace's `lint` script, and spectral rejects that flag.

## Authentication and authorization

Built so far: the user service verifies Auth0 tokens and serves `GET /api/users/me` and `/api/addresses`, and the web app logs in with the Auth0 SPA SDK. The order service uses its copy on every `/api/cart` route. The product service doesn't verify tokens yet, and there is no `requireAdmin` yet.

- Auth0 does authentication: it stores and hashes passwords, handles social login, password reset and email verification, and issues tokens. Our services never see, store or hash a password.
- Each service verifies the Auth0 access token itself with `express-oauth2-jwt-bearer`: signature (through the issuer's JWKS), issuer, audience and expiry. Each service that verifies tokens installs `express-oauth2-jwt-bearer` itself, reads `AUTH0_ISSUER_BASE_URL` and `AUTH0_AUDIENCE` in its own `config.ts`, and keeps its own copy of the verification setup in `src/middleware/`:
  - `token-verifier.ts`: the `express-oauth2-jwt-bearer` setup, with the signing algorithm pinned to RS256.
  - `require-sub.ts`: returns the verified token's `sub`, or throws an unauthorized error.
  - `auth-error-handler.ts`: turns the library's 401 and 403 errors into a generic JSON body, `{ "error": "Unauthorized" }` or `{ "error": "Forbidden" }`, keeps the `WWW-Authenticate` header, and never includes messages, tokens or claims.
  - The copies are security-sensitive and must stay identical. A fix to one is applied to all.
  - They exist in the user and order services (`src/middleware/`), and are copied into the product service (only its admin routes use them) when it needs them.
  - Move them into a shared package only if the copies start to drift apart or a fourth service needs them.
- There is no `X-User-Id` header. A service reads the user from the verified token.
- The user id is the token's `sub`, never the email. Tables that point at a user store `user_id` as the `sub` text.
- Ownership checks live in each service. Every query on user-owned data (cart, orders, addresses) filters by `sub`, and a foreign resource returns 404.
- Roles live in the user service: a `users` table keyed by `auth_id` (the token's `sub`), with `role` `customer` or `admin`. The row is created (role `customer`) the first time someone calls `GET /users/me`, and only after Auth0's `/userinfo` (called with the caller's token) returns an email.
  - The email goes in `users.email`, `NOT NULL` and not unique, because the same email can arrive under different `sub`s. Name and picture from userinfo fill the display name and avatar URL when present.
  - If userinfo fails or has no email, no row is created and the response is `502` with the generic body `{ "error": "Bad gateway" }`. The next call retries. If userinfo rejects the token, add a Post-Login Action that puts the email in a token claim.
  - An existing row is returned with no Auth0 call, so a changed email at Auth0 is not synced.
  - Admin-only endpoints (managing the catalog) ask the user service for the role through the calling service's `src/clients/` (`GET /users/me`, forwarding the caller's token). If the user service is unreachable, deny the request. Every admin check goes through one `requireAdmin` middleware in the service that has admin endpoints (the product service first), at `src/middleware/requireAdmin.ts`, using that service's user-service client. Routes never read roles or call the user service themselves. `requireAdmin` stays in the service, not in `packages/shared`; extract a generic part only if a second service needs admin checks. It caches the role in memory by `sub` for 30 to 60 seconds, so a burst of admin requests makes one call, and never caches a failure as an allow. A demoted admin keeps access for at most the cache lifetime, which is acceptable.
  - Customer endpoints don't call the user service.
  - Permission checks in the web app (`loginRequired`, route permissions) only hide UI. The server always enforces.
- The user service handles profile, roles, saved addresses, and later `GET /users/me/flags`. It doesn't register users, log them in, hash passwords or issue JWTs.
- Web token storage: the Auth0 SPA SDK manages tokens, with `cacheLocation="localstorage"` and `useRefreshTokens`, so a page reload keeps the user logged in. This is a conscious trade-off: script injected by an XSS bug could read the tokens. Keep refresh token rotation turned on for the `necom-web` application in the Auth0 dashboard, and keep the app free of XSS (never render untrusted HTML). The in-memory default was rejected because a reload logs the user out, and the SDK's iframe fallback fails when third-party cookies are blocked (the tenant isn't on a custom domain).
- Local setup: put the real values in the gitignored `services/user/.env` and `services/order/.env` (`AUTH0_ISSUER_BASE_URL`, `AUTH0_AUDIENCE`, the same in both) and `web/.env` (`VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`). Neither service starts without those two. The audience is `https://api.necom.local`.

## Saved addresses

The user service stores delivery addresses in `user_addresses` and serves them at `/api/addresses` (its own resource, not nested under users). The order service will read them at checkout.

- Every route needs a token. Rows are filtered by the token's `sub`, another user's address is a 404, and `user_id` is never returned.
- `GET /api/addresses` requires `?userId=`. A value other than the token's `sub` is a 404. The query still filters by the `sub`.
- A user has at most 20 addresses (409 beyond that), so the list isn't paged.
- A user with addresses normally has exactly one default. The first address becomes the default, setting `isDefault: true` moves it, `PATCH` accepts only `true`, and deleting the default promotes the newest remaining address. A partial unique index allows at most one.
- Every write goes through `withUserAddressLock`, a transaction holding an advisory lock on the user id. A new write path must use it too.
- `user_addresses` has no foreign key to `users`, because that row is only created on the first `GET /api/users/me`.
- Names, phones and addresses are never logged. The user service's error handler logs only the error name, the database error code and the constraint name.

## Cart

The order service serves the cart at `/api/cart`, and the web app shows it at `/cart`.

- Every route needs a token. A cart and its lines are filtered by the token's `sub`, and another user's line is a 404.
- `GET /api/cart` returns the lines oldest first with current product details, and a `subtotal` of the in-stock lines. A line whose variant is no longer sold has `variant: null`.
- `POST /api/cart/items` adds to the variant's line, capped at 99. A cart has at most 50 lines. An unknown variant is a 404, a sold-out one or a full cart a 409. The write locks the user's `carts` row, which is created on the first add.
- `PATCH` and `DELETE /api/cart/items/:id` change only the line and don't call the product service. They lock the user's `carts` row too, so every cart write is serialized per user. A new write path must take the same lock.
- Product details come from the product service's `POST /api/products/variants/lookup` (up to 50 ids, public) through `src/clients/product-variants.ts`, at `PRODUCT_SERVICE_URL` (default `http://localhost:3012`). If it fails, `GET` and `POST` answer `502` with `{ "error": "Bad gateway" }`.
- The order service's error handler logs only the error name, the database error code and the constraint name.
- Adding to the cart needs login. A signed-out shopper is sent to login and returns to the product.
- Checkout isn't built, so the cart page's order button is disabled.

## Order schema

The baseline is `services/order/db/migrations/files/db_schema_20261230.sql` (tables) plus `files/lookup.sql` (the lookup rows). `db:migrate` loads both into an empty database in one transaction. Both are frozen once applied, so a new status needs a migration.

- `lookup.statuses` (`id`, `name`, `description`, `type`) holds the order and payment statuses. `orders.status_id` and `payments.status_id` reference it. Always look a status up by `type` and `name` together: `PENDING` exists for both types, and the database doesn't stop an order from getting a payment status.
- `orders.idempotency_key` is a UUID the web app creates when checkout starts and resends on every retry. It is unique per user, and a repeated key returns the existing order.
- `user_id`, `product_id` and `product_variant_id` have no foreign key, because those rows live in other databases.
- `orders` copies the delivery address, and `order_items` copies the product name, variant name, SKU, unit price and one image path. None of them change afterwards.
- `order_items.image_path` is the first image the product page shows for the bought variant. Order the product's images by `position`, then `id`. Take the first whose `option_value_id` is null or is one of the variant's option values. If none match, take the product's first image. It is null when the product has no images.
- `lookup` is a fixed schema name, so a test that loads the baseline renames it (`src/db.schema.e2e.test.ts`).

## Service folder layout

Use this layout in every service. Today each service has `index.ts`, `config.ts` and `db.ts`, so add the other files as you need them.

```
src/
  index.ts        start the server
  app.ts          Express app, routes, error handler
  config.ts       read and validate env vars
  db.ts           Sequelize connection, registers the models
  models/         sequelize-typescript table classes, shared by resources, no index.ts
  middleware/     cross-resource Express middleware, for example the token verification files and requireAdmin
  resources/<resource>/
    routes/         map a URL to a controller
    controllers/    HTTP only (validate req, call the service, send res), one file per action, no index.ts
    services/       business logic and response types, never touches models
    models/         database access, the only layer that imports the table models in src/models
    schemas/        zod request validation, imports no other layer
db/
  migrate.ts      CLI behind the db:migrate scripts (up, down)
  seed.ts         CLI behind the db:seed script (product service only so far)
  fake-data/      seedRunner (index.ts), SeedFailure, the Seeder row builders and data/catalog.ts
  migrations/     this service's database only
    files/        baseline schema, db_schema_<YYYYMMDD>.sql
    steps/        index.ts: runSQLMigrations, runMigrations, MigrationContext
    <YYYYMMDDHHmmss>-<name>.ts   later changes, each with up and down
```

- Group code by resource, then by layer, inside `resources/`.
- Service tests use Jest with ts-jest and supertest (the web app uses Jest too, see the web app section). Jest globals (`describe`, `it`, `expect`, `jest`) need no import. `*.unit.test.ts` sit next to the code they test, `*.e2e.test.ts` sit in `models/` and `routes/` (the order service's database and schema tests sit in `src/`). `src/test/catalog.ts` holds the product e2e fixtures. In the user service, `src/test/` has a local fake Auth0 (`auth-server.ts`), so e2e tests run the real token verification, and `database.ts`, which builds each test file's throwaway schema from the baseline and migrations. The order service's `src/test/auth-server.ts` is a local fake Auth0 for its token verification tests. Tests are excluded from the build (`tsconfig.build.json`).
- Add `src/clients/` only when a service first calls another service. The order service has `src/clients/product-variants.ts`, which calls the product service. The user service already has `src/clients/auth0-userinfo.ts`, a call to Auth0 rather than to another service, and the same rule puts it there.

## Database migrations

- Each service has its own `db/` folder, database and migrations, as in the layout above. Nothing is shared between services.
- `db:migrate` runs `runSQLMigrations`, then the pending `.ts` migrations through umzug. `runSQLMigrations` loads the baseline SQL file only into an empty database. If the `public` schema already has tables, it logs that and skips it. The SQL file has no `BEGIN` or `COMMIT`, because the runner applies it in one transaction.
- The baseline file is frozen once applied. Never edit it. Every later schema change is a new `<YYYYMMDDHHmmss>-<name>.ts` migration with both `up` and `down`. One-off exception: `users.email` and the rename of `users.sub` to `users.auth_id` went into the user service's baseline directly, because `user_db` had no data and was rebuilt from scratch, so they have no migration.
- Each migration runs in its own transaction. It exports `up({ sequelize, transaction })` and `down({ sequelize, transaction })` (type `MigrationContext`), and must pass `transaction` to every query. There is no transaction around the whole batch, so a failure rolls back only the migration that failed, and the umzug tracking table stays accurate.
- Scripts: `npm run db:migrate -w services/<name>` runs pending migrations. `npm run db:migrate:undo -w services/<name>` reverts only the last applied `.ts` migration. The baseline can't be undone. To reset a local database, use `docker compose down -v`.
- To reset a local database and reseed it, run `docker compose down -v`, then `docker compose up -d --wait`, `npm run db:migrate -w services/product`, `npm run db:migrate -w services/user`, `npm run db:migrate -w services/order` and `npm run db:seed -w services/product`.
- All three services are on this layout.

## Code conventions

- TypeScript strict mode. No `any`. Give function parameters explicit types.
- Sequelize model columns and associations are `declare name: Type;`, never `name!: Type;`. Sequelize fills them in, and `declare` emits no code. No lint rule enforces this. `@typescript-eslint/no-non-null-assertion` bans `value!` on expressions only.
- Services are ESM with `NodeNext` module resolution, so relative imports must end in `.js` (for example `import { app } from './app.js'`).
- Express 5 forwards errors from async handlers to the error middleware. Don't wrap handlers in try/catch just to call `next(err)`.
- Naming:
  - PascalCase for React components and types
  - camelCase for variables and functions
  - UPPER_SNAKE_CASE for constants
  - kebab-case for directories
- Formatting: Prettier (`.prettierrc`: print width 100, single quotes, `es5` trailing commas). `.prettierignore` skips `.agents/`, `web/public/`, build output and the lockfile.
- Linting: ESLint flat config with typescript-eslint, type-aware. The root config `eslint.config.mjs` covers the services; `web/` has its own `eslint.config.js`. Both build on the shared plugins and rules in `eslint.shared.mjs` (`no-console`, `no-floating-promises`, `no-unsafe-type-assertion`, `no-non-null-assertion`, `no-magic-numbers` as a warning, import and export hygiene, `eslint-comments/require-description`). `eslint-config-prettier` comes last, so ESLint never fights Prettier.
- Pre-commit hook: husky runs lint-staged (`package.json`). It lints the staged `.ts` and `.tsx` files in `services/*/{src,db}` and `web/src` with `--max-warnings 0`, then runs `prettier --write` on every staged file. `npm install` installs the hook through the `prepare` script.
- Web app (`web/`, React 18 + TypeScript + Vite + Material UI 5 + TanStack Query 5 + React Router 7 in library mode):
  - Call only `/api/...` paths, never a service port directly.
  - Imports use `@/` across folders and `./` only within one folder, never `../`. Import from `react-router`, never `react-router-dom`.
  - Route components (`routes/`) use default exports. Everything else uses named exports.
  - No code comments, no `any`, and every user-visible string lives in `constants/copy.ts` (Vietnamese).
  - Layout of `web/src/`:

    ```
    main.tsx                entry: createRoot, StrictMode, <App />
    App.tsx                 providers: QueryClient (+ devtools) > StyledEngineProvider > ThemeProvider > ErrorBoundary > CssBaseline > BrowserRouter > AuthProvider > <Root />
    config.ts               reads import.meta.env (VITE_ASSET_BASE, VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID, VITE_AUTH0_AUDIENCE). VITE_ variables are public, never put secrets in them
    routes/                 page-level views, default exports (Root.tsx, not-found.tsx, login/, products/)
    routes-config/          the route table: routes.tsx (ROUTES), types.ts (AppRoute), handle.tsx (RenderRoutes, renderRoute), PrivateRoute.tsx
    modules/<feature>/      multi-file features embedded in routes: <Feature>.tsx, components/, hooks/
    components/<name>/      shared generic UI, one folder per component
    hooks/                  generic hooks (useDebouncedValue)
    services/request.ts     axios instance, apiUrls, addressUrl, typed get, post, patch and remove, AppQueryOptions
    services/api/<resource>/index.ts   TanStack hooks (useQuery<Resource>), no bare fetchers
    services/auth/                     useAuth.ts is the only thing callers use for auth state. AuthProvider.tsx wraps the Auth0 SDK, token.ts holds the access token provider that the request interceptor reads, useSyncCurrentUser.ts calls `GET /api/users/me` after login (mounted in routes/Root.tsx)
    config/routeNames.ts    ROUTE_NAMES path constants
    constants/copy.ts       every user-visible string
    theme/theme.ts          MUI createTheme
    types/                  API types: product response types alias `@ecommerce/api-types`, request state types are hand-written
    utils/                  pure helpers (formatPrice)
    assets/img/             images that components import (necom-logo.svg). Files that need a fixed URL, like favicon.svg, stay in web/public/
    test/                   env.ts (TextEncoder polyfill), setup.ts (jest-dom, msw server lifecycle), server.ts (msw server), test-utils.tsx (render, renderHook), price.ts (price matchers), file-mock.ts (stub for .svg imports)
    ```

  - What goes where:
    - `routes/` holds what a URL renders. `modules/` holds multi-file features that routes embed. `components/` holds generic UI reused across features.
    - Don't add `index.ts` files that only re-export. Import from the file that defines the component, for example `@/modules/product-list/ProductList` or `@/routes/products/ProductListPage`.
    - Data hooks live in `services/api/<resource>/index.ts`, not next to components.
    - A route is `{ path, key, loginRequired?, component?, routes? }` in `routes-config/routes.tsx`. A route without `component` renders `<Outlet />`.
    - Use Material UI directly. No custom design-system package or wrapper library.
    - Tests use Jest 30 with ts-jest (Babel `babel-preset-vite` turns `import.meta.env` into `process.env`), `jest-environment-jsdom`, React Testing Library, user-event, jest-dom and msw 1. The config is `web/jest.config.cjs`. Tests sit next to the code (`*.test.ts(x)`), use the Jest globals (`describe`, `it`, `expect`, `jest`) without importing them, and render through `@/test/test-utils`. Test files are type-checked by `tsconfig.test.json` and excluded from `tsconfig.app.json`.
    - Component tests mock your own hooks (`jest.mock('@/services/api/products')`), never TanStack Query. Data hooks in `services/api/` are tested with the real TanStack Query and an msw handler (`server.use(rest.get(...))` from `@/test/server`). Unhandled requests fail the test.
  - Login: built on four seams, so callers only ever use the first one:
    1. `useAuth()` in `services/auth/useAuth.ts` wraps the Auth0 SPA SDK and returns `{ isAuthenticated, isLoading, user, login, logout }`. `user.id` is the token's `sub`.
    2. `renderRoute` wraps a route in `PrivateRoute` when `loginRequired` is true. `PrivateRoute` shows a progress bar while auth loads, and redirects an anonymous visitor to `ROUTE_NAMES.login` with `state.returnTo`. The address book (`/account/addresses`) uses it.
    3. `ROUTE_NAMES.login` is `/login`. The login page (`routes/login/`) starts the Auth0 redirect and returns to `state.returnTo` afterwards. The header's account icon links to it and turns into a logout button when signed in. The cart icon links to `ROUTE_NAMES.cart` (`/cart`) and needs login.
    4. `services/request.ts` has a request interceptor that attaches the access token as a bearer header to every request when there is one, and sends the request without it otherwise. The first caller of a protected endpoint should only enable its query when `isAuthenticated`, and handle a 401 by sending the user to login. That caller exists: `useQueryCurrentUser` in `services/api/users` fetches `GET /api/users/me` (no retry on 401), and `useSyncCurrentUser`, mounted in `routes/Root.tsx`, sends the user to login once on a 401, guarded by a sessionStorage flag that a successful response clears, so a bad token can't loop. A 502 never redirects.
    - `AuthProvider` sits inside `BrowserRouter` so its redirect callback can navigate. Token storage: see "Authentication and authorization".
  - Saved addresses:
    - The address book is `/account/addresses` (`routes/addresses/`, `modules/addresses/`), reached from the location icon that the header shows when signed in. It keeps the API's order: default first, then newest.
    - The default address can't be deleted in the UI. The user sets another default first, so they keep at least one address. The API still allows it.
    - `AddressPrompt`, mounted in `routes/Root.tsx`, opens the add-address dialog when the signed-in user has no address, except on the address book and the login page. "Để sau" closes it in every tab until the next login, through a localStorage flag that both login and logout clear.
    - Forms use Formik with a Yup schema (`modules/addresses/addressSchema.ts`) that states the same rules as the API. Change both together.

## Commands

Only these work today. Don't invent others.

- `npm install`: run at the repo root only.
- `npm run dev -w services/<name>`, where `<name>` is `user`, `product` or `order`.
- `npm run dev`: run the user, product and order services and the web app together in one terminal, with prefixed output. Ctrl+C stops all four. Start PostgreSQL first.
- `docker compose up -d --wait`: start local PostgreSQL. Copy `.env.example` to `.env` first, and each service's `.env.example` to its own `.env`.
- `docker compose down`: stop it. Add `-v` only to wipe the data, for example after changing database usernames or passwords.
- `npm run db:migrate -w services/<name>`: run pending migrations from `services/<name>/db/migrations/`.
- `npm run db:migrate:undo -w services/<name>`: revert the last migration.
- `npm run db:seed -w services/product`: seed development data into the product database. Run `db:migrate` first. It is safe to re-run, because it only adds what's missing, and it refuses to run when `NODE_ENV=production`.
- `npm run dev -w web` (serves http://localhost:5173).
- `npm run test -w web`: run the web tests once (Jest).
- `npm run test:coverage -w web`: run them with coverage. Fails below 85% statements, branches, functions or lines (`coverageThreshold` in `web/jest.config.cjs`).
- `npm run test:unit -w services/product`: run the product service's unit tests (Jest, no database needed).
- `npm run test:e2e -w services/product`: run its e2e tests (supertest against the real app and local PostgreSQL). Start PostgreSQL and run `db:migrate` first. Each test file builds its own throwaway schema and drops it afterwards, so the dev data is never touched.
- `npm run test:coverage -w services/product`: run unit and e2e tests together with coverage (needs PostgreSQL, like `test:e2e`). Fails below 90% on any metric (`coverageThreshold` in `services/product/jest.config.cjs`).
- `npm run test:unit -w services/user`, `npm run test:e2e -w services/user` and `npm run test:coverage -w services/user`: the same for the user service. e2e needs PostgreSQL, but not `db:migrate`, because each test file builds its own throwaway schema. Coverage fails below 90% on any metric.
- `npm run test:unit -w services/order`, `npm run test:e2e -w services/order` and `npm run test:coverage -w services/order`: the same for the order service.
- `npm run build`, `npm run type-check`, `npm run lint`: run across all workspaces. `npm run lint:fix` applies ESLint fixes.
- `npm run build -w packages/api-types`: bundle the OpenAPI spec and regenerate `bundled.yml` and `openapi.d.ts`. Commit both.
- `npm run lint:spec -w packages/api-types`: lint the bundled spec with spectral.
- `npm run format`: Prettier writes the whole repo. `npm run format:check` only checks.
- `npm i <pkg> -w services/<name>`: install a dependency into one workspace.

Notes:

- `npm run type-check` skips `web/`, which has no `type-check` script. `npm run build` type-checks `web/` through `tsc -b`.
- Don't use the root `npm test`. The placeholder packages' default `test` scripts make it fail. Only `web/` and the three services have a test runner; use the commands above.

## CI

GitHub Actions in `.github/workflows/`, scripts they call in `.github/scripts/`. File names start with a category (`check.`, `test.`) and workflow names with its emoji (👀, 🧪).

- `check.code.yml` (👀 Check): on every pull request, whatever its base branch, and on push to `main`. Four parallel jobs, each running `npm ci` first: Type-check (`npm run type-check`), Lint (`npm run lint` with `--max-warnings 0`, matching the pre-commit hook), Format (`npm run format:check`) and Build (`npm run build`). The Lint job also runs `npm run lint:spec -w packages/api-types`, and the Build job ends with `git diff --exit-code packages/api-types`, which fails when the generated spec files are stale. The setup steps are written once as YAML anchors in the first job and reused in the others.
- `check.dependency-review.yml` (👀 Dependency review): on every pull request. `actions/dependency-review-action` with its defaults fails when the PR adds or changes a runtime dependency (directly or in `package-lock.json`) to a version with a known vulnerability, at any severity. Vulnerabilities that are already in the lockfile don't fail it, and neither do dev-only dependencies (Jest, ESLint and other tooling); Dependabot alerts track those.
- `check.missing-tests.yml` (👀 Missing tests): on every pull request. Runs `.github/scripts/check-missing-tests.sh`, which fails when a `.ts` or `.tsx` file the PR adds, modifies or renames under `web/src/`, `services/product/src/`, `services/user/src/` or `services/order/src/` has no test. Files the PR doesn't touch are never flagged.
  - A file `<name>.ts(x)` counts as tested when its folder has `<name>.test.ts(x)`, `<name>.unit.test.ts`, `<name>.e2e.test.ts` or `<name>.<word>.e2e.test.ts`, where `<word>` has no dot (`ProductCard.tsx` and `ProductCard.test.tsx`, `products.list.model.ts` and `products.list.model.filters.e2e.test.ts`). So `products.ts` doesn't count as tested by `products.list.model.filters.e2e.test.ts`. A service's `routes/*.routes.ts` counts as tested when its folder has any `*.e2e.test.ts`.
  - Exempt: test files, `src/test/**`, `*.d.ts`, `index.ts`, web `types/`, `constants/`, `theme/`, `config/routeNames.ts`, `routes-config/types.ts`, `main.tsx`, `App.tsx`, `routes/Root.tsx`, and each service's `app.ts`, `db.ts` and the table classes in `src/models/`. There is no label to skip the check; change the exempt list in the script instead.
- `test.web.yml` (🧪 Web tests): `npm run test:coverage -w web`, only when `web/**`, `packages/api-types/**`, the root `package.json`, `package-lock.json`, `.nvmrc`, the workflow itself or `detect-changes.sh` changes.
- `test.product.yml` (🧪 Product service tests): `npm run test:coverage -w services/product` (unit and e2e) against PostgreSQL started with `docker compose up -d --wait` from the `.env.example` files, only when `services/product/**`, the root package files, `.nvmrc`, `tsconfig.base.json`, `docker-compose.yml`, `docker/postgres/**`, `.env.example`, the workflow itself or `detect-changes.sh` changes. Its path list includes `packages/api-types`. Add any other `packages/<name>` when the product service starts importing it.
- `test.user.yml` (🧪 User service tests): `npm run test:coverage -w services/user` (unit and e2e), set up like `test.product.yml`, with `services/user/**` in its path list. Its job is named User unit and e2e with coverage, so it can't be mistaken for the product's required check.
- `test.order.yml` (🧪 Order service tests): the same for `services/order`. Its job is named Order unit and e2e with coverage.
- The test workflows print only the coverage summary (`--coverageReporters=text-summary`) and add Jest's `github-actions` reporter, so each failing test becomes an annotation on the run, shown inline in the PR's "Files changed" tab when its line is part of the diff.
- Keep it free: `ubuntu-latest` runners only (never larger or macOS runners), `timeout-minutes` on every job, `concurrency` with `cancel-in-progress`, `permissions: contents: read`, no paid services or API keys.
- How the test workflows skip: they start on every pull request and every push to `main`, with no `paths:` filter. A first job, Detect changes, runs `.github/scripts/detect-changes.sh` with the workflow's path list. It compares the PR's merge commit with its base (`HEAD^1`), or a push with the commit before it, and outputs `relevant`. The test job has `needs: changes` and runs only when `relevant` is `true`; otherwise it shows as Skipped. Manual runs (`workflow_dispatch`) always test. The path list lives only in that step's arguments.
- Required checks on `main` (branch protection): Build, Jest with coverage, and Unit and e2e with coverage. A skipped job counts as passed, but a workflow that never starts leaves the PR waiting forever. So never add a `paths:` filter to a workflow whose job is required, and keep required job names unchanged, because the requirement matches the job name.

## Current status

- Built so far: the scaffold, a health check on each service (`GET /api/health` on order, `GET /health` on user), local PostgreSQL with Docker Compose, per-service config, database connection and migration scripts, `GET /products` on the product service (paginated, filterable by category and name search) and `POST /products/search` (the same, plus price range, on sale and size or colour options, all sent in the JSON body), and the product service's baseline schema (categories, products, product variants with SKU, price, sale price and stock, product images, and option tables for size and colour). Prices are whole VND and stock lives on variants. `user_db` has the `users` table (id, auth_id, role, email, display name, avatar URL) and the `user_addresses` table; `order_db` has the cart, order and payment tables (see "Order schema"). The order service serves the cart (see "Cart"). No API uses the order and payment tables yet. The web app has the anonymous product list at `/` (search, sort, pagination, state in the URL) with Auth0 login and logout, and after login it calls `GET /api/users/me`. The user service verifies Auth0 tokens (`src/middleware/`) and serves `GET /api/users/me`, which on first call reads the email from Auth0's `/userinfo` and creates the user with role `customer`, or answers `502` and creates nothing. It also serves `/api/addresses` (see "Saved addresses"), which the web app's address book at `/account/addresses` uses. The spec has `/addresses`, `/addresses/{id}` and `/users/me`, whose `CurrentUser` has `email`, and its `502` response. `npm run db:seed -w services/product` fills the product database with a deterministic development catalog (3 categories, 125 products).
- Product filter rules:
  - Only in-stock variants count for the price filter, `onSale` and the card price. With `options`, only in-stock variants that match them count.
  - A product with nothing in stock counts all its variants, so it stays listed at its price. Selecting any `options` hides it.
  - Option ids that don't exist are ignored.
  - `onSale` accepts only `true`.
  - The filters live only in the body of `POST /products/search`. `GET /products` rejects them.
- Planned next, in order:
  1. Product service and the product pages (in progress: detail endpoint, categories endpoint, category filter, and a way to list the option values and price bounds, because `POST /products/search` takes option value ids and they differ between databases)
  2. Auth0 login: copy the token verification into the product service when it needs it
  3. User service: profile and roles (saved addresses are done)
  4. Order service: checkout, then Stripe (the cart is done)
  5. NGINX gateway
- Later: feature flags, and Terraform under `infra/terraform/`.
- Only `web/` and the three services have a test runner. Don't reference a runner elsewhere as if it exists. CI is described in "CI".

## Working style

- Before changes that touch 3+ files, change a schema, or change an API contract, propose a short plan and wait for approval.
- Just do small fixes.
- Before saying a task is done, run `npm run type-check`, `npm run lint` and `npm run format:check`. For `web/` changes, also run `npm run build`. Report the results honestly, including failures.
- Git:
  - Use conventional commits: `feat(order): ...`, `fix(product): ...`, `chore: ...`.
  - Work on feature branches named like `feat/<short-name>`.
  - Never commit or push unless asked.
  - Never add AI attribution to commits, pull requests, their comments or merge messages: no `Co-Authored-By` trailer, no "Generated with Claude Code" line, no 🤖, no claude.com link. This overrides any default attribution.
