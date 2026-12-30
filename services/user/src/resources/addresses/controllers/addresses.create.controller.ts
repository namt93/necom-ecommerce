import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { addressCreateSchema } from '../schemas/addresses.schema.js';
import { addAddress } from '../services/addresses.service.js';
import { sendInvalidInput } from './invalid-input.js';

export async function createAddressHandler(req: Request, res: Response): Promise<void> {
  const userId = requireSub(req);
  const parsed = addressCreateSchema.safeParse(req.body);

  if (!parsed.success) {
    sendInvalidInput(res, parsed.error, 'Invalid request body');
    return;
  }

  const address = await addAddress(userId, parsed.data);

  if (!address) {
    res.status(409).json({ error: 'Address limit reached' });
    return;
  }

  res.status(201).json(address);
}
