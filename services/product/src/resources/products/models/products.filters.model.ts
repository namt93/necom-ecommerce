import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../db.js';
import {
  countingVariant,
  matchesOtherSelectedGroups,
} from './counting-variants.js';

export type FilterScope = { categoryId?: string; options?: number[] };

export type FilterOptionValueRow = {
  typeId: number;
  typeName: string;
  valueId: number;
  value: string;
};

export type PriceBoundsRow = { min: number | null; max: number | null };

const categoryCondition = ({ categoryId }: FilterScope): string =>
  categoryId ? 'AND p.category_id = :categoryId' : '';

const categoryReplacements = ({ categoryId }: FilterScope) =>
  categoryId ? { categoryId } : {};

const optionsReplacements = ({ options }: FilterScope) =>
  options && options.length > 0 ? { optionValueIds: options } : {};

export async function findKnownOptionValueIds(
  optionValueIds: number[],
): Promise<number[]> {
  const rows = await sequelize.query<{ id: number }>(
    'SELECT id FROM option_values WHERE id IN (:optionValueIds) ORDER BY id',
    { type: QueryTypes.SELECT, replacements: { optionValueIds } },
  );
  return rows.map((row) => row.id);
}

export function findFilterOptionValues(
  scope: FilterScope,
): Promise<FilterOptionValueRow[]> {
  const hasOptions = (scope.options ?? []).length > 0;
  return sequelize.query<FilterOptionValueRow>(
    `SELECT ot.id AS "typeId", ot.name AS "typeName", ov.id AS "valueId", ov.value AS "value"
    FROM option_types ot
    JOIN option_values ov ON ov.option_type_id = ot.id
    WHERE ${hasOptions ? 'ov.id IN (:optionValueIds) OR' : ''} EXISTS (
      SELECT 1
      FROM variant_option_values vov
      JOIN product_variants pv ON pv.id = vov.product_variant_id AND pv.stock > 0
      JOIN products p ON p.id = pv.product_id AND p.is_active ${categoryCondition(scope)}
      WHERE vov.option_type_id = ot.id AND vov.option_value_id = ov.id
      ${hasOptions ? `AND ${matchesOtherSelectedGroups('pv', 'ot')}` : ''}
    )
    ORDER BY ot.id, ov.id`,
    {
      type: QueryTypes.SELECT,
      replacements: {
        ...categoryReplacements(scope),
        ...optionsReplacements(scope),
      },
    },
  );
}

export async function findPriceBounds(
  scope: FilterScope,
): Promise<PriceBoundsRow> {
  const hasOptions = (scope.options ?? []).length > 0;
  const [row] = await sequelize.query<PriceBoundsRow>(
    `SELECT MIN(cheapest) AS "min", MAX(cheapest) AS "max"
    FROM (
      SELECT MIN(COALESCE(pv.sale_price, pv.price)) AS cheapest
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id AND p.is_active ${categoryCondition(scope)}
      WHERE ${countingVariant('pv', hasOptions)}
      GROUP BY pv.product_id
    ) per_product`,
    {
      type: QueryTypes.SELECT,
      replacements: {
        ...categoryReplacements(scope),
        ...optionsReplacements(scope),
      },
    },
  );
  return row ?? { min: null, max: null };
}
