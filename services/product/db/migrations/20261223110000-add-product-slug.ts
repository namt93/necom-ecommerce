import { QueryTypes } from 'sequelize';
import type { MigrationContext } from './steps/index.js';

const slugify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const MAX_BASE_LENGTH = 200;
const FALLBACK_SLUG = 'product';
const FIRST_SUFFIX = 2;

export async function up({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query('ALTER TABLE products ADD COLUMN slug varchar(255)', { transaction });

  const products = await sequelize.query<{ id: string; name: string }>(
    'SELECT id, name FROM products ORDER BY created_at, id',
    { type: QueryTypes.SELECT, transaction }
  );
  const used = new Set<string>();
  for (const { id, name } of products) {
    const base = slugify(name).slice(0, MAX_BASE_LENGTH).replace(/-+$/, '') || FALLBACK_SLUG;
    let slug = base;
    for (let suffix = FIRST_SUFFIX; used.has(slug); suffix += 1) {
      slug = `${base}-${suffix}`;
    }
    used.add(slug);
    await sequelize.query('UPDATE products SET slug = :slug WHERE id = :id', {
      replacements: { slug, id },
      transaction,
    });
  }

  await sequelize.query(
    `ALTER TABLE products
      ALTER COLUMN slug SET NOT NULL,
      ADD CONSTRAINT products_slug_key UNIQUE (slug),
      ADD CONSTRAINT products_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')`,
    { transaction }
  );
}

export async function down({ sequelize, transaction }: MigrationContext): Promise<void> {
  await sequelize.query(
    `ALTER TABLE products
      DROP CONSTRAINT products_slug_check,
      DROP CONSTRAINT products_slug_key,
      DROP COLUMN slug`,
    { transaction }
  );
}
