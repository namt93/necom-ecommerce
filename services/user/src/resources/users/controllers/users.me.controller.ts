import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { getCurrentUser } from '../services/users.service.js';

export async function getMeHandler(req: Request, res: Response): Promise<void> {
  res.json(await getCurrentUser(requireSub(req)));
}
