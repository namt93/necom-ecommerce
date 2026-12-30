---
name: react-vite-patterns
description: React 18 + Vite + TypeScript patterns for the storefront in `web/`. Use when creating routes, modules, components, data hooks or forms, styling with Material UI, or writing component tests. Covers the `web/src` folder layout, Material UI v5 `styled()`, TanStack Query v5 hooks (`useQuery<Resource>` in `services/api/<resource>`), React Router 7 library mode (the `ROUTES` table, `PrivateRoute`, `useAuth`), copy constants, the `@/` import alias, and Jest + React Testing Library + msw, plus ecommerce patterns for money, cart, checkout polling and feature flags, and Formik + Yup forms.
---

# React + Vite patterns for `web/`

- The web app only calls relative `/api/...` paths, through the gateway or Vite's dev proxy (`server.proxy` in `vite.config.ts`, one entry per path prefix: `/api/products`, `/api/users`, `/api/addresses`). Never call a service port directly.
- TypeScript strict, no `any`, no `@ts-ignore`, no code comments. `verbatimModuleSyntax` and `erasableSyntaxOnly` are on: use `import type`, and no enums, namespaces or constructor parameter properties.
- Code examples below carry no comments except the ❌/✅ labels.
- Every user-visible string lives in `constants/copy.ts` (Vietnamese).

## 1. Setup the conventions assume

Installed with exact versions: React 18.3.1, Vite 8, TypeScript 6, `@mui/material` and `@mui/icons-material` 5.16.7, emotion, `@tanstack/react-query` 5.51.23 (+ devtools), `react-router` 7.13.0, `axios`, Jest 30 with ts-jest and `jest-environment-jsdom`, React Testing Library, user-event, jest-dom, msw 1.3.5. Forms use `formik` with `yup` (section 9). Check the installed package's types before using an API you're unsure about.

The `@/` alias must be set in both places. Don't add `baseUrl` (deprecated in TypeScript 6).

```ts
resolve: {
  alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
},
```

```json
"compilerOptions": { "paths": { "@/*": ["./src/*"] } }
```

The `paths` entry goes in `tsconfig.app.json`. Jest doesn't read the Vite alias, so `web/jest.config.cjs` maps `^@/(.*)$` to `<rootDir>/src/$1` as a third place.

`VITE_` variables are shipped to the browser. Read them only in `config.ts`, and never put a secret in one.

## 2. Folder layout

```
src/
  main.tsx                 createRoot, StrictMode, <App />
  App.tsx                  provider composition, then <Root />
  config.ts                import.meta.env (VITE_ASSET_BASE, VITE_AUTH0_*)
  routes/                  what a URL renders; default exports (Root.tsx, not-found.tsx, products/)
  routes-config/           routes.tsx (ROUTES), types.ts, handle.tsx, PrivateRoute.tsx
  modules/<feature>/       multi-file features embedded in routes: <Feature>.tsx, components/, hooks/
  components/<name>/       shared generic UI, named exports, one folder per component
  hooks/                   generic hooks (useDebouncedValue)
  services/request.ts      axios instance, apiUrls, typed get, post, patch and remove, AppQueryOptions
  services/api/<resource>/index.ts   TanStack hooks
  services/auth/           useAuth.ts (all that callers use), AuthProvider.tsx, token.ts, useSyncCurrentUser.ts
  config/routeNames.ts     ROUTE_NAMES
  constants/copy.ts
  theme/theme.ts
  types/                   API types aliased from @ecommerce/api-types, request state types
  utils/
  test/                    setup.ts, server.ts, test-utils.tsx, auth.ts (authState), shared fixtures
```

- `routes/` holds what a URL renders. `modules/` holds multi-file features that routes embed. `components/` holds generic UI reused across features (`ProductCard`, `PriceTag`).
- Route components use default exports. Everything else uses named exports.
- Provider order in `App.tsx`, outermost first: `QueryClientProvider` (with `ReactQueryDevtools`), `StyledEngineProvider injectFirst`, `ThemeProvider`, `ErrorBoundary`, `CssBaseline`, `BrowserRouter`, `Root`.
- Create only the files a task uses. No `store.ts`, `contexts/` or `providers/` until something needs them.
- Use Material UI directly. No design-system package, no wrapper component library.

