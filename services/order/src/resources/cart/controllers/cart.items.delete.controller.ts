import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { cartItemParamsSchema } from '../schemas/cart.schema.js';
import { removeItem } from '../services/cart.service.js';
import { sendCartError } from './errors.js';
import { sendInvalidInput } from './invalid-input.js';

export async function deleteCartItemHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const params = cartItemParamsSchema.safeParse(req.params);

  if (!params.success) {
    sendInvalidInput(res, params.error, 'Invalid path parameters');
    return;
  }

  if (!(await removeItem(userId, params.data.id))) {
    sendCartError(res, 'item-not-found');
    return;
  }

  res.status(204).end();
}
