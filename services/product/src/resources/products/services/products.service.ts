import {
  findFilterOptionValues,
  findKnownOptionValueIds,
  findPriceBounds,
} from '../models/products.filters.model.js';
import type {
  FilterOptionValueRow,
  FilterScope,
} from '../models/products.filters.model.js';
import { findActiveProducts } from '../models/products.list.model.js';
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

export type ProductFilterOption = {
  id: number;
  name: string;
  values: { id: number; value: string }[];
};

export type ProductFiltersResponse = {
  options: ProductFilterOption[];
  price: { min: number; max: number } | null;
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

const knownOptions = (
  options: number[] | undefined,
): Promise<number[] | undefined> =>
  options ? findKnownOptionValueIds(options) : Promise.resolve(undefined);

export async function listProducts(
  filters: ProductListFilters,
): Promise<ProductListResponse> {
  const options = await knownOptions(filters.options);
  const { total, rows } = await findActiveProducts({ ...filters, options });
  return {
    total,
    offset: filters.offset,
    limit: filters.limit,
    items: rows.map(toListItem),
  };
}

const groupOptionValues = (
  rows: FilterOptionValueRow[],
): ProductFilterOption[] =>
  rows.reduce<ProductFilterOption[]>((groups, row) => {
    const value = { id: row.valueId, value: row.value };
    const group = groups.find((candidate) => candidate.id === row.typeId);
    if (group) {
      group.values.push(value);
    } else {
      groups.push({ id: row.typeId, name: row.typeName, values: [value] });
    }
    return groups;
  }, []);

export async function getProductFilters(
  scope: FilterScope,
): Promise<ProductFiltersResponse> {
  const knownScope = { ...scope, options: await knownOptions(scope.options) };
  const [optionRows, bounds] = await Promise.all([
    findFilterOptionValues(knownScope),
    findPriceBounds(knownScope),
  ]);
  return {
    options: groupOptionValues(optionRows),
    price:
      bounds.min !== null && bounds.max !== null
        ? { min: bounds.min, max: bounds.max }
        : null,
  };
}