## 3. Components

Reusable components: named export, PascalCase file, kebab-case folder, props interface called `Props`. Material UI 5 doesn't forward refs for you, and React 18 has no `ref`-as-prop, so use `forwardRef` when a component must expose a ref.

```tsx
export interface Props {
  product: ProductListItem;
}

export function ProductCard({ product }: Props) {
  return (
    <Card variant="outlined">
      <Typography variant="subtitle1" component="h2">
        {product.name}
      </Typography>
      <PriceTag price={product.price} salePrice={product.salePrice} />
    </Card>
  );
}
```

Location: `components/product-card/ProductCard.tsx`.

Route components (`routes/`): `export default function` with a named function. A page renders its heading (`h1`) and embeds a module; the module handles loading, error and empty with early returns, in that order.

```tsx
export default function ProductListPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {COPY.products.heading}
      </Typography>
      <ProductList />
    </Stack>
  );
}
```

```tsx
const { data, isPending, isError, refetch } = useQueryProducts(params);

if (isPending) return <ProductListSkeleton />;
if (isError) return <Alert severity="error" action={<Button onClick={() => refetch()}>{COPY.products.retry}</Button>}>{COPY.products.error}</Alert>;
if (data.total === 0) return <Typography>{COPY.products.emptyCatalog}</Typography>;
return <ProductGrid items={data.items} />;
```

Early returns must not unmount controls that hold user input. Render filters outside the component that returns early.

Don't add `index.ts` files that only re-export. Import from the file that defines the component, for example `@/modules/product-list/ProductList`.

State that should survive reload, sharing and the back button lives in URL search params (`useSearchParams`), not `useState`. Wrap the mapping in a hook (`useProductListParams`) that validates values and falls back to defaults.

## 4. Routing and login seams

React Router runs in library mode. Import `useParams`, `Link`, `useNavigate`, `useSearchParams` from `react-router`, never `react-router-dom`. `App.tsx` mounts `BrowserRouter`; `Root` renders `<RenderRoutes routes={ROUTES} />` inside `Suspense`.

```ts
export type AppRoute = {
  path: string;
  key: string;
  loginRequired?: boolean;
  component?: ComponentType;
  routes?: AppRoute[];
};
```

```tsx
export const ROUTES: AppRoute[] = [
  {
    path: ROUTE_NAMES.home,
    key: 'layout',
    component: AppLayout,
    routes: [
      { path: ROUTE_NAMES.home, key: 'products', component: ProductListPage },
      { path: '*', key: 'not-found', component: NotFound },
    ],
  },
];
```

- Paths are absolute strings from `ROUTE_NAMES` (`config/routeNames.ts`). A route without `component` renders `<Outlet />`. A route with `routes` renders its children.
- `renderRoute` builds `<Route>` elements recursively and wraps a route in `PrivateRoute` when `loginRequired` is true.

```tsx
export function PrivateRoute({ children }: Props) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LinearProgress aria-label={COPY.loading} />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTE_NAMES.login} replace state={{ returnTo: location }} />;
  }

  return <>{children}</>;
}
```

- `useAuth()` in `services/auth/useAuth.ts` wraps the Auth0 SPA SDK and returns `{ isAuthenticated, isLoading, user, login, logout }` (`AuthState` in `types/auth.ts`). `user.id` is the token's `sub`. Callers depend on this hook only.
- Don't read auth state anywhere except through `useAuth()`. `AuthProvider` sits inside `BrowserRouter`; don't add another auth context.
- The Auth0 SDK manages tokens (see "Authentication and authorization" in `AGENTS.md`). The request interceptor in `services/request.ts` attaches the bearer token when there is one, so never read, store or pass tokens yourself.
- A query for a protected endpoint is enabled only when `isAuthenticated`, and doesn't retry a 401.

