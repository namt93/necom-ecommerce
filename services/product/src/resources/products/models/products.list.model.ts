import { Op, QueryTypes, literal, where } from 'sequelize';
import { sequelize } from '../../../db.js';
import {
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from '../../../models/index.js';
import {
  countingVariant,
  matchesSelectedOptions,
} from './counting-variants.js';

export type ProductListFilters = {
  limit: number;
  offset: number;
  categoryId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  options?: number[];
  onSale?: boolean;
  orderBy: 'createdAt' | 'name';
  sort: 'asc' | 'desc';
};

export type ProductListRow = {
  id: string;
  name: string;
  category: { id: string; name: string; slug: string };
  images: { path: string }[];
  variants: { price: number; salePrice: number | null; stock: number }[];
};

const escapeLike = (term: string): string => term.replace(/[\\%_]/g, '\\$&');

const minEffectivePrice = (hasOptions: boolean) =>
  literal(
    `(SELECT MIN(COALESCE(pv.sale_price, pv.price)) FROM product_variants pv
    WHERE pv.product_id = "Product"."id" AND ${countingVariant('pv', hasOptions)})`,
  );

const cheapestVariantOnSale = (hasOptions: boolean) =>
  literal(
    `EXISTS (
    SELECT 1 FROM product_variants pv
    WHERE pv.product_id = "Product"."id" AND pv.sale_price IS NOT NULL
    AND ${countingVariant('pv', hasOptions)}
    AND NOT EXISTS (
      SELECT 1 FROM product_variants other
      WHERE other.product_id = pv.product_id AND ${countingVariant('other', hasOptions)}
      AND (
        COALESCE(other.sale_price, other.price) < COALESCE(pv.sale_price, pv.price)
        OR (
          COALESCE(other.sale_price, other.price) = COALESCE(pv.sale_price, pv.price)
          AND other.price < pv.price
        )
      )
    )
  )`,
  );

const HAS_MATCHING_VARIANT = literal(
  `EXISTS (
    SELECT 1 FROM product_variants pv
    WHERE pv.product_id = "Product"."id" AND ${matchesSelectedOptions('pv')}
  )`,
);

export async function findKnownOptionValueIds(
  optionValueIds: number[],
): Promise<number[]> {
  const rows = await sequelize.query<{ id: number }>(
    'SELECT id FROM option_values WHERE id IN (:optionValueIds) ORDER BY id',
    { type: QueryTypes.SELECT, replacements: { optionValueIds } },
  );
  return rows.map((row) => row.id);
}

export async function findActiveProducts(
  filters: ProductListFilters,
): Promise<{ total: number; rows: ProductListRow[] }> {
  const {
    limit,
    offset,
    categoryId,
    search,
    minPrice,
    maxPrice,
    options,
    onSale,
    orderBy,
    sort,
  } = filters;
  const direction = sort === 'asc' ? 'ASC' : 'DESC';
  const optionValueIds = options ?? [];
  const hasOptions = optionValueIds.length > 0;

  const { count, rows } = await Product.findAndCountAll({
    where: {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { name: { [Op.iLike]: `%${escapeLike(search)}%` } } : {}),
      [Op.and]: [
        ...(hasOptions ? [HAS_MATCHING_VARIANT] : []),
        ...(minPrice !== undefined
          ? [where(minEffectivePrice(hasOptions), { [Op.gte]: minPrice })]
          : []),
        ...(maxPrice !== undefined
          ? [where(minEffectivePrice(hasOptions), { [Op.lte]: maxPrice })]
          : []),
        ...(onSale ? [cheapestVariantOnSale(hasOptions)] : []),
      ],
    },
    attributes: ['id', 'name'],
    include: [
      {
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug'],
        required: true,
      },
      {
        model: ProductVariant,
        as: 'variants',
        attributes: ['productId', 'price', 'salePrice', 'stock'],
        separate: true,
        where: literal(countingVariant('"ProductVariant"', hasOptions)),
        required: false,
      },
      {
        model: ProductImage,
        as: 'images',
        attributes: ['productId', 'path'],
        order: [
          ['position', 'ASC'],
          ['id', 'ASC'],
        ],
        separate: true,
      },
    ],
    order: [
      [orderBy, direction],
      ['id', direction],
    ],
    limit,
    offset,
    distinct: true,
    ...(hasOptions ? { replacements: { optionValueIds } } : {}),
  });

  return {
    total: count,
    rows: rows.map((product) => ({
      id: product.id,
      name: product.name,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug,
      },
      images: product.images.map((image) => ({ path: image.path })),
      variants: product.variants.map((variant) => ({
        price: variant.price,
        salePrice: variant.salePrice,
        stock: variant.stock,
      })),
    })),
  };
}
