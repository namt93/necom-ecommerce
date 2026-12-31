import { fetchVariants, type VariantSummary } from '../../../clients/product-variants.js';
import type { CartItem } from '../../../models/cart-item.model.js';
import {
  addCartItem,
  deleteCartItem,
  findCartItems,
  updateCartItemQuantity,
} from '../models/cart.model.js';
import { addItem, changeItemQuantity, getCart, MAX_ITEMS, removeItem } from './cart.service.js';

jest.mock('../../../clients/product-variants.js', () => ({ fetchVariants: jest.fn() }));
jest.mock('../models/cart.model.js', () => ({
  addCartItem: jest.fn(),
  deleteCartItem: jest.fn(),
  findCartItems: jest.fn(),
  updateCartItemQuantity: jest.fn(),
}));

const item = (id: string, productVariantId: string, quantity: number) =>
  ({ id, productVariantId, quantity }) as CartItem;

const variant = (id: string, overrides: Partial<VariantSummary> = {}): VariantSummary => ({
  id,
  productSlug: 'ao-thun',
  productName: 'Áo thun',
  name: 'Đen / M',
  sku: id,
  price: 100000,
  salePrice: null,
  inStock: true,
  imagePath: null,
  ...overrides,
});

describe('getCart', () => {
  it('is empty without calling the product service', async () => {
    jest.mocked(findCartItems).mockResolvedValue([]);

    await expect(getCart('user')).resolves.toEqual({ items: [], subtotal: 0 });
    expect(fetchVariants).not.toHaveBeenCalled();
  });

  it('totals the in-stock lines at their current prices', async () => {
    jest
      .mocked(findCartItems)
      .mockResolvedValue([
        item('1', 'full', 2),
        item('2', 'sale', 3),
        item('3', 'sold-out', 1),
        item('4', 'gone', 1),
      ]);
    jest
      .mocked(fetchVariants)
      .mockResolvedValue([
        variant('full'),
        variant('sale', { salePrice: 50000 }),
        variant('sold-out', { inStock: false }),
      ]);

    const cart = await getCart('user');

    expect(fetchVariants).toHaveBeenCalledWith(['full', 'sale', 'sold-out', 'gone']);
    expect(cart?.subtotal).toBe(350000);
    expect(cart?.items[0]).toEqual({
      id: '1',
      variantId: 'full',
      quantity: 2,
      variant: variant('full'),
    });
    expect(cart?.items[3].variant).toBeNull();
  });

  it('is null when the product service is unavailable', async () => {
    jest.mocked(findCartItems).mockResolvedValue([item('1', 'a', 1)]);
    jest.mocked(fetchVariants).mockResolvedValue(null);

    await expect(getCart('user')).resolves.toBeNull();
  });
});

describe('addItem', () => {
  const input = { variantId: 'a', quantity: 2 };

  it('adds the variant with the cart limits', async () => {
    jest.mocked(fetchVariants).mockResolvedValue([variant('a')]);
    jest.mocked(addCartItem).mockResolvedValue(item('1', 'a', 2));

    await expect(addItem('user', input)).resolves.toEqual({
      line: { id: '1', variantId: 'a', quantity: 2 },
    });
    expect(addCartItem).toHaveBeenCalledWith('user', 'a', 2, {
      maxQuantity: 99,
      maxItems: MAX_ITEMS,
    });
  });

  it.each([
    ['unavailable', null],
    ['not-found', []],
    ['out-of-stock', [variant('a', { inStock: false })]],
  ])('fails with %s without writing', async (failure, variants) => {
    jest.mocked(fetchVariants).mockResolvedValue(variants);

    await expect(addItem('user', input)).resolves.toEqual({ failure });
    expect(addCartItem).not.toHaveBeenCalled();
  });

  it('reports a full cart', async () => {
    jest.mocked(fetchVariants).mockResolvedValue([variant('a')]);
    jest.mocked(addCartItem).mockResolvedValue(null);

    await expect(addItem('user', input)).resolves.toEqual({ failure: 'cart-full' });
  });
});

describe('changeItemQuantity and removeItem', () => {
  it('returns the updated line, or null when it is not found', async () => {
    jest.mocked(updateCartItemQuantity).mockResolvedValueOnce(item('1', 'a', 4));
    jest.mocked(updateCartItemQuantity).mockResolvedValueOnce(null);

    await expect(changeItemQuantity('user', '1', 4)).resolves.toEqual({
      id: '1',
      variantId: 'a',
      quantity: 4,
    });
    await expect(changeItemQuantity('user', '2', 4)).resolves.toBeNull();
  });

  it('reports whether a line was removed', async () => {
    jest.mocked(deleteCartItem).mockResolvedValue(true);

    await expect(removeItem('user', '1')).resolves.toBe(true);
    expect(deleteCartItem).toHaveBeenCalledWith('user', '1');
  });
});
