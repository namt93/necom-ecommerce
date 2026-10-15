---
name: react-vite-patterns
description: React 19 + Vite + TypeScript patterns for the storefront in `web/`. Use when creating pages, components, data hooks or forms, styling with Material UI, or writing component tests. Covers Material UI v6 `styled()`, TanStack Query v5 hooks (`useQuery<Resource>`, `useMutation<Action><Resource>`), React Router 7 (`createBrowserRouter`), Formik + Yup forms, the `@/` import alias, and Vitest + React Testing Library, plus ecommerce patterns for money, cart, checkout polling and feature flags.
---

# React + Vite patterns for `web/`

- The web app only calls relative `/api/...` paths (`/api/users`, `/api/products`, `/api/orders`, `/api/users/me/flags`), through the gateway or Vite's dev proxy. Never call a service port directly.
- TypeScript strict. No `any`.
- Code examples below carry no comments except the ❌/✅ labels.

## 1. Setup the conventions assume

Packages: `react`, `react-dom`, `vite`, `@vitejs/plugin-react` (installed); `@mui/material`, `@emotion/react`, `@emotion/styled`, `@tanstack/react-query`, `react-router`, `formik`, `yup`, `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom` (to add as needed).

The `@/` alias must be set in both places:

```ts
resolve: {
  alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
},
```

```json
"compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./src/*"] } }
```

The `paths` entry goes in `tsconfig.app.json`. Vitest reads `vite.config.ts`, so the alias applies to tests too.

## 2. Component structure

Reusable components: named export, PascalCase file, kebab-case folder, props interface called `Props`.

```tsx
export interface Props {
  name: string;
  price: number;
  onAdd: () => void;
}

export function ProductCard({ name, price, onAdd }: Props) {
  return (
    <Card>
      <Typography variant="h6">{name}</Typography>
      <PriceTag price={price} />
      <Button onClick={onAdd}>Add to cart</Button>
    </Card>
  );
}
```

Location: `components/product-card/ProductCard.tsx`.

Pages: `export default function` with a named function. Handle loading, error and empty with early returns.

```tsx
export default function ProductListPage() {
  const { data, isPending, error } = useQueryProducts({ page: 1 });
  const addItem = useMutationAddCartItem();

  if (isPending) return <CircularProgress />;
  if (error) return <Alert severity="error">{error.message}</Alert>;
  if (data.items.length === 0) return <Typography>No products found.</Typography>;

  return (
    <Stack spacing={2}>
      {data.items.map((product) => (
        <ProductCard key={product.id} {...product} onAdd={() => addItem.mutate({ productId: product.id })} />
      ))}
    </Stack>
  );
}
```

React 19: `ref` is a normal prop. Don't use `forwardRef`.

Routes use `createBrowserRouter` from `react-router`; import `useParams`, `Link`, `useNavigate` from `react-router`, not `react-router-dom`.

## 3. Data fetching with TanStack Query

`api/client.ts` is the only place that calls `fetch`. It throws a typed `ApiError` when `!res.ok`.

```ts
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body: { message?: string } = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.message ?? res.statusText);
  }
  return res.json();
}
```

One file per resource (`api/products.ts`, `api/cart.ts`, `api/orders.ts`) holds the fetch functions and their hooks.

Naming:
- Queries: `useQuery<Resource>` (`useQueryProducts`, `useQueryProduct`).
- Mutations: `useMutation<Action><Resource>` (`useMutationAddCartItem`) with the three generics `<Response, Error, Variables>`.
- Query keys are arrays, resource first: `['products', params]`, `['product', id]`, `['cart']`.
- Spread caller `options` last so they can override defaults. Use `enabled` for dependent queries.

```ts
export function useQueryProducts(
  params: ProductListParams,
  options?: Partial<UseQueryOptions<ProductList, ApiError>>,
) {
  return useQuery<ProductList, ApiError>({
    queryKey: ['products', params],
    queryFn: () => fetchProducts(params),
    ...options,
  });
}

export function useQueryProduct(id: string | undefined) {
  return useQuery<Product, ApiError>({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id as string),
    enabled: Boolean(id),
  });
}

export function useMutationAddCartItem() {
  const queryClient = useQueryClient();
  return useMutation<Cart, ApiError, AddCartItemVariables>({
    mutationFn: addCartItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });
}
```

