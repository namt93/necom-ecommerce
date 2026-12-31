import type { Request, Response } from 'express';
import { addItem } from '../services/cart.service.js';
import { createCartItemHandler } from './cart.items.create.controller.js';

jest.mock('../services/cart.service.js', () => ({ addItem: jest.fn() }));
jest.mock('../../../middleware/require-sub.js', () => ({ requireSub: () => 'user' }));

const ID = '6f1c2a34-9d8b-4c1e-8f2a-1b3c4d5e6f70';

const call = async (params: Record<string, string>, body: unknown) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn(), end: jest.fn() };
  await createCartItemHandler({ params, body } as Request, res as Partial<Response> as Response);
  return res;
};

describe('createCartItemHandler', () => {
  const body = { variantId: ID, quantity: 1 };

  it('sends the line', async () => {
    const line = { id: ID, variantId: ID, quantity: 1 };
    jest.mocked(addItem).mockResolvedValue({ line });

    const res = await call({}, body);

    expect(addItem).toHaveBeenCalledWith('user', body);
    expect(res.json).toHaveBeenCalledWith(line);
  });

  it('sends the failure', async () => {
    jest.mocked(addItem).mockResolvedValue({ failure: 'out-of-stock' });

    const res = await call({}, body);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'Out of stock' });
  });

  it('answers 400 for a bad body', async () => {
    const res = await call({}, { variantId: ID, quantity: 0 });

    expect(res.status).toHaveBeenCalledWith(400);
    expect(addItem).not.toHaveBeenCalled();
  });
});
