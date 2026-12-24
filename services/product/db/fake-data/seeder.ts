import {
  CATEGORIES,
  COLOR_OPTION,
  IMAGES_PER_COLOR,
  PRICE_ROUNDING,
  SALE_EVERY,
  SALE_PERCENT,
  SALE_POSITION_REMAINDER,
  SIZE_OPTION,
  SPECIAL_PRODUCTS,
  SUFFIX_PLACEHOLDER,
  type CatalogCategory,
  type CatalogColor,
  type SpecialMarker,
} from './data/catalog.js';
import { slugify } from '../../src/utils/slugify.js';

export type CategoryRow = { name: string; slug: string };

export type OptionValueRow = { optionTypeName: string; value: string; hexCode: string | null };

export type ProductRow = {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
};

export type CatalogProduct = {
  suffix: string;
  slug: string;
  code: string;
  markers: Set<SpecialMarker>;
};

export type ProductPlan = {
  row: ProductRow;
  category: CatalogCategory;
  product: CatalogProduct;
  categoryIndex: number;
  position: number;
};

export type VariantRow = {
  productId: string;
  sku: string;
  name: string;
  price: number;
  salePrice: number | null;
  stock: number;
};

export type VariantPlan = { row: VariantRow; size: string; color: string };

export type ImageRow = {
  productId: string;
  path: string;
  position: number;
  optionValueId: number | null;
};

export type SeededVariant = { id: string; size: string; color: string };

export type VariantOptionRow = {
  productVariantId: string;
  optionTypeId: number;
  optionValueId: number;
};

export const productKey = (categoryId: string, name: string): string => `${categoryId}|${name}`;

export const optionValueKey = (optionTypeName: string, value: string): string =>
  `${optionTypeName}|${value}`;

const specialKey = (categorySlug: string, productSlug: string): string =>
  `${categorySlug}/${productSlug}`;

const lookup = <K, V>(map: Map<K, V>, key: K): V => {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`Missing id for ${String(key)}`);
  }
  return value;
};

const STOCK_SLOTS_PER_PRODUCT = SIZE_OPTION.values.length * COLOR_OPTION.values.length;
const STOCK_SLOTS_PER_CATEGORY = 1000;

const stockFor = (slot: number): number => (slot % 13 === 6 ? 0 : 3 + ((slot * 11) % 38));

const imagePath = (category: CatalogCategory, imageNumber: number): string =>
  `images/fake-data/products/${category.slug}/${String(imageNumber).padStart(2, '0')}.jpg`;

const catalogProducts = (category: CatalogCategory): CatalogProduct[] =>
  category.styles
    .flatMap((style) =>
      category.materials.map((material) => ({
        suffix: `${style.label} ${material.label}`,
        slug: `${style.slug}-${material.slug}`,
        code: `${style.code}-${material.code}`,
        markers: new Set<SpecialMarker>(
          SPECIAL_PRODUCTS.filter(
            (special) =>
              specialKey(special.categorySlug, special.productSlug) ===
              specialKey(category.slug, `${style.slug}-${material.slug}`)
          ).map((special) => special.marker)
        ),
      }))
    )
    .slice(0, category.productCount);

export class Seeder {
  categoryRows(): CategoryRow[] {
    return CATEGORIES.map(({ name, slug }) => ({ name, slug }));
  }

  optionTypeNames(): string[] {
    return [SIZE_OPTION.name, COLOR_OPTION.name];
  }

  optionValueRows(): OptionValueRow[] {
    return [
      ...SIZE_OPTION.values.map((value) => ({
        optionTypeName: SIZE_OPTION.name,
        value,
        hexCode: null,
      })),
      ...COLOR_OPTION.values.map(({ value, hexCode }) => ({
        optionTypeName: COLOR_OPTION.name,
        value,
        hexCode,
      })),
    ];
  }

