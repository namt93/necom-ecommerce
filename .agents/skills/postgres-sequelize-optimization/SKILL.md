---
name: postgres-sequelize-optimization
description: PostgreSQL + Sequelize v6 patterns for this repo's user, product and order services. Use when writing or reviewing Sequelize code in `*.repository.ts`, models, associations, migrations or indexes, especially for N+1 queries (database and cross-service), includes, pagination, transactions, atomic stock updates, Stripe webhook idempotency and money columns.
---

# PostgreSQL + Sequelize optimization

- Each service (`user`, `product`, `order`) has its own PostgreSQL database and Sequelize connection. Never query another service's database; get that data over REST through `src/clients/`.
- Database access lives only in `src/modules/<feature>/<feature>.repository.ts`. Migrations live in the service's own `migrations/` folder.
- Models use camelCase attributes with `underscored: true`, so columns are snake_case (`categoryId` → `category_id`).

Typed model shape used in the examples:

```ts
import { CreationOptional, ForeignKey, InferAttributes, InferCreationAttributes, Model, NonAttribute } from 'sequelize';

export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare price: number;
  declare stock: number;
  declare categoryId: ForeignKey<Category['id']>;
  declare createdAt: CreationOptional<Date>;
  declare images?: NonAttribute<ProductImage[]>;
  declare category?: NonAttribute<Category>;
}
Product.hasMany(ProductImage, { as: 'images', foreignKey: 'productId' });
Product.belongsTo(Category, { as: 'category', foreignKey: 'categoryId' });
```

## 1. Critical rule: prevent N+1 queries

Never run a query inside a loop over rows you already loaded.

```ts
// ❌
const products = await Product.findAll({ where: { categoryId } });
for (const product of products) product.images = await ProductImage.findAll({ where: { productId: product.id } });

// ✅
const products = await Product.findAll({
  where: { categoryId },
  include: [{ model: ProductImage, as: 'images', attributes: ['id', 'url', 'productId'] }],
});
```

The same problem exists across services: never call another service once per item. Batch the call (here `productClient.getByIds` calls `GET /products?ids=...`). The product service then answers it with one query: `Product.findAll({ where: { id: { [Op.in]: ids } } })`.

```ts
// ❌
for (const item of cart.items) await productClient.getById(item.productId);

// ✅
const products = await productClient.getByIds(cart.items.map((item) => item.productId));
```

## 2. Core patterns

### Single include

Load a product with its images in one query, as in the ✅ example in section 1. `findByPk(id, { include: [...] })` takes the same `include`.

### Nested include and `required`

- `required: true` makes an INNER JOIN: parent rows without a match are dropped.
- `required: false` makes a LEFT JOIN: parents are kept and the association is `null` or `[]`.
- Adding a `where` to an include turns on `required: true` by default. Set `required: false` explicitly if you still want every parent.
- Nest at most 2–3 levels. Deeper than that, use a second query.

```ts
await Category.findAll({
  attributes: ['id', 'name'],
  include: [{
    model: Product, as: 'products', required: true, attributes: ['id', 'name', 'price', 'categoryId'],
    include: [{ model: ProductImage, as: 'images', required: false, attributes: ['id', 'url', 'productId'] }],
  }],
});
```

### Select only the columns you need

```ts
// ❌
await Product.findAll({ include: [{ model: Category, as: 'category' }] });

// ✅
await Product.findAll({
  attributes: ['id', 'name', 'price'],
  include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
});
```

### `separate: true` for several hasMany includes

Joining two hasMany associations in one query multiplies the rows (items × payments). `separate: true` loads each hasMany association with its own `IN` query. Keep the foreign key in `attributes` so Sequelize can match child rows to their parents.

```ts
await Order.findByPk(orderId, {
  include: [
    { model: OrderItem, as: 'items', separate: true, attributes: ['id', 'orderId', 'productName', 'unitPrice', 'quantity'] },
    { model: Payment, as: 'payments', separate: true, attributes: ['id', 'orderId', 'status', 'amount'] },
  ],
});
```

### `raw: true` + `nest: true` for read-only queries

- These options skip building model instances, and `nest: true` turns `category.name` into `{ category: { name } }`.
- Use them only with no includes, or with belongsTo/hasOne includes. With a hasMany include, you get one duplicated parent row per child.
- The TypeScript return type still says model instances, so type the plain result at the repository boundary.

```ts
type ProductListRow = { id: number; name: string; price: number; category: { name: string } };
const rows = (await Product.findAll({
  attributes: ['id', 'name', 'price'],
  include: [{ model: Category, as: 'category', attributes: ['name'] }],
  raw: true,
  nest: true,
})) as unknown as ProductListRow[];
```

