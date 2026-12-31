import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { cartItemCreateSchema } from '../schemas/cart.schema.js';
import { addItem } from '../services/cart.service.js';
import { sendCartError } from './errors.js';
import { sendInvalidInput } from './invalid-input.js';

export async function createCartItemHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const body = cartItemCreateSchema.safeParse(req.body);

  if (!body.success) {
    sendInvalidInput(res, body.error, 'Invalid request body');
    return;
  }

  const result = await addItem(userId, body.data);

  if ('failure' in result) {
    sendCartError(res, result.failure);
    return;
  }

  res.json(result.line);
}
