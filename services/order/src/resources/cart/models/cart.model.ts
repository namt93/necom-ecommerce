import { QueryTypes, type Transaction } from 'sequelize';
import { sequelize } from '../../../db.js';
import { Cart } from '../../../models/cart.model.js';
import { CartItem } from '../../../models/cart-item.model.js';

const ownedBy = (userId: string) => ({
  model: Cart,
  as: 'cart',
  attributes: [],
  where: { userId },
  required: true,
});

async function lockCart(userId: string, transaction: Transaction): Promise<string> {
  const [cart] = await sequelize.query<{ id: string }>(
    `INSERT INTO carts (user_id) VALUES (:userId)
    ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
    RETURNING id`,
    { replacements: { userId }, type: QueryTypes.SELECT, transaction }
  );
  return cart.id;
}

export async function findCartItems(userId: string): Promise<CartItem[]> {
  return CartItem.findAll({
    include: [ownedBy(userId)],
    order: [
      ['createdAt', 'ASC'],
      ['id', 'ASC'],
    ],
  });
}

export async function addCartItem(
  userId: string,
  variantId: string,
  quantity: number,
  limits: { maxQuantity: number; maxItems: number }
): Promise<CartItem | null> {
  return sequelize.transaction(async (transaction) => {
    const cartId = await lockCart(userId, transaction);
    const existing = await CartItem.findOne({
      where: { cartId, productVariantId: variantId },
      transaction,
    });
    if (existing) {
      const total = Math.min(existing.quantity + quantity, limits.maxQuantity);
      return existing.update({ quantity: total }, { transaction });
    }
    if ((await CartItem.count({ where: { cartId }, transaction })) >= limits.maxItems) return null;
    return CartItem.create({ cartId, productVariantId: variantId, quantity }, { transaction });
  });
}

async function withLockedItem<T>(
  userId: string,
  id: string,
  work: (item: CartItem, transaction: Transaction) => Promise<T>
): Promise<T | null> {
  return sequelize.transaction(async (transaction) => {
    const cart = await Cart.findOne({ where: { userId }, lock: true, transaction });
    if (!cart) return null;
    const item = await CartItem.findOne({ where: { id, cartId: cart.id }, transaction });
    return item ? work(item, transaction) : null;
  });
}

export async function updateCartItemQuantity(
  userId: string,
  id: string,
  quantity: number
): Promise<CartItem | null> {
  return withLockedItem(userId, id, (item, transaction) =>
    item.update({ quantity }, { transaction })
  );
}

export async function deleteCartItem(userId: string, id: string): Promise<boolean> {
  const deleted = await withLockedItem(userId, id, async (item, transaction) => {
    await item.destroy({ transaction });
    return true;
  });
  return deleted ?? false;
}