### Pagination

- Always use a stable `order` with a unique tiebreaker (`id`), and cap `limit` in the request schema.
- `distinct: true` makes `count` count parents, not joined rows.
- Load hasMany associations with `separate: true` so `limit` applies to parent rows only.
- Use `subQuery: false` only when you filter on an included column (`'$category.name$'`) and no hasMany join remains. With a hasMany join, `subQuery: false` applies `LIMIT` to the joined rows and returns too few parents.

```ts
const { rows, count } = await Product.findAndCountAll({
  where: { categoryId },
  attributes: ['id', 'name', 'price', 'createdAt'],
  include: [{ model: ProductImage, as: 'images', separate: true, attributes: ['id', 'url', 'productId'] }],
  order: [['createdAt', 'DESC'], ['id', 'DESC']],
  limit: pageSize,
  offset: (page - 1) * pageSize,
  distinct: true,
});
```

### `bulkCreate` instead of inserting in a loop

```ts
// ❌
for (const item of items) await OrderItem.create(item, { transaction });

// ✅
await OrderItem.bulkCreate(items, { transaction });
```

### Transactions

- Use a managed transaction: `sequelize.transaction(async (transaction) => ...)` commits when the callback resolves and rolls back when it throws.
- Pass `transaction` to every query inside it. A query without it runs outside the transaction.
- Keep transactions short. Never make HTTP calls (other services, Stripe) inside one, because they hold locks while you wait on the network.

```ts
// ❌
await sequelize.transaction(async (transaction) => {
  const order = await Order.create(input, { transaction });
  await stripe.checkout.sessions.create(params);
});

// ✅
const order = await sequelize.transaction(async (transaction) => {
  const created = await Order.create(input, { transaction });
  await OrderItem.bulkCreate(items.map((item) => ({ ...item, orderId: created.id })), { transaction });
  return created;
});
const session = await stripe.checkout.sessions.create(params);
```

## 3. Ecommerce patterns

### Atomic stock decrement (prevents overselling)

Decrement only when enough stock is left, then check the affected-row count. A count of 0 means out of stock.

```ts
// ❌
const product = await Product.findByPk(id, { transaction });
product.stock -= quantity;
await product.save({ transaction });

// ✅
const [affected] = await Product.update(
  { stock: literal(`stock - ${quantity}`) },
  { where: { id, stock: { [Op.gte]: quantity } }, transaction },
);
if (affected === 0) throw new OutOfStockError(id);
```

- `literal` is imported from `sequelize`. `quantity` is interpolated into SQL, so it must already be validated as a positive integer by the request schema.
- To reserve several items, run all the updates in one transaction, sorted by product id so that concurrent orders take locks in the same order and don't deadlock. If any update affects 0 rows, throw so the whole reservation rolls back.

### Transactions can't span services

Creating the order is one transaction inside the order service. Reserving stock is a separate call to the product service. If a later step fails, make a compensating call that puts the stock back.

```ts
await productClient.reserveStock(items);
try {
  return await orderRepository.createPendingOrder(input);
} catch (err) {
  await productClient.releaseStock(items);
  throw err;
}
```

### Idempotent Stripe webhooks

- Put a unique constraint on `processed_stripe_events.event_id`.
- In one transaction, insert the event id and update the order and the payment.
- A duplicate event fails on the insert, and the transaction rolls back. Catch `UniqueConstraintError` (from `sequelize`) **outside** the transaction and skip the event. PostgreSQL aborts a transaction after any error, so you can't catch the error and carry on inside it.

```ts
try {
  await sequelize.transaction(async (transaction) => {
    await ProcessedStripeEvent.create({ eventId: event.id }, { transaction });
    await Order.update({ status: 'PAID' }, { where: { id: orderId, status: 'PENDING' }, transaction });
    await Payment.update({ status: 'SUCCEEDED' }, { where: { orderId }, transaction });
  });
} catch (err) {
  if (err instanceof UniqueConstraintError) return;
  throw err;
}
```

### Money

- The currency is VND, which has no minor unit. Store amounts as whole dong in `DataTypes.INTEGER`: `price`, `unitPrice`, `total`. There is no ×100 or ÷100 anywhere. Never use `FLOAT`/`DOUBLE`.
- `INTEGER` holds up to about 2.1 billion VND. Use `BIGINT` only if values can exceed that. Postgres returns BIGINT as a string, so convert it explicitly.
- Stripe treats VND as a zero-decimal currency, so pass the amount as is (`unit_amount: 150000`).
- `OrderItem` stores `productName` and `unitPrice` as they were at purchase time. Never join back to the current product price for past orders.

