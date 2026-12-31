import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../db.js';
import { Product } from '../../../models/product.model.js';
import { ProductImage } from '../../../models/product-image.model.js';
import { ProductVariant } from '../../../models/product-variant.model.js';

export type VariantRow = {
  id: string;
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  stock: number;
  product: {
    slug: string;
    name: string;
    images: { path: string; optionValueId: number | null }[];
  };
  optionValueIds: number[];
};

type VariantOptionValueRow = { variantId: string; optionValueId: number };

const findVariantOptionValues = (variantIds: string[]): Promise<VariantOptionValueRow[]> =>
  sequelize.query<VariantOptionValueRow>(
    `SELECT product_variant_id AS "variantId", option_value_id AS "optionValueId"
    FROM variant_option_values
    WHERE product_variant_id IN (:variantIds)`,
    { type: QueryTypes.SELECT, replacements: { variantIds } }
  );

export async function findActiveVariants(ids: string[]): Promise<VariantRow[]> {
  const variants = await ProductVariant.findAll({
    where: { id: ids },
    attributes: ['id', 'productId', 'name', 'sku', 'price', 'salePrice', 'stock'],
    include: [
      {
        model: Product,
        as: 'product',
        attributes: ['id', 'slug', 'name'],
        where: { isActive: true },
        required: true,
        include: [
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
      },
    ],
  });

  if (variants.length === 0) {
    return [];
  }

  const optionValues = await findVariantOptionValues(variants.map((variant) => variant.id));

  return variants.map((variant) => ({
    id: variant.id,
    name: variant.name,
    sku: variant.sku,
    price: variant.price,
    salePrice: variant.salePrice,
    stock: variant.stock,
    product: {
      slug: variant.product.slug,
      name: variant.product.name,
      images: variant.product.images.map((image) => ({
        path: image.path,
        optionValueId: image.optionValueId,
      })),
    },
    optionValueIds: optionValues
      .filter((row) => row.variantId === variant.id)
      .map((row) => row.optionValueId),
  }));
}