## 5. Data fetching with TanStack Query

`services/request.ts` is the only place that calls axios. It has a 30 second timeout, relative URLs, `apiUrls`, a typed `get<T>` that returns `response.data` and forwards the abort `signal`, typed `post<T>` and `patch<T>`, `remove` for DELETE, and the `AppQueryOptions<T>` type. Don't log request data or responses.

```ts
export const apiClient = axios.create({ timeout: 30_000 });

export const apiUrls = {
  products: '/api/products',
  currentUser: '/api/users/me',
  addresses: '/api/addresses',
} as const;

export type AppQueryOptions<T> = Omit<UseQueryOptions<T, AxiosError>, 'queryKey'>;
```

Data hooks live in `services/api/<resource>/index.ts`, not next to components. They contain the hooks and no bare fetchers.

Naming:
- Queries: `useQuery<Resource>` (`useQueryProducts`).
- Mutations: `useMutation<Action><Resource>` with the three generics `<Response, Error, Variables>`.
- Query keys are arrays, URL first: `[apiUrls.products, params]`.
- Spread caller `options` last so they can override defaults. Use `enabled` for dependent queries.
- Paginated lists use `placeholderData: keepPreviousData`, so the previous page stays visible while the next loads.

```ts
export function useQueryProducts(
  params: ProductListParams,
  options?: AppQueryOptions<ProductListResponse>,
) {
  return useQuery<ProductListResponse, AxiosError>({
    queryKey: [apiUrls.products, params],
    queryFn: ({ signal }) => get<ProductListResponse>(apiUrls.products, params, signal),
    placeholderData: keepPreviousData,
    ...options,
  });
}
```

`QueryClient` defaults: `refetchOnWindowFocus: false`, `staleTime` 60 seconds, `retry: 1`.

Response and request body types are aliases of `components['schemas']` from `@ecommerce/api-types/openapi`, declared in `types/<resource>.ts`. Don't hand-write them. Query parameter and UI state types are hand-written. Don't copy server data into `useState` or fetch in `useEffect`; read it from the query.

## 6. Copy

All user-visible strings (labels, placeholders, messages, `aria-label`s) live in `constants/copy.ts` as one `COPY` object, in Vietnamese. Components import `COPY`; tests assert against `COPY` values instead of retyping strings.

```tsx
// ❌
<Button>Thử lại</Button>

// ✅
<Button>{COPY.products.retry}</Button>
```

## 7. Ecommerce patterns

**Money.** The currency is VND and the API sends whole dong as integers (no minor unit, so no ÷100). Format only for display, through `formatPrice` in `utils/formatPrice.ts` and the `PriceTag` component. A product with no variants has `price: null`: show the "price unavailable" copy. Never compute totals in the client for charging.

```ts
const formatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function formatPrice(amount: number): string {
  return formatter.format(amount);
}
```

`Intl` may use a non-breaking space; normalise whitespace in tests before comparing.

**Images.** The URL is `config.assetBase` + `/` + `imagePath`. Strip leading slashes from `imagePath` so it can't become a protocol-relative URL. Show a placeholder when the path is null or the image fails to load.

**Checkout (planned).** The mutation returns `{ orderId, checkoutUrl }`; send the browser to Stripe's hosted page with `window.location.assign(checkoutUrl)`. The success page polls the order with `refetchInterval` until the status is `PAID` or `CANCELLED`. Landing on the success URL proves nothing; only the order status from the API does.

**Cart (planned).** After every cart mutation, invalidate the cart query. Disable buttons while the mutation is pending.

**Feature flags (planned).** `useFlag('flagName')` lives in `hooks/` and reads the flags through a `services/api/` query hook. Unknown or still-loading flags are `false`.

## 8. Material UI styling (v5.16.7)