## 4. Index strategy

- Index the columns used in `WHERE`, `JOIN` and `ORDER BY`. PostgreSQL does **not** index foreign keys automatically, so add an index for every foreign key.
- Use unique indexes for business keys (`users.email`, `processed_stripe_events.event_id`).
- In a composite index, column order matters. Put equality columns first and range/sort columns last: `(user_id, created_at)` serves `WHERE user_id = ? ORDER BY created_at DESC`, but not `WHERE created_at > ?` on its own.
- Use a partial index when queries only touch a small subset of rows (such as open orders).

```ts
import { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.addIndex('order_items', ['order_id']);
  await queryInterface.addIndex('orders', ['user_id', 'created_at'], { name: 'orders_user_id_created_at' });
  await queryInterface.addIndex('orders', ['created_at'], { name: 'orders_pending_created_at', where: { status: 'PENDING' } });
  await queryInterface.addIndex('products', ['category_id']);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.removeIndex('products', ['category_id']);
  await queryInterface.removeIndex('orders', 'orders_pending_created_at');
  await queryInterface.removeIndex('orders', 'orders_user_id_created_at');
  await queryInterface.removeIndex('order_items', ['order_id']);
}
```

Adapt the `up`/`down` wrapper to the service's migration tool once one is chosen. The `queryInterface` calls stay the same.

## 5. Query analysis with EXPLAIN

Get the SQL Sequelize generates by passing `logging: console.log` on a single query, locally only. Don't commit it. Then run:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, price FROM products
WHERE category_id = 42 ORDER BY created_at DESC, id DESC LIMIT 20;
```

Look for:
- `Seq Scan` on a large table: a missing or unusable index.
- A high `Rows Removed by Filter`: the index doesn't match the `WHERE`.
- A `Nested Loop` with a large `loops=` count and high total time: a missing join index or a bad row estimate.
- `Sort` with `external merge`: the sort spilled to disk. Use an index that matches `ORDER BY`.
- `ANALYZE` really executes the query, so wrap `UPDATE`/`DELETE` in `BEGIN; ... ROLLBACK;`.
- Run it against your local database only. Never log or share query results that contain customer data.

## 6. Common pitfalls

| Pitfall | Fix |
|---|---|
| Query inside a loop | `include`, or one `findAll` with `Op.in` |
| One HTTP call per cart item | Batch endpoint (`GET /products?ids=...`) |
| Read stock, subtract in JS, save | Conditional `update` with `stock >= qty`, check affected rows |
| `count` inflated by includes | `distinct: true` |
| Several hasMany includes, or `subQuery: false` with a hasMany include and `limit` | `separate: true` on the hasMany includes |
| `raw: true` with a hasMany include | Drop `raw`, or load children with a separate query |
| `SELECT *` by default | `attributes` on the model and on every include |
| Query in a transaction without `transaction` | Pass `{ transaction }` to every call |
| HTTP or Stripe call inside a transaction | Do it before or after the transaction |
| Catching `UniqueConstraintError` inside the transaction | Catch it outside; Postgres aborts the transaction |
| `offset` without a stable `order` | Order by a column plus `id` |
| `FLOAT` for money | `INTEGER` whole VND |
| Foreign key without an index | `queryInterface.addIndex` in a migration |

## 7. Checklist before committing repository code

- [ ] Database access lives only in `*.repository.ts`, against this service's own database.
- [ ] No queries or HTTP calls inside loops. Cross-service lookups are batched through `src/clients/`.
- [ ] `attributes` are set on the main query and every include, and `required` is explicit wherever an include has a `where`.
- [ ] Multiple hasMany includes use `separate: true`, with the foreign key in `attributes`.
- [ ] Paginated queries use `findAndCountAll` with a stable `order`, `distinct: true` and a capped `limit`.
- [ ] Writes that belong together share one short transaction, every call gets `{ transaction }`, and no HTTP or Stripe call happens inside it.
- [ ] Stock changes are conditional updates with an affected-row check.
- [ ] Stripe webhook handling inserts the event id in the same transaction as the order and payment updates.
- [ ] Money is stored as whole VND in integer columns, and order items snapshot name and price.
- [ ] New `WHERE`/`JOIN`/`ORDER BY` columns and foreign keys have indexes in a migration.
- [ ] No `any`. Model attributes are typed with `InferAttributes`/`InferCreationAttributes`, and relative imports end in `.js`.
