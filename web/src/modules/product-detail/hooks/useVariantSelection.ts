import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { MAX_QUANTITY } from '@/constants/cart';
import { QUANTITY_PARAM, VARIANT_PARAM } from '@/constants/productParams';
import type { ProductDetail, ProductDetailVariant } from '@/types/product';

type Selection = Record<number, number>;

const hasAllValues = (variant: ProductDetailVariant, valueIds: number[]): boolean =>
  valueIds.every((valueId) => variant.optionValueIds.includes(valueId));

const hasExactValues = (variant: ProductDetailVariant, valueIds: number[]): boolean =>
  variant.optionValueIds.length === valueIds.length && hasAllValues(variant, valueIds);

const toSelection = (options: ProductDetail['options'], variant: ProductDetailVariant) => {
  const selection: Selection = {};
  for (const option of options) {
    const valueId = variant.optionValueIds.find((id) =>
      option.values.some((value) => value.id === id)
    );
    if (valueId !== undefined) {
      selection[option.id] = valueId;
    }
  }
  return selection;
};

const effectivePrice = (variant: ProductDetailVariant): number =>
  variant.salePrice ?? variant.price;

const optionRank = (options: ProductDetail['options'], variant: ProductDetailVariant): number[] =>
  options.map((option) =>
    option.values.findIndex((value) => variant.optionValueIds.includes(value.id))
  );

const compareRanks = (a: number[], b: number[]): number =>
  a.reduce((result, rank, index) => result || rank - b[index], 0);

const preferred = (
  options: ProductDetail['options'],
  variants: ProductDetailVariant[]
): ProductDetailVariant | undefined => {
  const inStock = variants.filter((variant) => variant.inStock);
  const pool = inStock.length > 0 ? inStock : variants;
  return [...pool].sort(
    (a, b) =>
      effectivePrice(a) - effectivePrice(b) ||
      a.price - b.price ||
      compareRanks(optionRank(options, a), optionRank(options, b))
  )[0];
};

const clampQuantity = (value: number): number =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(value) || 1));

export function useVariantSelection({ options, variants, images: allImages }: ProductDetail) {
  const [searchParams] = useSearchParams();
  const [selection, setSelection] = useState<Selection>(() => {
    const requested = variants.find(
      (candidate) => candidate.id === searchParams.get(VARIANT_PARAM)
    );
    const first = requested ?? preferred(options, variants);
    return first ? toSelection(options, first) : {};
  });
  const [quantity, setQuantityState] = useState(() =>
    clampQuantity(Number(searchParams.get(QUANTITY_PARAM)))
  );

  const variant = preferred(
    options,
    variants.filter((candidate) => hasExactValues(candidate, Object.values(selection)))
  );

  const selectedValueIds = Object.values(selection);
  const matchingImages = allImages.filter(
    (image) => image.optionValueId === null || selectedValueIds.includes(image.optionValueId)
  );
  const images = matchingImages.length > 0 ? matchingImages : allImages;

  const selectValue = (optionId: number, valueId: number) => {
    const next = { ...selection, [optionId]: valueId };
    if (variants.some((candidate) => hasExactValues(candidate, Object.values(next)))) {
      setSelection(next);
      return;
    }
    const fallback = preferred(
      options,
      variants.filter((candidate) => candidate.optionValueIds.includes(valueId))
    );
    if (fallback) {
      setSelection(toSelection(options, fallback));
    }
  };

  const isValueAvailable = (optionId: number, valueId: number): boolean => {
    const others = Object.entries(selection)
      .filter(([id]) => Number(id) !== optionId)
      .map(([, id]) => id);
    return variants.some(
      (candidate) => candidate.inStock && hasExactValues(candidate, [...others, valueId])
    );
  };

  const setQuantity = (value: number) => {
    setQuantityState(clampQuantity(value));
  };

  return { selection, variant, images, quantity, selectValue, isValueAvailable, setQuantity };
}

export type VariantSelection = ReturnType<typeof useVariantSelection>;
