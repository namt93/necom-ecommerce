---
name: ecommerce-security-review
description: Security review checklist for this e-commerce app, based on the OWASP Top 10. Use when reviewing changes or implementing auth, login and registration; authorization on user-owned data (cart, orders, addresses); checkout and Stripe payments or webhooks; request validation, error handling, logging and secrets; or frontend code that renders user or API data.
---

# E-commerce security review

- Services: `user`, `product`, `order` (Express 5 + TypeScript, ESM). Each has its own PostgreSQL database via Sequelize.
- Planned: Auth0 does authentication (passwords, social login, reset, verification, token issuing). Our services never see, store or hash a password.
- Planned: each service verifies the Auth0 access token itself with `express-oauth2-jwt-bearer`. The gateway doesn't authenticate, and there is no `X-User-Id` header.
- The user id is the verified token's `sub`, never the email. Tables store `user_id` as the `sub` text.
- The open question is web token storage (section 3). For other libraries, check each service's `package.json` and match what is installed. Where nothing is decided, follow the rule without assuming a library.
- Code examples carry no comments except the ❌/✅ labels.

## 1. Personal data

- **Customer personal data:** name, email, phone, shipping and billing address, IP address, order history.
- **Secrets:** access tokens and the `Authorization` header, Stripe keys, webhook secrets. Passwords never reach our services.
- Log ids only: `userId`, `orderId`, `productId`, Stripe event id. Never personal data or secrets.
- No `console.log` in service code.

```ts
// ❌
logger.info({ email: user.email, address }, 'order placed');
console.log(req.headers.authorization);

// ✅
logger.info({ userId: user.id, orderId: order.id }, 'order placed');
```

- [ ] No personal data or secrets in logs, error messages or API responses

## 2. Input validation

- Validate `req.body`, `req.query` and `req.params` at the controller boundary, before the service layer.
- Limit string lengths and number ranges. Quantities are positive integers with a sensible maximum.
- Reject unknown fields.
- Validate responses from other services and from Stripe before trusting them.

```ts
// ❌
const { productId, quantity } = req.body;

// ✅ (zod shown; any validation library works)
const schema = z.strictObject({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20),
});
const { productId, quantity } = schema.parse(req.body);
```

- [ ] Every route validates body, query and params
- [ ] Unknown fields are rejected
- [ ] Data from other services is validated

## 3. Authentication

