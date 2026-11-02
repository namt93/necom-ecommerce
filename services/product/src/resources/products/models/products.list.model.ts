import { Op } from 'sequelize';
import {
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from '../../../models/index.js';

export type ProductListFilters = {
  limit: number;
  offset: number;
  categoryId?: string;
  search?: string;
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

export async function findActiveProducts(
  filters: ProductListFilters,
): Promise<{ total: number; rows: ProductListRow[] }> {
  const { limit, offset, categoryId, search, orderBy, sort } = filters;
  const direction = sort === 'asc' ? 'ASC' : 'DESC';

  const { count, rows } = await Product.findAndCountAll({
    where: {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { name: { [Op.iLike]: `%${escapeLike(search)}%` } } : {}),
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
