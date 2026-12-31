import type { Response } from 'express';

const ERRORS = {
  unavailable: { status: 502, error: 'Bad gateway' },
  'not-found': { status: 404, error: 'Variant not found' },
  'out-of-stock': { status: 409, error: 'Out of stock' },
  'cart-full': { status: 409, error: 'Cart is full' },
  'item-not-found': { status: 404, error: 'Cart item not found' },
} as const;

export function sendCartError(res: Response, failure: keyof typeof ERRORS): void {
  const { status, error } = ERRORS[failure];
  res.status(status).json({ error });
}
