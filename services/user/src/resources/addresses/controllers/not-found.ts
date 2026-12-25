import type { Response } from 'express';

export function sendAddressNotFound(res: Response): void {
  res.status(404).json({ error: 'Address not found' });
}
