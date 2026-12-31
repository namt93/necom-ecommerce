import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { cartItemParamsSchema, cartItemUpdateSchema } from '../schemas/cart.schema.js';
import { changeItemQuantity } from '../services/cart.service.js';
import { sendCartError } from './errors.js';
import { sendInvalidInput } from './invalid-input.js';

export async function updateCartItemHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const params = cartItemParamsSchema.safeParse(req.params);

  if (!params.success) {
    sendInvalidInput(res, params.error, 'Invalid path parameters');
    return;
  }

  const body = cartItemUpdateSchema.safeParse(req.body);

  if (!body.success) {
    sendInvalidInput(res, body.error, 'Invalid request body');
    return;
  }

  const line = await changeItemQuantity(userId, params.data.id, body.data.quantity);

  if (!line) {
    sendCartError(res, 'item-not-found');
    return;
  }

  res.json(line);
}
