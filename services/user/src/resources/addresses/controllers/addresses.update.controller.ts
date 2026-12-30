import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { addressParamsSchema, addressUpdateSchema } from '../schemas/addresses.schema.js';
import { changeAddress } from '../services/addresses.service.js';
import { sendInvalidInput } from './invalid-input.js';
import { sendAddressNotFound } from './not-found.js';

export async function updateAddressHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const params = addressParamsSchema.safeParse(req.params);

  if (!params.success) {
    sendInvalidInput(res, params.error, 'Invalid path parameters');
    return;
  }

  const body = addressUpdateSchema.safeParse(req.body);

  if (!body.success) {
    sendInvalidInput(res, body.error, 'Invalid request body');
    return;
  }

  const address = await changeAddress(userId, params.data.id, body.data);

  if (!address) {
    sendAddressNotFound(res);
    return;
  }

  res.json(address);
}
