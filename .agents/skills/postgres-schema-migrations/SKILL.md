---
name: postgres-schema-migrations
description: PostgreSQL schema design and migrations (DDL) for this repo's user, product and order services. Use when writing or reviewing the baseline SQL file or a migration in `services/<name>/db/migrations/`, or when naming tables, columns, foreign keys and indexes, choosing column types, designing money, stock and option columns, constraints and index strategy. For query code in `*.repository.ts` (N+1, includes, pagination, transactions, stock updates) use `postgres-sequelize-optimization` instead.
---

# PostgreSQL schema and migrations

- Each service has its own database, `db/` folder and migrations. Nothing is shared between services, and a service never references another service's tables. Reference another service's data by id over REST.
- Layout, scripts and the umzug runner are described in `AGENTS.md` ("Service folder layout" and "Database migrations"). This skill covers how to write what goes in those files.
- The product service's `db/migrations/files/db_schema_*.sql` is the reference example.

## 1. Baseline and migrations

**Baseline** (`files/db_schema_<YYYYMMDD>.sql`)
- Plain SQL with plain `CREATE TABLE` statements. No `IF NOT EXISTS`, so a second run fails loudly. No `BEGIN` or `COMMIT`: the runner applies the file in one transaction.
- It is loaded only into an empty database. It is frozen once applied: never edit it. Every later change is a new migration.

**Migrations** (`<YYYYMMDDHHmmss>-<name>.ts`)
- Each migration runs in its own transaction and exports `up` and `down`, both typed with `MigrationContext` (`{ sequelize, transaction }`). Pass `transaction` to every call, or the query runs outside it.
- `down` must undo `up` exactly. `db:migrate:undo` reverts only the last migration.
- Use `sequelize.getQueryInterface()` for `addColumn`, `addIndex` and similar, and `sequelize.query(sql, { transaction })` for raw SQL.

```ts
import type { MigrationContext } from './steps/index.js';

export async function up({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize
    .getQueryInterface()
    .addIndex('products', ['category_id', 'created_at', 'id'], {
      name: 'products_category_id_created_at_id_idx',
      transaction,
    });
}

export async function down({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize
    .getQueryInterface()
    .removeIndex('products', 'products_category_id_created_at_id_idx', { transaction });
}
```

- Test every migration: `db:migrate`, check the result with `psql`, `db:migrate:undo`, check it is gone. To reset a local database, use `docker compose down -v`.

## 2. Naming

- Tables: plural snake_case (`product_variants`). Columns: snake_case. Booleans start with `is_` (`is_active`). Timestamps are `created_at` and `updated_at`.
- **Foreign key columns** are the singular referenced table plus the referenced column: `product_variant_id uuid NOT NULL REFERENCES product_variants (id)`, `category_id` for `categories (id)`. Never shorten it (`variant_id`). The model attribute is camelCase (`productVariantId`).
- Give indexes explicit names: `<table>_<columns>_idx` (`products_category_id_idx`). Name table-level constraints too (`product_variants_sale_price_check`).

## 3. Types

- **Primary keys:** business tables use `uuid PRIMARY KEY DEFAULT gen_random_uuid()`. Small lookup tables that rarely change (`option_types`, `option_values`) use `integer GENERATED ALWAYS AS IDENTITY`. Never insert ids into identity columns, and never use `serial`.
- **Timestamps:** `timestamptz NOT NULL DEFAULT now()`.
- **Text:** `varchar(n)` for names, slugs and SKUs, `text` for long content and paths.
- **Money:** the currency is VND, which has no minor unit. Store amounts as whole dong in an `integer` column named plainly (`price`, `sale_price`, `unit_price`, `total`) with `CHECK (price >= 0)`. There is no ×100 or ÷100 anywhere. Never use `FLOAT`, `DOUBLE` or the `money` type.
  - `integer` holds up to about 2.1 billion VND. Use `bigint` only if values can exceed that. Postgres returns `bigint` as a string, so convert it explicitly.
  - Stripe treats VND as a zero-decimal currency, so pass the amount as is (`unit_amount: 150000`).
  - Order items store the product name and unit price as they were at purchase time, so past orders never depend on the current price.
