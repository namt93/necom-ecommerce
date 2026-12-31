import type { Response } from 'express';
import { sendCartError } from './errors.js';

describe('sendCartError', () => {
  it.each([
    ['unavailable', 502, 'Bad gateway'],
    ['not-found', 404, 'Variant not found'],
    ['out-of-stock', 409, 'Out of stock'],
    ['cart-full', 409, 'Cart is full'],
    ['item-not-found', 404, 'Cart item not found'],
  ] as const)('answers %s', (failure, status, error) => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    sendCartError(res as Partial<Response> as Response, failure);

    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith({ error });
  });
});
