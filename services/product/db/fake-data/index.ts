import { QueryTypes, type Transaction } from 'sequelize';
import { sequelize } from '../../src/db.js';
import { Category } from '../../src/models/category.model.js';
import { Product } from '../../src/models/product.model.js';
import { ProductImage } from '../../src/models/product-image.model.js';
import { ProductVariant } from '../../src/models/product-variant.model.js';
import { SeedFailure } from './seed-error.js';
import { Seeder, optionValueKey, productKey, type SeededVariant } from './seeder.js';

type OptionIds = {
  optionTypeIds: Map<string, number>;
  optionValueIds: Map<string, number>;
};

const REQUIRED_TABLES = [
  'categories',
  'products',
  'product_variants',
  'product_images',
  'option_types',
  'option_values',
  'variant_option_values',
];

const MISSING_TABLES_MESSAGE =
  'The product database has no schema yet. Run npm run db:migrate -w services/product first.';

const PRODUCTION_MESSAGE = 'Refusing to seed: NODE_ENV is production.';

const seeder = new Seeder();

const assertTablesExist = async (): Promise<void> => {
  const missing = await sequelize.query<{ name: string }>(
    "SELECT t AS name FROM unnest(ARRAY[:tables]::text[]) AS t WHERE to_regclass('public.' || t) IS NULL",
    { replacements: { tables: REQUIRED_TABLES }, type: QueryTypes.SELECT }
  );
  if (missing.length > 0) {
    throw new SeedFailure(MISSING_TABLES_MESSAGE);
  }
};

const seedCategories = async (transaction: Transaction): Promise<Map<string, string>> => {
  console.log('Seeding [categories]...');
  const rows = seeder.categoryRows();
  const existing = await Category.findAll({
    attributes: ['id', 'slug'],
    where: { slug: rows.map((row) => row.slug) },
    transaction,
  });
  const categoryIds = new Map(existing.map((category) => [category.slug, category.id]));

  const missing = rows.filter((row) => !categoryIds.has(row.slug));
  const created =
    missing.length > 0
      ? await Category.bulkCreate(missing, {
          fields: ['name', 'slug'],
          returning: true,
          transaction,
        })
      : [];
  created.forEach((category) => categoryIds.set(category.slug, category.id));

  console.log(`[categories] ${created.length} created, ${rows.length - missing.length} skipped`);
  return categoryIds;
};

const seedOptions = async (transaction: Transaction): Promise<OptionIds> => {
  console.log('Seeding [options]...');
  const typeNames = seeder.optionTypeNames();
  const existingTypes = await sequelize.query<{ id: number; name: string }>(
    'SELECT id, name FROM option_types WHERE name IN (:names)',
    {
      replacements: { names: typeNames },
      type: QueryTypes.SELECT,
      transaction,
    }
  );
  const optionTypeIds = new Map(existingTypes.map((type) => [type.name, type.id]));

  let typesCreated = 0;
  for (const name of typeNames) {
    if (optionTypeIds.has(name)) {
      continue;
    }
    const [created] = await sequelize.query<{ id: number }>(
      'INSERT INTO option_types (name) VALUES (:name) RETURNING id',
      { replacements: { name }, type: QueryTypes.SELECT, transaction }
    );
    optionTypeIds.set(name, created.id);
    typesCreated += 1;
  }

  const typeNameById = new Map([...optionTypeIds].map(([name, id]) => [id, name]));
  const existingValues = await sequelize.query<{
    id: number;
    optionTypeId: number;
    value: string;
  }>(
    'SELECT id, option_type_id AS "optionTypeId", value FROM option_values WHERE option_type_id IN (:typeIds)',
    {
      replacements: { typeIds: [...optionTypeIds.values()] },
      type: QueryTypes.SELECT,
      transaction,
    }
  );
  const optionValueIds = new Map<string, number>();
  for (const { id, optionTypeId, value } of existingValues) {
    const typeName = typeNameById.get(optionTypeId);
    if (typeName) {
      optionValueIds.set(optionValueKey(typeName, value), id);
    }
  }

  const valueRows = seeder.optionValueRows();
  let valuesCreated = 0;
  for (const { optionTypeName, value, hexCode } of valueRows) {
    const key = optionValueKey(optionTypeName, value);
    const existingId = optionValueIds.get(key);
    if (existingId !== undefined) {
      if (hexCode !== null) {
        await sequelize.query(
          'UPDATE option_values SET hex_code = :hexCode WHERE id = :id AND hex_code IS NULL',
          { replacements: { hexCode, id: existingId }, transaction }
        );
      }
      continue;
    }
    const [created] = await sequelize.query<{ id: number }>(
      'INSERT INTO option_values (option_type_id, value, hex_code) VALUES (:optionTypeId, :value, :hexCode) RETURNING id',
      {
        replacements: {
          optionTypeId: optionTypeIds.get(optionTypeName),
          value,
          hexCode,
        },
        type: QueryTypes.SELECT,
        transaction,
      }
    );
    optionValueIds.set(key, created.id);
    valuesCreated += 1;
  }

  console.log(
    `[options] types: ${typesCreated} created, ${typeNames.length - typesCreated} skipped; values: ${valuesCreated} created, ${valueRows.length - valuesCreated} skipped`
  );
  return { optionTypeIds, optionValueIds };
};

