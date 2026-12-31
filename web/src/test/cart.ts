import type { CartItem } from '@/types/cart';

export const makeCartItem = (
  overrides: Partial<CartItem> = {},
  variant: Partial<NonNullable<CartItem['variant']>> = {}
): CartItem => ({
  id: 'item-1',
  variantId: 'variant-1',
  quantity: 2,
  variant: {
    id: 'variant-1',
    productSlug: 'ao-thun',
    productName: 'Áo thun',
    name: 'Đen / M',
    sku: 'AT-DEN-M',
    price: 250000,
    salePrice: 199000,
    inStock: true,
    imagePath: null,
    ...variant,
  },
  ...overrides,
});
