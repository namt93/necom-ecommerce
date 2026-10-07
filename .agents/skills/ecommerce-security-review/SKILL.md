---
name: ecommerce-security-review
description: Security review checklist for this e-commerce app, based on the OWASP Top 10. Use when reviewing changes or implementing auth, login and registration; authorization on user-owned data (cart, orders, addresses); checkout and Stripe payments or webhooks; request validation, error handling, logging and secrets; or frontend code that renders user or API data.
---

# E-commerce security review

- Services: `user`, `product`, `order` (Express 5 + TypeScript, ESM). Each has its own PostgreSQL database via Sequelize.
- Planned gateway: NGINX, the only public entry point. It validates the JWT and forwards the user id in `X-User-Id`.
- Several choices aren't made yet (validation library, logger, web token storage). Check each service's `package.json` and match what is installed. Where nothing is decided, follow the rule without assuming a library.
- Code examples carry no comments except the ❌/✅ labels.

## 1. Personal data

- **Customer personal data:** name, email, phone, shipping and billing address, IP address, order history.
- **Secrets:** passwords, password hashes, JWTs, Stripe keys, webhook secrets.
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

- Hash passwords with bcrypt or argon2. Never return the hash from an API.
- JWTs: short expiry, secret from the environment, always verify signature and expiry.
- Login returns the same error for "unknown email" and "wrong password".
- Rate-limit login and register (for example `express-rate-limit`).
- **Web token storage is undecided.** Trade-off: `localStorage` is readable by any XSS; `httpOnly` + `secure` + `sameSite` cookies are not readable by scripts but need CSRF protection. Whichever is chosen must be done fully.

```ts
// ❌
if (!user) return res.status(404).json({ message: 'Email not found' });
if (!match) return res.status(401).json({ message: 'Wrong password' });

// ✅
if (!user || !(await verifyPassword(password, user.passwordHash))) {
  throw new UnauthorizedError('Invalid email or password');
}
```

```ts
// ❌
jwt.decode(token);

// ✅
jwt.verify(token, config.jwtSecret);
```

- [ ] Passwords hashed; hash never in a response
- [ ] Same login error for both failures
- [ ] JWT verified, with expiry
- [ ] Rate limit on login and register

## 4. Authorization

**Broken access control is the top risk.** Every query for user-owned data (cart, orders, addresses) is filtered by the authenticated user id.

```ts
// ❌
const order = await Order.findByPk(req.params.id);

// ✅
const order = await Order.findOne({ where: { id: req.params.id, userId } });
if (!order) throw new NotFoundError('Order not found');
```

- Return 404, not 403, for other users' resources.
- Admin-only actions (create, update or delete products) need a role check.
- **Trusting `X-User-Id`:**
  - Services trust it only because they are reachable only through the gateway.
  - The gateway must strip any client-sent `X-User-Id` before setting its own.
  - Service ports must not be published publicly.

```ts
// ❌
const userId = req.body.userId;

// ✅
const userId = Number(req.header('X-User-Id'));
```

- [ ] Every user-owned query includes the user id
- [ ] 404 for foreign resources
- [ ] Role check on admin actions
- [ ] Gateway strips and sets `X-User-Id`; service ports not public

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
const SORT_FIELDS = ['name', 'priceCents', 'createdAt'] as const;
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
| A01 Broken access control | User-scoped queries, 404 for foreign resources, role checks, gateway-only service access (planned) |
| A02 Cryptographic failures | Hashed passwords, JWT secret from env, HTTPS and HSTS (planned) |
| A03 Injection | Sequelize parameterization, `replacements`, allowlists, input validation |
| A04 Insecure design | Server-side pricing, webhook-only `PAID`, atomic stock updates |
| A05 Security misconfiguration | Validated `config.ts`, no public service ports (planned), security headers (planned) |
| A06 Vulnerable components | `npm audit`, committed lockfile, reviewed new packages |
| A07 Authentication failures | Uniform login error, short-lived JWTs, rate limiting |
| A08 Integrity failures | Stripe signature verification, idempotent webhook, validated inter-service responses |
| A09 Logging failures | Ids-only logs, no personal data, central logger (planned) |
| A10 SSRF | Config-only base URLs, no client-supplied fetch targets |

## 14. Quick review questions

Any "yes" means stop and fix before committing:

- Is personal data or a secret logged or leaked in an error?
- Is there a hardcoded secret?
- Is any query on user-owned data not scoped to the user?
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

**Price tampering in checkout**

```ts
// ❌
const total = req.body.total;

// ✅
const total = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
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
