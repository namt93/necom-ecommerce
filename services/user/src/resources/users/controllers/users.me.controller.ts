import type { Request, Response } from 'express';
import { requireSub } from '../../../middleware/require-sub.js';
import { getCurrentUser } from '../services/users.service.js';

const BAD_GATEWAY = 502;

export async function getMeHandler(req: Request, res: Response): Promise<void> {
  const authId = requireSub(req);
  const user = await getCurrentUser(authId, req.auth?.token);
  if (user === null) {
    res.status(BAD_GATEWAY).json({ error: 'Bad gateway' });
    return;
  }
  res.json(user);
}