- **Auth0 handles credentials (planned).** A service contains no password handling. Flag any `bcrypt`, `argon2` or password column found in a service.
- Verify the Auth0 access token on every protected route with `express-oauth2-jwt-bearer`: signature (through the issuer's JWKS), issuer, audience and expiry. Each service has its own copy of the small verification setup in `src/middleware/`, with RS256 pinned and generic 401 and 403 bodies. The copies must stay identical.
- Never `jwt.decode` without verifying. Never accept a token issued for another audience.
- Never log tokens or the `Authorization` header.
- Brute-force protection for login is Auth0's job. Keep rate limiting (for example `express-rate-limit`) for our own public endpoints.
- **Web token storage is undecided.** The Auth0 SPA SDK manages tokens. Keeping them in memory (the SDK default) is the safer choice. Keeping refresh tokens in `localStorage` is a conscious trade-off, because any XSS can read them. Decide when login is built.

```ts
// ❌
const { sub } = jwt.decode(token) as JwtPayload;

// ✅
router.use(auth({ issuerBaseURL: config.auth0IssuerBaseUrl, audience: config.auth0Audience, tokenSigningAlg: 'RS256' }));
const sub = req.auth?.payload.sub;
```

- [ ] No password handling in services (no `bcrypt`, `argon2` or password columns)
- [ ] Access token verified on every protected route: signature, issuer, audience, expiry
- [ ] Token verification setup is identical in every service that has it (RS256 pinned, generic 401 body)
- [ ] No unverified `jwt.decode` used as identity
- [ ] No tokens or `Authorization` header in logs
- [ ] Rate limit on our own public endpoints

## 4. Authorization

**Broken access control is the top risk.** Every query for user-owned data (cart, orders, addresses) is filtered by the verified token's `sub`.

- **The user id comes only from the verified token's `sub`.** Never from a header, the body or the query string. The examples in this skill use `userId` for this value.

```ts
// ❌
const userId = req.header('X-User-Id') ?? req.body.userId;

// ✅
const userId = req.auth?.payload.sub;
if (!userId) throw new UnauthorizedError('Unauthorized');
const order = await Order.findOne({ where: { id: req.params.id, userId } });
if (!order) throw new NotFoundError('Order not found');
```

- Return 404, not 403, for other users' resources.
- **Admin-only actions** (managing the catalog) check the role through the user service (`GET /users/me`, forwarding the caller's token, via `src/clients/`). If the user service is unreachable or errors, deny the request. Customer endpoints don't call the user service.
  - Every admin check goes through one `requireAdmin` middleware in that service (`src/middleware/requireAdmin.ts`), not in `packages/shared`. Routes never read roles or call the user service themselves.
  - `requireAdmin` caches the role in memory by `sub` for 30 to 60 seconds and never caches a failure as an allow. A demoted admin keeps access for at most that long.
- Hiding UI in the web app (`loginRequired`, route permissions) isn't access control. The server always enforces.
- Service ports must not be published publicly.

- [ ] Every user-owned query filters by `sub`
- [ ] 404 for foreign resources
- [ ] User id read only from the verified token, never a header, body or query
- [ ] Admin actions check the role through the user service and fail closed
- [ ] Admin actions go through `requireAdmin`; role cache lasts at most a minute and never caches failures as allow
- [ ] Service ports not public

## 5. Payment and business-logic security

- The order total comes from Product service prices, never from client-sent prices or totals.
- Only the server creates the Stripe Checkout Session.
- Never log or store card data. Stripe Checkout keeps it off our servers.
- Decrement stock atomically so concurrent orders can't oversell.
- **Webhook:**
  - Verify `Stripe-Signature` against the raw body. The route must receive the raw body, not parsed JSON.
  - Idempotent: store processed event ids and ignore duplicates.
  - Mark an order `PAID` only from the verified webhook, never from the success redirect or a client call.

```ts
// ❌
app.use(express.json());
app.post('/webhooks/stripe', (req, res) => {
  const event = req.body;
});

// ✅
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  const event = stripe.webhooks.constructEvent(
    req.body,
    req.header('Stripe-Signature') ?? '',
    config.stripeWebhookSecret,
  );
});
```

The raw-body route must be registered before any global `express.json()`.

```ts
// ❌
const stock = product.stock - quantity;
await product.update({ stock });

// ✅
const [updated] = await Product.update(
  { stock: sequelize.literal(`stock - ${Number(quantity)}`) },
  { where: { id: productId, stock: { [Op.gte]: quantity } } },
);
if (updated === 0) throw new ConflictError('Out of stock');
```

- [ ] Price and total computed on the server
- [ ] Webhook verified against the raw body and idempotent
- [ ] `PAID` set only from the webhook
- [ ] Stock decremented atomically

## 6. Injection

- Sequelize parameterizes values. Raw queries use `replacements`.
- Never put user input into table or column names, `order` or `attributes` without an allowlist.
- Avoid `exec`. If unavoidable, use `execFile` with validated arguments. Never use `eval` or `new Function`.

```ts
// ❌
sequelize.query(`SELECT * FROM products WHERE name = '${name}'`);
Product.findAll({ order: [[req.query.sort as string, 'ASC']] });

// ✅
sequelize.query('SELECT * FROM products WHERE name = :name', { replacements: { name } });
const SORT_FIELDS = ['name', 'price', 'createdAt'] as const;
const sortField = SORT_FIELDS.find((field) => field === req.query.sort) ?? 'createdAt';
Product.findAll({ order: [[sortField, 'ASC']] });
```

- [ ] No string-built SQL
- [ ] Dynamic columns come from an allowlist

## 7. XSS and the frontend

- React escapes text by default.
- Never use `dangerouslySetInnerHTML` with API or user data. If HTML is truly needed, sanitize it with DOMPurify.
- Validate product image URLs and other links: allow only `https:`, never `javascript:`.
- Anything prefixed `VITE_` is shipped to the browser. It is public and never a secret.
- Planned: CSP and other security headers at the gateway (for example `helmet` on services, NGINX headers at the gateway).

```tsx
// ❌
<div dangerouslySetInnerHTML={{ __html: product.description }} />
<a href={product.supplierUrl}>Supplier</a>

// ✅
<Typography>{product.description}</Typography>
<a href={isHttpsUrl(product.supplierUrl) ? product.supplierUrl : undefined}>Supplier</a>
```

- [ ] No `dangerouslySetInnerHTML` with API data
- [ ] Links and image URLs restricted to `https:`
- [ ] No secrets in `VITE_` variables

## 8. Error handling

- The Express 5 error middleware returns generic messages. It never sends `err.message` from unexpected errors, stack traces or SQL details.
- Log the full error internally, without personal data.

```ts
// ❌
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ message: err.message, stack: err.stack });
});

// ✅
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) return res.status(err.status).json({ message: err.message });
  logger.error({ err }, 'unhandled error');
  return res.status(500).json({ message: 'Internal server error' });
});
```

- [ ] Unexpected errors return a generic 500
- [ ] No stack traces or SQL in responses

## 9. Secrets

- Never hardcode keys. Read them from environment variables and validate them at startup in `config.ts`.
- `.env` is never committed. Only `.env.example`, with placeholders.
- Use `sk_test_` keys locally. If a real key is ever committed, rotate it immediately; deleting the commit is not enough.

```ts
// ❌
const stripe = new Stripe('sk_test_abc123');

// ✅
const stripe = new Stripe(config.stripeSecretKey);
```

- [ ] No literal keys in code or examples
- [ ] Config fails fast on missing variables

## 10. SSRF and outbound calls

- Service base URLs come from config, never from user input.
- Never fetch a URL supplied by a client.

```ts
// ❌
const res = await fetch(req.body.imageUrl);

// ✅
const res = await fetch(`${config.productServiceUrl}/products/${productId}`);
```

## 11. Dependencies

- Run `npm audit` regularly.
- Keep `package-lock.json` committed.
- Review a new package (maintenance, downloads, install scripts) before adding it.

## 12. Transport (planned, for deployment)

- HTTPS only, TLS 1.2 or newer, HSTS at the gateway.
- Cookies, if used: `Secure`, `HttpOnly`, `SameSite`.
- Production secrets in the hosting provider's secret store, not in the repo or image.

## 13. OWASP Top 10 mapping

| Risk | How this project addresses it |
|---|---|
| A01 Broken access control | Queries scoped by the token's `sub`, admin role checked through the user service (fails closed), 404 for foreign resources |
| A02 Cryptographic failures | Passwords never reach our services (Auth0, planned); no token-signing secrets, services only verify with Auth0's public keys; HTTPS and HSTS (planned) |
| A03 Injection | Sequelize parameterization, `replacements`, allowlists, input validation |
| A04 Insecure design | Server-side pricing, webhook-only `PAID`, atomic stock updates |
| A05 Security misconfiguration | Validated `config.ts`, no public service ports (planned), security headers (planned) |
| A06 Vulnerable components | `npm audit`, committed lockfile, reviewed new packages |
| A07 Authentication failures | Login, including brute-force protection, handled by Auth0 (planned); services verify every access token |
| A08 Integrity failures | Stripe signature verification, idempotent webhook, validated inter-service responses |
| A09 Logging failures | Ids-only logs, no personal data, central logger (planned) |
| A10 SSRF | Config-only base URLs, no client-supplied fetch targets |

## 14. Quick review questions

Any "yes" means stop and fix before committing:

- Is personal data or a secret logged or leaked in an error?
- Is there a hardcoded secret?
- Is any query on user-owned data not scoped to the token's `sub`, or is the user id read from anything else?
- Is a client-supplied price or total trusted?
- Is a webhook handled without signature verification?
- Is any input unvalidated?

## 15. Common e-commerce vulnerabilities

**IDOR on `GET /orders/:id`**

```ts
// ❌
const order = await Order.findByPk(req.params.id);
res.json(order);

// ✅
const order = await Order.findOne({ where: { id: req.params.id, userId } });
if (!order) throw new NotFoundError('Order not found');
res.json(order);
```

Here `userId` is the verified token's `sub` (section 4).

**Price tampering in checkout**

```ts
// ❌
const total = req.body.total;

// ✅
const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
```

Here `items` carry prices fetched from the Product service, not from the request.

**Unverified webhook**

```ts
// ❌
if (req.body.type === 'checkout.session.completed') await markPaid(req.body.data.object.id);

// ✅
const event = stripe.webhooks.constructEvent(req.body, signature, config.stripeWebhookSecret);
if (event.type === 'checkout.session.completed') await markPaidOnce(event);
```

**Verbose error**

```ts
// ❌
res.status(500).json({ error: err.message, sql: err.sql });

// ✅
res.status(500).json({ message: 'Internal server error' });
```
