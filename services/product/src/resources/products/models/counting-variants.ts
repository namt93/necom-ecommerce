const selectedGroupsPresent = (variant: string, ignoredType?: string): string =>
  `NOT EXISTS (
    SELECT 1
    FROM (
      SELECT DISTINCT option_type_id FROM option_values
      WHERE id IN (:optionValueIds)${ignoredType ? ` AND option_type_id <> ${ignoredType}.id` : ''}
    ) selected
    WHERE NOT EXISTS (
      SELECT 1 FROM variant_option_values vov
      WHERE vov.product_variant_id = ${variant}.id
      AND vov.option_type_id = selected.option_type_id
      AND vov.option_value_id IN (:optionValueIds)
    )
  )`;

export const matchesSelectedOptions = (variant: string): string =>
  `${variant}.stock > 0 AND ${selectedGroupsPresent(variant)}`;

export const matchesOtherSelectedGroups = (
  variant: string,
  ignoredType: string,
): string => selectedGroupsPresent(variant, ignoredType);

const inStockOrProductSoldOut = (variant: string): string =>
  `(${variant}.stock > 0 OR NOT EXISTS (
    SELECT 1 FROM product_variants in_stock
    WHERE in_stock.product_id = ${variant}.product_id AND in_stock.stock > 0
  ))`;

export const countingVariant = (
  variant: string,
  hasOptions: boolean,
): string =>
  hasOptions
    ? matchesSelectedOptions(variant)
    : inStockOrProductSoldOut(variant);
