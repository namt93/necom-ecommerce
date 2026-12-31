import { randomUUID } from 'node:crypto';
import {
  cartItemCreateSchema,
  cartItemParamsSchema,
  cartItemUpdateSchema,
  MAX_QUANTITY,
} from './cart.schema.js';

const variantId = randomUUID();

describe('cart schemas', () => {
  it.each([1, MAX_QUANTITY])('accept a quantity of %i', (quantity) => {
    expect(cartItemCreateSchema.safeParse({ variantId, quantity }).success).toBe(true);
    expect(cartItemUpdateSchema.safeParse({ quantity }).success).toBe(true);
  });

  it.each([0, -1, 1.5, MAX_QUANTITY + 1, '1', undefined])('reject a quantity of %s', (quantity) => {
    expect(cartItemCreateSchema.safeParse({ variantId, quantity }).success).toBe(false);
    expect(cartItemUpdateSchema.safeParse({ quantity }).success).toBe(false);
  });

  it('reject ids that are not uuids and unknown fields', () => {
    expect(cartItemCreateSchema.safeParse({ variantId: '1', quantity: 1 }).success).toBe(false);
    expect(cartItemCreateSchema.safeParse({ variantId, quantity: 1, price: 0 }).success).toBe(
      false
    );
    expect(cartItemUpdateSchema.safeParse({ quantity: 1, variantId }).success).toBe(false);
    expect(cartItemParamsSchema.safeParse({ id: '1' }).success).toBe(false);
    expect(cartItemParamsSchema.safeParse({ id: variantId }).success).toBe(true);
  });
});
