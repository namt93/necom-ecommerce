import type { components } from '@ecommerce/api-types/openapi';
import { fetchVariants } from '../../../clients/product-variants.js';
import type { VariantSummary } from '../../../clients/product-variants.js';
import type { CartItem } from '../../../models/cart-item.model.js';
import {
  addCartItem,
  deleteCartItem,
  findCartItems,
  updateCartItemQuantity,
} from '../models/cart.model.js';
import { MAX_QUANTITY, type CartItemCreateInput } from '../schemas/cart.schema.js';

export const MAX_ITEMS = 50;

export type CartResponse = components['schemas']['Cart'];

export type CartLine = components['schemas']['CartLine'];

export type AddItemResult =
  { line: CartLine } | { failure: 'unavailable' | 'not-found' | 'out-of-stock' | 'cart-full' };

const toLine = (item: CartItem): CartLine => ({
  id: item.id,
  variantId: item.productVariantId,
  quantity: item.quantity,
});

const lineTotal = ({ quantity, variant }: CartResponse['items'][number]): number =>
  variant?.inStock ? (variant.salePrice ?? variant.price) * quantity : 0;

const toCart = (items: CartItem[], variants: VariantSummary[]): CartResponse => {
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  const lines = items.map((item) => ({
    ...toLine(item),
    variant: byId.get(item.productVariantId) ?? null,
  }));
  return { items: lines, subtotal: lines.reduce((sum, line) => sum + lineTotal(line), 0) };
};

export async function getCart(userId: string): Promise<CartResponse | null> {
  const items = await findCartItems(userId);
  if (items.length === 0) return toCart(items, []);
  const variants = await fetchVariants(items.map((item) => item.productVariantId));
  return variants ? toCart(items, variants) : null;
}

export async function addItem(
  userId: string,
  { variantId, quantity }: CartItemCreateInput
): Promise<AddItemResult> {
  const variants = await fetchVariants([variantId]);
  if (!variants) return { failure: 'unavailable' };
  const variant = variants.find((candidate) => candidate.id === variantId);
  if (!variant) return { failure: 'not-found' };
  if (!variant.inStock) return { failure: 'out-of-stock' };
  const item = await addCartItem(userId, variantId, quantity, {
    maxQuantity: MAX_QUANTITY,
    maxItems: MAX_ITEMS,
  });
  return item ? { line: toLine(item) } : { failure: 'cart-full' };
}

export async function changeItemQuantity(
  userId: string,
  id: string,
  quantity: number
): Promise<CartLine | null> {
  const item = await updateCartItemQuantity(userId, id, quantity);
  return item ? toLine(item) : null;
}

export async function removeItem(userId: string, id: string): Promise<boolean> {
  return deleteCartItem(userId, id);
}
