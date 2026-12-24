import type { components } from '@ecommerce/api-types/openapi';
import { findActiveProductBySlug } from '../models/products.get.model.js';
import type { ProductDetailRow, ProductOptionRow } from '../models/products.get.model.js';

export type ProductDetail = components['schemas']['ProductDetail'];

type ProductDetailOption = ProductDetail['options'][number];

const toOptions = (optionRows: ProductOptionRow[]): ProductDetailOption[] => {
  const options = new Map<number, ProductDetailOption>();
  for (const row of optionRows) {
    const option = options.get(row.optionTypeId) ?? {
      id: row.optionTypeId,
      name: row.optionTypeName,
      values: [],
    };
    if (!option.values.some((value) => value.id === row.optionValueId)) {
      option.values.push({ id: row.optionValueId, value: row.value, hexCode: row.hexCode });
    }
    options.set(row.optionTypeId, option);
  }
  return [...options.values()];
};

const toVariants = (row: ProductDetailRow): ProductDetail['variants'] =>
  row.variants.map((variant) => ({
    id: variant.id,
    sku: variant.sku,
    price: variant.price,
    salePrice: variant.salePrice,
    inStock: variant.stock > 0,
    optionValueIds: row.optionRows
      .filter((optionRow) => optionRow.variantId === variant.id)
      .map((optionRow) => optionRow.optionValueId),
  }));

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const row = await findActiveProductBySlug(slug);
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    images: row.images,
    options: toOptions(row.optionRows),
    variants: toVariants(row),
  };
}