- **Stock:** `integer NOT NULL DEFAULT 0 CHECK (stock >= 0)`, on `product_variants`. The check is the safety net behind the conditional update that prevents overselling.

## 4. Constraints

- Columns are `NOT NULL` unless null has a meaning (`description`, `sale_price`).
- Use `CHECK` for ranges, and `UNIQUE` for business keys (`sku`, `slug`, `users.email`, `processed_stripe_events.event_id`).
- A check that compares columns goes at table level, and must allow NULL when the column is optional:

```sql
CONSTRAINT product_variants_sale_price_check
  CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price < price))
```

- `ON DELETE CASCADE` for rows that belong to a parent (`product_variants` and `product_images` under `products`). Leave the default (reject) for references to shared data (`products.category_id`, `option_values.option_type_id`).
- To guarantee a child value belongs to a given parent type, make a composite foreign key. `option_values` has `UNIQUE (option_type_id, id)`, and `variant_option_values` references it with `FOREIGN KEY (option_type_id, option_value_id)`, so a Color value can never be stored under Size. A `PRIMARY KEY (product_variant_id, option_type_id)` limits a variant to one value per type.
- Rules that span several rows can't be expressed as a constraint, for example "every variant of a product has a value for the same option types" or "no two variants have the same combination". Validate those in the API, and write the rule down in the module that enforces it.

## 5. Indexes

- Index the columns used in `WHERE`, `JOIN` and `ORDER BY`. PostgreSQL does **not** index foreign keys automatically, so add an index for every foreign key, unless a primary key or unique constraint already starts with that column.
- Use unique indexes for business keys.
- In a composite index, column order matters. Put equality columns first and range or sort columns last: `(category_id, created_at, id)` serves `WHERE category_id = ? ORDER BY created_at DESC, id DESC`, but not `WHERE created_at > ?` on its own.
- Use a partial index when queries only touch a small subset of rows (such as open orders).
- In the baseline, write plain `CREATE INDEX products_category_id_idx ON products (category_id);`. In a later migration, use `addIndex` as shown in section 1.
- Check a new index with `EXPLAIN (ANALYZE, BUFFERS)` against the local database. The EXPLAIN checklist is in `postgres-sequelize-optimization`.

## 6. Pitfalls

| Pitfall | Fix |
|---|---|
| Editing the baseline after it was applied | Add a new migration |
| Migration query without `{ transaction }` | Pass it to every call |
| `down` that doesn't undo `up` | Reverse every step, in reverse order |
| Shortened foreign key name (`variant_id`) | Singular table name + referenced column |
| `FLOAT` or `money` type for amounts | `integer` whole VND |
| Foreign key without an index | `CREATE INDEX` or `addIndex` |
| `CHECK (sale_price < price)` meant to allow NULL | Say it explicitly: `sale_price IS NULL OR ...` |
| Inserting ids into an identity column | Let the database generate them |
| Rule across several rows left to chance | Validate in the API |

## 7. Checklist before committing a schema change

- [ ] Baseline changes only happen before it is applied. Otherwise a new migration with `up` and `down`.
- [ ] Every query inside a migration gets `{ transaction }`.
- [ ] `db:migrate` and `db:migrate:undo` were run against the local database and the result checked with `psql`.
- [ ] Tables are plural snake_case, and foreign keys follow the singular table + column rule.
- [ ] Every foreign key has an index, and indexes and constraints have explicit names.
- [ ] Money columns are whole-VND `integer` with `CHECK (... >= 0)`, and stock has `CHECK (stock >= 0)`.
- [ ] Timestamps are `timestamptz`, and keys follow the uuid or identity rule above.
- [ ] Multi-row rules the database can't enforce are validated in the API.
