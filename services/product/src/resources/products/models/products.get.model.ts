import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../db.js';
import { Category } from '../../../models/category.model.js';
import { Product } from '../../../models/product.model.js';
import { ProductImage } from '../../../models/product-image.model.js';
import { ProductVariant } from '../../../models/product-variant.model.js';

export type ProductOptionRow = {
  variantId: string;
  optionTypeId: number;
  optionTypeName: string;
  optionValueId: number;
  value: string;
  hexCode: string | null;
};

export type ProductDetailRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: { id: string; name: string; slug: string };
  images: { path: string; optionValueId: number | null }[];
  variants: {
    id: string;
    sku: string;
    price: number;
    salePrice: number | null;
    stock: number;
  }[];
  optionRows: ProductOptionRow[];
};

const findVariantOptionRows = (variantIds: string[]): Promise<ProductOptionRow[]> =>
  sequelize.query<ProductOptionRow>(
    `SELECT vov.product_variant_id AS "variantId",
      ot.id AS "optionTypeId",
      ot.name AS "optionTypeName",
      ov.id AS "optionValueId",
      ov.value AS "value",
      ov.hex_code AS "hexCode"
    FROM variant_option_values vov
    JOIN option_types ot ON ot.id = vov.option_type_id
    JOIN option_values ov ON ov.option_type_id = vov.option_type_id AND ov.id = vov.option_value_id
    WHERE vov.product_variant_id IN (:variantIds)
    ORDER BY ot.id, ov.id`,
    { type: QueryTypes.SELECT, replacements: { variantIds } }
  );

export async function findActiveProductBySlug(slug: string): Promise<ProductDetailRow | null> {
  const product = await Product.findOne({
    where: { slug, isActive: true },
    attributes: ['id', 'slug', 'name', 'description'],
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
        attributes: ['id', 'productId', 'sku', 'price', 'salePrice', 'stock'],
        order: [['sku', 'ASC']],
        separate: true,
      },
      {
        model: ProductImage,
        as: 'images',
        attributes: ['productId', 'path', 'optionValueId'],
        order: [
          ['position', 'ASC'],
          ['id', 'ASC'],
        ],
        separate: true,
      },
    ],
  });

  if (!product) {
    return null;
  }

  const optionRows =
    product.variants.length > 0
      ? await findVariantOptionRows(product.variants.map((variant) => variant.id))
      : [];

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
    images: product.images.map((image) => ({
      path: image.path,
      optionValueId: image.optionValueId,
    })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      price: variant.price,
      salePrice: variant.salePrice,
      stock: variant.stock,
    })),
    optionRows,
  };
}
