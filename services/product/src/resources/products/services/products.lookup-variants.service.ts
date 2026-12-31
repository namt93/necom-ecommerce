import type { components } from '@ecommerce/api-types/openapi';
import { findActiveVariants } from '../models/products.lookup-variants.model.js';
import type { VariantRow } from '../models/products.lookup-variants.model.js';

export type VariantLookupResponse = components['schemas']['VariantLookupResponse'];

const imagePath = ({ product, optionValueIds }: VariantRow): string | null => {
  const match = product.images.find(
    (image) => image.optionValueId === null || optionValueIds.includes(image.optionValueId)
  );
  return (match ?? product.images[0])?.path ?? null;
};

const toSummary = (row: VariantRow): VariantLookupResponse['items'][number] => ({
  id: row.id,
  productSlug: row.product.slug,
  productName: row.product.name,
  name: row.name,
  sku: row.sku,
  price: row.price,
  salePrice: row.salePrice,
  inStock: row.stock > 0,
  imagePath: imagePath(row),
});

export async function lookupVariants(ids: string[]): Promise<VariantLookupResponse> {
  const rows = await findActiveVariants(ids);
  return { items: rows.map(toSummary) };
}