Don't copy server data into `useState` or fetch in `useEffect`; read it from the query.

## 4. Ecommerce patterns

**Money.** The currency is VND and the API sends whole dong as integers (no minor unit, so no ÷100). Format only for display, in one `PriceTag` component. Never compute totals in the client for charging; the server computes the charge, the client only displays what it returns.

```tsx
const formatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export interface Props {
  price: number;
}

export function PriceTag({ price }: Props) {
  return <Typography component="span">{formatter.format(price)}</Typography>;
}
```

**Checkout.** The mutation returns `{ orderId, checkoutUrl }`; send the browser to Stripe's hosted page.

```tsx
const checkout = useMutationCreateCheckout();

const handleCheckout = () =>
  checkout.mutate(undefined, {
    onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
  });

<Button onClick={handleCheckout} disabled={checkout.isPending}>
  Checkout
</Button>
```

`CheckoutSuccessPage` shows "processing" and polls the order with `refetchInterval` until the status is `PAID` or `CANCELLED`. Landing on the success URL proves nothing; only the order status from the API does.

```tsx
export function useQueryOrder(orderId: string | undefined) {
  return useQuery<Order, ApiError>({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrder(orderId as string),
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'PAID' || status === 'CANCELLED' ? false : 2000;
    },
  });
}
```

**Cart.** After every cart mutation, invalidate `['cart']`. Disable buttons while the mutation is pending.

**Feature flags.** `useFlag('flagName')` lives in `hooks/` and reads `/api/users/me/flags` through an `api/` query hook. Unknown or still-loading flags are `false`.

```ts
export function useFlag(flag: string): boolean {
  const { data } = useQueryFlags();
  return data?.[flag] ?? false;
}
```

## 5. Formik + Yup forms

Rules:
- Trim in the Yup schema, not in `onChange`. Formik keeps raw values, so run `schema.cast(values)` in `onSubmit` to get the trimmed values.
- Type the form with `useFormik<FormValues>`; derive `FormValues` from the schema.
- Spread `getFieldProps` on each `TextField`.
- Show errors only for touched fields.
- Disable inputs and the submit button while `isSubmitting`. Return the promise from `onSubmit` (use `mutateAsync`) so Formik tracks it.

```tsx
const loginSchema = Yup.object({
  email: Yup.string().trim().email('Enter a valid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

type FormValues = Yup.InferType<typeof loginSchema>;

export default function LoginPage() {
  const login = useMutationLogin();

  const formik = useFormik<FormValues>({
    initialValues: { email: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (values) => {
      await login.mutateAsync(loginSchema.cast(values));
    },
  });

  const fieldProps = (name: keyof FormValues) => ({
    ...formik.getFieldProps(name),
    error: formik.touched[name] && Boolean(formik.errors[name]),
    helperText: formik.touched[name] ? formik.errors[name] : undefined,
    disabled: formik.isSubmitting,
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate>
      <TextField label="Email" type="email" {...fieldProps('email')} />
      <TextField label="Password" type="password" {...fieldProps('password')} />
      <Button type="submit" disabled={formik.isSubmitting}>
        Sign in
      </Button>
    </form>
  );
}
```

```tsx
// ❌
<TextField value={email} onChange={(e) => setEmail(e.target.value.trim())} />
<TextField error={Boolean(formik.errors.email)} helperText={formik.errors.email} />

// ✅
<TextField label="Email" {...fieldProps('email')} />
```

Register and address forms follow the same shape. Server validation is the source of truth; the Yup schema is for fast feedback.

## 6. Material UI styling

- Use `styled()` and theme values (`theme.spacing`, `theme.palette`). No inline `style`, no hard-coded colors or pixel spacing.
- For custom props, use `shouldForwardProp` so they don't reach the DOM.

```tsx
const StockBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== 'outOfStock',
})<{ outOfStock: boolean }>(({ theme, outOfStock }) => ({
  padding: theme.spacing(0.5, 1),
  borderRadius: theme.shape.borderRadius,
  color: outOfStock ? theme.palette.error.main : theme.palette.success.main,
}));
```

