import { randomUUID } from 'node:crypto';
import { sequelize } from '../../../db.js';
import { Cart } from '../../../models/cart.model.js';
import { setupOrderSchema } from '../../../test/database.js';
import {
  addCartItem,
  deleteCartItem,
  findCartItems,
  updateCartItemQuantity,
} from './cart.model.js';

const USER = 'auth0|user-1';
const OTHER = 'auth0|user-2';
const LIMITS = { maxQuantity: 99, maxItems: 2 };

const add = async (userId: string, variantId: string, quantity = 1) => {
  const item = await addCartItem(userId, variantId, quantity, LIMITS);
  if (!item) throw new Error('cart is full');
  return item;
};

describe('cart model', () => {
  setupOrderSchema();

  it('creates one cart per user and lists their lines oldest first', async () => {
    const first = randomUUID();
    const second = randomUUID();
    await add(USER, first);
    await add(USER, second, 2);
    await add(OTHER, randomUUID());

    const items = await findCartItems(USER);

    expect(items.map((item) => [item.productVariantId, item.quantity])).toEqual([
      [first, 1],
      [second, 2],
    ]);
    await expect(Cart.count()).resolves.toBe(2);
  });

  it('adds to an existing line and caps its quantity', async () => {
    const variantId = randomUUID();
    await add(USER, variantId, 60);

    await expect(add(USER, variantId, 10)).resolves.toMatchObject({ quantity: 70 });
    await expect(add(USER, variantId, 60)).resolves.toMatchObject({ quantity: 99 });
    await expect(findCartItems(USER)).resolves.toHaveLength(1);
  });

  it('refuses a new line in a full cart but still adds to an existing one', async () => {
    const variantId = randomUUID();
    await add(USER, variantId);
    await add(USER, randomUUID());

    await expect(addCartItem(USER, randomUUID(), 1, LIMITS)).resolves.toBeNull();
    await expect(add(USER, variantId)).resolves.toMatchObject({ quantity: 2 });
  });

  it('merges concurrent adds of the same variant into one line', async () => {
    const variantId = randomUUID();

    await Promise.all([add(USER, variantId), add(USER, variantId), add(USER, variantId)]);

    const items = await findCartItems(USER);
    expect(items.map((item) => item.quantity)).toEqual([3]);
  });

  it.each([
    ['a change', (id: string) => updateCartItemQuantity(USER, id, 5)],
    ['a removal', (id: string) => deleteCartItem(USER, id)],
  ])('makes %s wait for a write that holds the cart', async (_label, write) => {
    const { id } = await add(USER, randomUUID());
    const events: string[] = [];
    let pending: Promise<unknown> = Promise.resolve();

    await sequelize.transaction(async (transaction) => {
      await Cart.findOne({ where: { userId: USER }, lock: true, transaction });
      pending = write(id).then(() => events.push('write'));
      await new Promise((resolve) => setTimeout(resolve, 200));
      events.push('release');
    });
    await pending;

    expect(events).toEqual(['release', 'write']);
  });

  it("changes and removes only the user's own line", async () => {
    const { id } = await add(USER, randomUUID());

    await expect(updateCartItemQuantity(OTHER, id, 5)).resolves.toBeNull();
    await expect(deleteCartItem(OTHER, id)).resolves.toBe(false);
    await expect(updateCartItemQuantity(USER, id, 5)).resolves.toMatchObject({ quantity: 5 });
    await expect(deleteCartItem(USER, id)).resolves.toBe(true);
    await expect(findCartItems(USER)).resolves.toEqual([]);
  });
});
