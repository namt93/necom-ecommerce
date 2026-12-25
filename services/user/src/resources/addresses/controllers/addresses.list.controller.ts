import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { addressListQuerySchema } from '../schemas/addresses.schema.js';
import { listAddresses } from '../services/addresses.service.js';
import { sendInvalidInput } from './invalid-input.js';
import { sendAddressNotFound } from './not-found.js';

export async function listAddressesHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const parsed = addressListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendInvalidInput(res, parsed.error, 'Invalid query parameters');
    return;
  }

  if (parsed.data.userId !== userId) {
    sendAddressNotFound(res);
    return;
  }

  res.json(await listAddresses(userId));
}