Define styled components at module level, never inside a component body (they would remount every render). Use the `sx` prop only for one-off tweaks.

## 7. Imports

- `@/` for anything from another folder.
- `./` only for files in the same folder.
- Never `../`.

```ts
// ❌
import { PriceTag } from '../price-tag/PriceTag';
import { useQueryCart } from '../../api/cart';

// ✅
import { PriceTag } from '@/components/price-tag/PriceTag';
import { useQueryCart } from '@/api/cart';
import { CartItemRow } from './CartItemRow';
```

## 8. Testing with Vitest + React Testing Library

- Test files are `*.test.tsx`, next to the component.
- Mock your own `api/` hooks with `vi.mock` and `vi.mocked`. Don't mock TanStack Query or Formik.
- Never use `as unknown as`. Cast partial query results to the exact `UseQueryResult<Data, ApiError>` type.
- For components that run real queries, wrap in a `QueryClientProvider` with `retry: false`.
- Query priority: `getByRole`, then `getByLabelText`, then `getByText`, then `getByTestId`.
- Test what the user sees (loading, error, submit, validation), not state or internals.

```tsx
vi.mock('@/api/products');

const renderPage = () =>
  render(
    <MemoryRouter>
      <ProductListPage />
    </MemoryRouter>,
  );

it('shows an error when products fail to load', () => {
  vi.mocked(useQueryProducts).mockReturnValue({
    data: undefined,
    isPending: false,
    error: new ApiError(500, 'Server error'),
  } as UseQueryResult<ProductList, ApiError>);

  renderPage();

  expect(screen.getByText('Server error')).toBeTruthy();
});
```

Wrapper for real queries:

```tsx
function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}
```

## 9. Common pitfalls and anti-patterns

```tsx
// ❌ renders "0" when the cart is empty
{items.length && <CartList items={items} />}

// ✅
{items.length > 0 && <CartList items={items} />}
```

- ❌ `any`, `@ts-ignore`. ✅ Real types, or `unknown` plus narrowing.
- ❌ `export default` for components (pages only). ✅ Named exports.
- ❌ `console.log` left in code. Never log customer data or tokens.
- ❌ `dangerouslySetInnerHTML` with API data (product descriptions, reviews). ✅ Render as text.
- ❌ Secrets in `import.meta.env`. Anything prefixed `VITE_` is shipped to the browser and public.
- ❌ Using the checkout success redirect as proof of payment. ✅ Poll the order status.
- ❌ Computing the amount to charge in the client. ✅ Display server-provided totals.
- ❌ `useEffect` to fetch or to derive state. ✅ TanStack Query, or compute during render.
- ❌ Array index as `key` for cart items. ✅ A stable id.

## 10. Quick reference

| Task | Pattern |
| --- | --- |
| New reusable component | `components/<kebab-name>/<Name>.tsx`, named export, `Props` interface |
| New page | `pages/<Name>Page.tsx`, `export default function`, early returns |
| Fetch a list or item | `useQuery<Resource>` in `api/<resource>.ts`, key `['resource', params]` |
| Change server data | `useMutation<Action><Resource>`, `<Response, Error, Variables>`, invalidate on success |
| Dependent query | `enabled: Boolean(id)` |
| HTTP errors | `apiFetch` throws `ApiError` |
| Show a price | `<PriceTag price={…} />` |
| Start checkout | `window.location.assign(checkoutUrl)` |
| Confirm payment | Poll order with `refetchInterval` until `PAID` or `CANCELLED` |
| Cart changed | `invalidateQueries({ queryKey: ['cart'] })`, disable on `isPending` |
| Feature flag | `useFlag('flagName')` |
| Form | `useFormik<FormValues>`, Yup `trim()`, `getFieldProps`, touched-only errors |
| Styling | `styled()` + theme values, `shouldForwardProp` for custom props |
| Cross-folder import | `@/…` (never `../`) |
| Component test | `*.test.tsx`, `vi.mock('@/api/…')`, `getByRole` first |