const seedProducts = async (
  transaction: Transaction,
  categoryIds: Map<string, string>,
  { optionTypeIds, optionValueIds }: OptionIds
): Promise<void> => {
  console.log('Seeding [products]...');
  const plans = seeder.productPlans(categoryIds);
  const existing = await Product.findAll({
    attributes: ['id', 'categoryId', 'name'],
    where: {
      categoryId: [...new Set(plans.map((plan) => plan.row.categoryId))],
    },
    transaction,
  });
  const existingKeys = new Set(
    existing.map((product) => productKey(product.categoryId, product.name))
  );

  const newPlans = plans.filter(
    (plan) => !existingKeys.has(productKey(plan.row.categoryId, plan.row.name))
  );
  const createdProducts =
    newPlans.length > 0
      ? await Product.bulkCreate(
          newPlans.map((plan) => plan.row),
          {
            fields: ['categoryId', 'name', 'slug', 'description', 'isActive'],
            returning: true,
            transaction,
          }
        )
      : [];

  const variantPlans = newPlans.flatMap((plan, index) =>
    seeder.variantPlans(plan, createdProducts[index].id)
  );
  const existingSkus = new Set(
    variantPlans.length > 0
      ? (
          await ProductVariant.findAll({
            attributes: ['sku'],
            where: { sku: variantPlans.map((variant) => variant.row.sku) },
            transaction,
          })
        ).map((variant) => variant.sku)
      : []
  );
  const newVariantPlans = variantPlans.filter((variant) => !existingSkus.has(variant.row.sku));
  const createdVariants =
    newVariantPlans.length > 0
      ? await ProductVariant.bulkCreate(
          newVariantPlans.map((variant) => variant.row),
          {
            fields: ['productId', 'sku', 'name', 'price', 'salePrice', 'stock'],
            returning: true,
            transaction,
          }
        )
      : [];
  const seededVariants: SeededVariant[] = createdVariants.map((variant, index) => ({
    id: variant.id,
    size: newVariantPlans[index].size,
    color: newVariantPlans[index].color,
  }));

  const imageRows = newPlans.flatMap((plan, index) =>
    seeder.imageRows(plan, createdProducts[index].id, optionValueIds)
  );
  if (imageRows.length > 0) {
    await ProductImage.bulkCreate(imageRows, {
      fields: ['productId', 'path', 'position', 'optionValueId'],
      transaction,
    });
  }

  const links = seeder.variantOptionRows(seededVariants, optionTypeIds, optionValueIds);
  if (links.length > 0) {
    await sequelize.query(
      `INSERT INTO variant_option_values (product_variant_id, option_type_id, option_value_id)
       SELECT * FROM unnest(ARRAY[:variantIds]::uuid[], ARRAY[:typeIds]::integer[], ARRAY[:valueIds]::integer[])`,
      {
        replacements: {
          variantIds: links.map((link) => link.productVariantId),
          typeIds: links.map((link) => link.optionTypeId),
          valueIds: links.map((link) => link.optionValueId),
        },
        transaction,
      }
    );
  }

  console.log(
    `[products] products: ${createdProducts.length} created, ${plans.length - newPlans.length} skipped; variants: ${createdVariants.length} created, ${variantPlans.length - newVariantPlans.length} skipped; images: ${imageRows.length} created; option links: ${links.length} created`
  );
};

const _seed = async (): Promise<void> => {
  if (process.env.NODE_ENV === 'production') {
    throw new SeedFailure(PRODUCTION_MESSAGE);
  }
  await assertTablesExist();
  await sequelize.transaction(async (transaction) => {
    const categoryIds = await seedCategories(transaction);
    const optionIds = await seedOptions(transaction);
    await seedProducts(transaction, categoryIds, optionIds);
  });
};

export async function seedRunner(): Promise<void> {
  try {
    await _seed();
  } catch (err) {
    if (err instanceof SeedFailure) {
      throw err;
    }
    throw SeedFailure.from(err);
  }
}
