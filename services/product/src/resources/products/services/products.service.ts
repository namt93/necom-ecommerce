import {
  findActiveProducts,
  findKnownOptionValueIds,
} from '../models/products.list.model.js';
import type {
  ProductListFilters,
  ProductListRow,
} from '../models/products.list.model.js';

export type ProductListItem = {
  id: string;
  name: string;
  category: { id: string; name: string; slug: string };
  imagePath: string | null;
  price: number | null;
  salePrice: number | null;
  inStock: boolean;
};

export type ProductListResponse = {
  total: number;
  offset: number;
  limit: number;
  items: ProductListItem[];
};

type Variant = ProductListRow['variants'][number];

const effectivePrice = (variant: Variant): number =>
  variant.salePrice ?? variant.price;

const isCheaper = (candidate: Variant, current: Variant): boolean =>
  effectivePrice(candidate) < effectivePrice(current) ||
  (effectivePrice(candidate) === effectivePrice(current) &&
    candidate.price < current.price);

const findCheapestVariant = (variants: Variant[]): Variant | null =>
  variants.reduce<Variant | null>(
    (cheapest, variant) =>
      !cheapest || isCheaper(variant, cheapest) ? variant : cheapest,
    null,
  );

const toListItem = (row: ProductListRow): ProductListItem => {
  const cheapest = findCheapestVariant(row.variants);
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    imagePath: row.images[0]?.path ?? null,
    price: cheapest ? cheapest.price : null,
    salePrice: cheapest ? cheapest.salePrice : null,
    inStock: row.variants.some((variant) => variant.stock > 0),
  };
};

const toListResponse = (
  filters: ProductListFilters,
  total: number,
  rows: ProductListRow[],
): ProductListResponse => ({
  total,
  offset: filters.offset,
  limit: filters.limit,
  items: rows.map(toListItem),
});

export async function listProducts(
  filters: ProductListFilters,
): Promise<ProductListResponse> {
  const { total, rows } = await findActiveProducts(filters);
  return toListResponse(filters, total, rows);
}

export async function searchProducts(
  filters: ProductListFilters,
): Promise<ProductListResponse> {
  const options = filters.options?.length
    ? await findKnownOptionValueIds(filters.options)
    : undefined;
  const { total, rows } = await findActiveProducts({ ...filters, options });
  return toListResponse(filters, total, rows);
}
