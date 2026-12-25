import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { addressParamsSchema } from '../schemas/addresses.schema.js';
import { getAddress } from '../services/addresses.service.js';
import { sendInvalidInput } from './invalid-input.js';
import { sendAddressNotFound } from './not-found.js';

export async function getAddressHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const params = addressParamsSchema.safeParse(req.params);

  if (!params.success) {
    sendInvalidInput(res, params.error, 'Invalid path parameters');
    return;
  }

  const address = await getAddress(userId, params.data.id);

  if (!address) {
    sendAddressNotFound(res);
    return;
  }

  res.json(address);
}