- Use `styled()` and theme values (`theme.spacing`, `theme.palette`, `theme.breakpoints`). Use the theme from `theme/theme.ts` (`createTheme`, no custom token system).
- For custom props, use `shouldForwardProp` so they don't reach the DOM.
- `styled(Typography)` loses the `component` prop typing. Use `sx` on `Typography` instead.
- Define styled components at module level, never inside a component body (they would remount every render). Use the `sx` prop only for one-off tweaks.
- Import from `@mui/material`. Import icons by name from `@mui/icons-material` (`import { Clear as ClearIcon } from '@mui/icons-material'`). The per-icon default imports (`@mui/icons-material/Clear`) arrive as a module object under Vite's dev pre-bundling and crash with "type is invalid ... got: object". Don't import from `@mui/material/styles` what `@mui/material` already exports, except `styled` and `createTheme`.

```tsx
const StockBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== 'outOfStock',
})<{ outOfStock: boolean }>(({ theme, outOfStock }) => ({
  padding: theme.spacing(0.5, 1),
  borderRadius: theme.shape.borderRadius,
  color: outOfStock ? theme.palette.error.main : theme.palette.success.main,
}));
```

Don't export non-components from a component file: the `react-refresh/only-export-components` lint rule fails. Put shared styled pieces in their own file.

## 9. Formik + Yup forms

