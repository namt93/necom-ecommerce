import type { Request, Response } from 'express';
import { getCart } from '../services/cart.service.js';
import { getCartHandler } from './cart.get.controller.js';

jest.mock('../services/cart.service.js', () => ({ getCart: jest.fn() }));
jest.mock('../../../middleware/require-sub.js', () => ({ requireSub: () => 'user' }));

const call = async (params: Record<string, string>, body: unknown) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn(), end: jest.fn() };
  await getCartHandler({ params, body } as Request, res as Partial<Response> as Response);
  return res;
};

describe('getCartHandler', () => {
  it('sends the cart', async () => {
    jest.mocked(getCart).mockResolvedValue({ items: [], subtotal: 0 });

    const res = await call({}, undefined);

    expect(getCart).toHaveBeenCalledWith('user');
    expect(res.json).toHaveBeenCalledWith({ items: [], subtotal: 0 });
  });

  it('answers 502 when the products cannot be read', async () => {
    jest.mocked(getCart).mockResolvedValue(null);

    const res = await call({}, undefined);

    expect(res.status).toHaveBeenCalledWith(502);
  });
});
