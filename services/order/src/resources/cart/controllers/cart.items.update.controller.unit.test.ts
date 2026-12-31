import type { Request, Response } from 'express';
import { changeItemQuantity } from '../services/cart.service.js';
import { updateCartItemHandler } from './cart.items.update.controller.js';

jest.mock('../services/cart.service.js', () => ({ changeItemQuantity: jest.fn() }));
jest.mock('../../../middleware/require-sub.js', () => ({ requireSub: () => 'user' }));

const ID = '6f1c2a34-9d8b-4c1e-8f2a-1b3c4d5e6f70';

const call = async (params: Record<string, string>, body: unknown) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn(), end: jest.fn() };
  await updateCartItemHandler({ params, body } as Request, res as Partial<Response> as Response);
  return res;
};

describe('updateCartItemHandler', () => {
  it('sends the updated line', async () => {
    const line = { id: ID, variantId: ID, quantity: 3 };
    jest.mocked(changeItemQuantity).mockResolvedValue(line);

    const res = await call({ id: ID }, { quantity: 3 });

    expect(changeItemQuantity).toHaveBeenCalledWith('user', ID, 3);
    expect(res.json).toHaveBeenCalledWith(line);
  });

  it('answers 404 for a line that is not found', async () => {
    jest.mocked(changeItemQuantity).mockResolvedValue(null);

    const res = await call({ id: ID }, { quantity: 3 });

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it.each([
    ['id', '1', 3],
    ['body', ID, 100],
  ])('answers 400 for a bad %s', async (_label, id, quantity) => {
    const res = await call({ id }, { quantity });

    expect(res.status).toHaveBeenCalledWith(400);
    expect(changeItemQuantity).not.toHaveBeenCalled();
  });
});