  productPlans(categoryIds: Map<string, string>): ProductPlan[] {
    const plans = CATEGORIES.flatMap((category, categoryIndex) => {
      const categoryId = lookup(categoryIds, category.slug);
      return catalogProducts(category).map((product, position) => ({
        row: {
          categoryId,
          name: `${category.productNamePrefix} ${product.suffix}`,
          slug: slugify(`${category.productNamePrefix} ${product.suffix}`),
          description: category.descriptionTemplate.replace(SUFFIX_PLACEHOLDER, product.suffix),
          isActive: !product.markers.has('inactive'),
        },
        category,
        product,
        categoryIndex,
        position,
      }));
    });

    const plannedKeys = new Set(
      plans.map((plan) => specialKey(plan.category.slug, plan.product.slug))
    );
    const unknown = SPECIAL_PRODUCTS.filter(
      (special) => !plannedKeys.has(specialKey(special.categorySlug, special.productSlug))
    );
    if (unknown.length > 0) {
      throw new Error(
        `Special products not in the catalog: ${unknown
          .map((special) => specialKey(special.categorySlug, special.productSlug))
          .join(', ')}`
      );
    }

    return plans;
  }

  productColors(plan: ProductPlan): CatalogColor[] {
    return plan.product.markers.has('multiColor')
      ? COLOR_OPTION.values
      : COLOR_OPTION.values.slice(0, 1);
  }

  variantPlans(plan: ProductPlan, productId: string): VariantPlan[] {
    const { category, product, categoryIndex, position } = plan;
    if (product.markers.has('noVariants')) {
      return [];
    }

    const price = category.basePrice + position * category.priceStep;
    const salePrice =
      position % SALE_EVERY === SALE_POSITION_REMAINDER
        ? Math.round((price * SALE_PERCENT) / (100 * PRICE_ROUNDING)) * PRICE_ROUNDING
        : null;
    const soldOut = product.markers.has('soldOut');

    return SIZE_OPTION.values.flatMap((size, sizeIndex) =>
      this.productColors(plan).map((color, colorIndex) => {
        const slot =
          categoryIndex * STOCK_SLOTS_PER_CATEGORY +
          position * STOCK_SLOTS_PER_PRODUCT +
          sizeIndex * COLOR_OPTION.values.length +
          colorIndex;
        return {
          row: {
            productId,
            sku: `${category.skuCode}-${product.code}-${size}-${color.code}`,
            name: `${size} / ${color.value}`,
            price,
            salePrice,
            stock: soldOut ? 0 : stockFor(slot),
          },
          size,
          color: color.value,
        };
      })
    );
  }

  imageRows(plan: ProductPlan, productId: string, optionValueIds: Map<string, number>): ImageRow[] {
    const { category, product, position } = plan;
    if (product.markers.has('noImages') || category.imageCount === 0) {
      return [];
    }
    const imagesPerColor = Math.min(IMAGES_PER_COLOR, category.imageCount);
    const colors: (CatalogColor | null)[] = product.markers.has('noVariants')
      ? [null]
      : this.productColors(plan);
    return colors.flatMap((color, colorIndex) =>
      Array.from({ length: imagesPerColor }, (_, imageIndex) => {
        const index = colorIndex * imagesPerColor + imageIndex;
        return {
          productId,
          path: imagePath(category, ((position + index) % category.imageCount) + 1),
          position: index,
          optionValueId: color
            ? lookup(optionValueIds, optionValueKey(COLOR_OPTION.name, color.value))
            : null,
        };
      })
    );
  }

  variantOptionRows(
    variants: SeededVariant[],
    optionTypeIds: Map<string, number>,
    optionValueIds: Map<string, number>
  ): VariantOptionRow[] {
    const sizeTypeId = lookup(optionTypeIds, SIZE_OPTION.name);
    const colorTypeId = lookup(optionTypeIds, COLOR_OPTION.name);
    return variants.flatMap(({ id, size, color }) => [
      {
        productVariantId: id,
        optionTypeId: sizeTypeId,
        optionValueId: lookup(optionValueIds, optionValueKey(SIZE_OPTION.name, size)),
      },
      {
        productVariantId: id,
        optionTypeId: colorTypeId,
        optionValueId: lookup(optionValueIds, optionValueKey(COLOR_OPTION.name, color)),
      },
    ]);
  }
}