Formik 2.4.2 and Yup 1.2.0. The first form is `modules/addresses/components/AddressFormDialog.tsx`, with its schema in `modules/addresses/addressSchema.ts`. Rules:
- Trim in the Yup schema, not in `onChange`. Run `schema.cast(values)` in `onSubmit`.
- Type the form with `useFormik<FormValues>`; derive `FormValues` from `Yup.InferType`.
- Spread `getFieldProps` on each `TextField`. Show errors only for touched fields.
- Disable inputs and the submit button while the save is pending (the mutation's `isPending` with `mutate`, or `isSubmitting` when `onSubmit` returns the `mutateAsync` promise).
- Server validation is the source of truth; the Yup schema is for fast feedback. Error messages come from `COPY`.

## 10. Imports

- `@/` for anything from another folder.
- `./` only for files in the same folder.
- Never `../`.

```ts
// ❌
import { PriceTag } from '../price-tag/PriceTag';

// ✅
import { PriceTag } from '@/components/price-tag/PriceTag';
import { ProductCard } from './ProductCard';
```

## 11. Testing with Jest + React Testing Library + msw

- Run with `npm run test -w web`. Test files are `*.test.ts(x)`, next to the code.
- Config is `web/jest.config.cjs`: ts-jest with `babel-preset-vite` (rewrites `import.meta.env.VITE_*` to `process.env.VITE_*`), environment `jsdom`, `.svg` imports mapped to `test/file-mock.ts`. `test/env.ts` polyfills `TextEncoder` for React Router 7. `test/setup.ts` loads jest-dom and starts the msw server with `onUnhandledRequest: 'error'`. RTL cleans up after each test by itself.
- Use the Jest globals (`describe`, `it`, `expect`, `jest`, `beforeEach`) without importing them. Test files are type-checked by `tsconfig.test.json` (types `jest` and `node`) and excluded from `tsconfig.app.json`, so `process` and `jest` never type-check in app code.
- Render with `render` from `@/test/test-utils`. It wraps the UI in `QueryClientProvider` (`retry: false`), the app `ThemeProvider` and `MemoryRouter`; pass `{ route: '/?page=2' }` to set the initial URL. It also re-exports `screen`, `waitFor`, `within`, `act` and `fireEvent`, and exports a `renderHook` with the same providers.
- In component tests, mock your own hooks with `jest.mock('@/services/api/products')` and `jest.mocked`. Never mock TanStack Query.
- Test the data hooks in `services/api/` with the real TanStack Query through `renderHook` and an msw handler: `server.use(rest.get(apiUrls.products, (req, res, ctx) => res(ctx.json(body))))`, with `server` from `@/test/server`.
- For debounces, use `jest.useFakeTimers()` with `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })`, and restore real timers after each test.
- Match formatted prices with `getByPrice` / `queryAllByPrice` from `@/test/price` (they ignore the non-breaking space in `formatPrice`).
- Never use `as unknown as`. Cast a partial query result straight to `ReturnType<typeof useQueryProducts>`. A mutation result with a `jest.fn()` as `mutate` doesn't overlap enough for that, so cast it through `Partial`: `value as Partial<Mutation> as Mutation`, where `type Mutation = ReturnType<typeof useMutationCreateAddress>`.
- Query priority: `getByRole`, then `getByLabelText`, then `getByText`, then `getByTestId`.
- Test what the user sees (loading, error and retry, empty, success, URL-driven state), not internals.
- jsdom lacks `window.scrollTo`: spy on it (`jest.spyOn(window, 'scrollTo').mockImplementation(() => {})`). `window.location` can't be replaced or spied on in jsdom 26, so don't assert `location.reload()` calls.
- Mock `useAuth` the same way to test `PrivateRoute`.

```tsx
jest.mock('@/services/api/products');

type ProductsQuery = ReturnType<typeof useQueryProducts>;

it('shows an error and retries', async () => {
  const refetch = jest.fn();
  jest.mocked(useQueryProducts).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: true,
    refetch,
  } as ProductsQuery);

  render(<ProductList />);

  await userEvent.click(screen.getByRole('button', { name: COPY.products.retry }));
  expect(refetch).toHaveBeenCalledTimes(1);
});
```

## 12. Common pitfalls and anti-patterns

```tsx
// ❌ renders "0" when the cart is empty
{items.length && <CartList items={items} />}

// ✅
{items.length > 0 && <CartList items={items} />}
```

- ❌ `any`, `@ts-ignore`. ✅ Real types, or `unknown` plus narrowing.
- ❌ `export default` outside `routes/`. ✅ Named exports.
- ❌ `console.log` left in code. Never log customer data or tokens.
- ❌ `dangerouslySetInnerHTML` or treating API strings as HTML. ✅ Render as text.
- ❌ Secrets in `import.meta.env`. Anything prefixed `VITE_` is public.
- ❌ Hard-coded user-visible strings. ✅ `COPY`.
- ❌ `react-router-dom`, `baseUrl`, `../` imports.
- ❌ Reading auth state outside `useAuth()`.
- ❌ Using the checkout success redirect as proof of payment. ✅ Poll the order status.
- ❌ Computing the amount to charge in the client. ✅ Display server-provided totals.
- ❌ `useEffect` to fetch or to derive state. ✅ TanStack Query, or compute during render.
- ❌ Array index as `key` for data rows (cart items, products). ✅ A stable id.

## 13. Quick reference

| Task | Pattern |
| --- | --- |
| New route | Component in `routes/<name>/`, default export, entry in `ROUTES` with a `ROUTE_NAMES` path |
| Login-only route | `loginRequired: true` on the `AppRoute` |
| New feature embedded in a route | `modules/<feature>/` with `<Feature>.tsx`, `components/`, `hooks/` |
| New reusable component | `components/<kebab-name>/<Name>.tsx`, named export, `Props` interface |
| Fetch a list or item | `useQuery<Resource>` in `services/api/<resource>/index.ts`, key `[apiUrls.x, params]` |
| Change server data | `useMutation<Action><Resource>`, `<Response, Error, Variables>`, invalidate on success |
| Dependent query | `enabled: Boolean(id)` |
| Shareable UI state | URL search params through a `use<Feature>Params` hook |
| Show a price | `<PriceTag price={…} salePrice={…} />` |
| Any user-visible text | `COPY.<area>.<key>` |
| Auth state | `useAuth()` |
| Styling | `styled()` + theme values, `shouldForwardProp` for custom props |
| Cross-folder import | `@/…` (never `../`) |
| Component test | `*.test.tsx`, `render` from `@/test/test-utils`, `jest.mock('@/services/api/…')`, `getByRole` first |
| Data hook test | `renderHook` from `@/test/test-utils`, msw `server.use(rest.get(…))` |
