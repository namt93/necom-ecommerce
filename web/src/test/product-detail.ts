import type { ProductDetail } from '@/types/product';

export const SIZE_S = 1;
export const SIZE_M = 2;
export const COLOR_BLACK = 5;
export const COLOR_WHITE = 6;

export const makeProductDetail = (overrides: Partial<ProductDetail> = {}): ProductDetail => ({
  id: 'p1',
  slug: 'ao-khoac-daily-wear',
  name: 'Áo khoác Daily Wear',
  description: 'Chống tia UV, nhẹ và bền.',
  category: { id: 'c1', name: 'Áo khoác', slug: 'ao-khoac' },
  images: [
    { path: 'images/a.jpg', optionValueId: null },
    { path: 'images/b.jpg', optionValueId: null },
  ],
  options: [
    {
      id: 1,
      name: 'Size',
      values: [
        { id: SIZE_S, value: 'S', hexCode: null },
        { id: SIZE_M, value: 'M', hexCode: null },
      ],
    },
    {
      id: 2,
      name: 'Màu sắc',
      values: [
        { id: COLOR_BLACK, value: 'Đen', hexCode: '#1A1A1A' },
        { id: COLOR_WHITE, value: 'Trắng', hexCode: '#FFFFFF' },
      ],
    },
  ],
  variants: [
    {
      id: 'v1',
      sku: 'SKU-S-BLK',
      price: 499000,
      salePrice: null,
      inStock: true,
      optionValueIds: [SIZE_S, COLOR_BLACK],
    },
    {
      id: 'v2',
      sku: 'SKU-S-WHT',
      price: 499000,
      salePrice: null,
      inStock: false,
      optionValueIds: [SIZE_S, COLOR_WHITE],
    },
    {
      id: 'v3',
      sku: 'SKU-M-BLK',
      price: 499000,
      salePrice: 399000,
      inStock: true,
      optionValueIds: [SIZE_M, COLOR_BLACK],
    },
  ],
  ...overrides,
});
