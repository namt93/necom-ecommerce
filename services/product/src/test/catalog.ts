import { randomUUID } from 'node:crypto';
import { QueryTypes } from 'sequelize';
import { sequelize } from '../db.js';

const TABLES = [
  'categories',
  'products',
  'product_variants',
  'product_images',
  'option_types',
  'option_values',
  'variant_option_values',
];

type QueryableConnection = { query: (sql: string) => Promise<unknown> };

type IdRow = { id: string | number };

const insert = async (sql: string, replacements: Record<string, unknown>): Promise<IdRow> => {
  const [row] = await sequelize.query<IdRow>(sql, {
    type: QueryTypes.SELECT,
    replacements,
  });
  if (!row) throw new Error('Insert returned no row');
  return row;
};

export function setupCatalogSchema(): void {
  const schema = `e2e_${randomUUID().replaceAll('-', '')}`;
  const hookName = `search-path-${schema}`;

  beforeAll(async () => {
    sequelize.addHook('afterConnect', hookName, async (connection: unknown): Promise<void> => {
      await (connection as QueryableConnection).query(`SET search_path TO ${schema}`);
    });
    await sequelize.query(`CREATE SCHEMA ${schema}`);
    for (const table of TABLES) {
      await sequelize.query(`CREATE TABLE ${schema}.${table} (LIKE public.${table} INCLUDING ALL)`);
    }
  });

  beforeEach(async () => {
    await sequelize.query(
      `TRUNCATE ${TABLES.map((table) => `${schema}.${table}`).join(', ')} RESTART IDENTITY CASCADE`
    );
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await sequelize.query(`DROP SCHEMA ${schema} CASCADE`);
    sequelize.removeHook('afterConnect', hookName);
    await sequelize.close();
  });
}

export async function createCategory(
  input: { name?: string; slug?: string } = {}
): Promise<string> {
  const slug = input.slug ?? `category-${randomUUID()}`;
  const row = await insert(
    'INSERT INTO categories (name, slug) VALUES (:name, :slug) RETURNING id',
    { name: input.name ?? slug, slug }
  );
  return String(row.id);
}

export async function createProduct(input: {
  categoryId: string;
  name: string;
  slug?: string;
  isActive?: boolean;
  createdAt?: Date;
}): Promise<string> {
  const row = await insert(
    `INSERT INTO products (category_id, name, slug, is_active, created_at)
    VALUES (:categoryId, :name, :slug, :isActive, COALESCE(:createdAt, now()))
    RETURNING id`,
    {
      categoryId: input.categoryId,
      name: input.name,
      slug: input.slug ?? `product-${randomUUID()}`,
      isActive: input.isActive ?? true,
      createdAt: input.createdAt ?? null,
    }
  );
  return String(row.id);
}

export async function createOptionValue(
  typeName: string,
  value: string,
  hexCode: string | null = null
): Promise<number> {
  const type = await insert(
    `INSERT INTO option_types (name) VALUES (:typeName)
    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
    RETURNING id`,
    { typeName }
  );
  const row = await insert(
    `INSERT INTO option_values (option_type_id, value, hex_code) VALUES (:typeId, :value, :hexCode)
    ON CONFLICT (option_type_id, value) DO UPDATE SET value = EXCLUDED.value
    RETURNING id`,
    { typeId: type.id, value, hexCode }
  );
  return Number(row.id);
}

export async function createVariant(input: {
  productId: string;
  price: number;
  salePrice?: number | null;
  stock?: number;
  optionValueIds?: number[];
}): Promise<string> {
  const row = await insert(
    `INSERT INTO product_variants (product_id, sku, name, price, sale_price, stock)
    VALUES (:productId, :sku, :sku, :price, :salePrice, :stock)
    RETURNING id`,
    {
      productId: input.productId,
      sku: `sku-${randomUUID()}`,
      price: input.price,
      salePrice: input.salePrice ?? null,
      stock: input.stock ?? 5,
    }
  );
  const variantId = String(row.id);
  for (const optionValueId of input.optionValueIds ?? []) {
    await sequelize.query(
      `INSERT INTO variant_option_values (product_variant_id, option_type_id, option_value_id)
      SELECT :variantId, option_type_id, id FROM option_values WHERE id = :optionValueId`,
      { replacements: { variantId, optionValueId } }
    );
  }
  return variantId;
}

export async function createImage(input: {
  productId: string;
  path: string;
  position?: number;
  optionValueId?: number;
}): Promise<void> {
  await sequelize.query(
    'INSERT INTO product_images (product_id, path, position, option_value_id) VALUES (:productId, :path, :position, :optionValueId)',
    {
      replacements: {
        productId: input.productId,
        path: input.path,
        position: input.position ?? 0,
        optionValueId: input.optionValueId ?? null,
      },
    }
  );
}
