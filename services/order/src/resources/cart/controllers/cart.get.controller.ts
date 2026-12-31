import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { getCart } from '../services/cart.service.js';
import { sendCartError } from './errors.js';

export async function getCartHandler(req: Request, res: Response): Promise<void> {
  const cart = await getCart(requireSub(req));

  if (!cart) {
    sendCartError(res, 'unavailable');
    return;
  }

  res.json(cart);
}
