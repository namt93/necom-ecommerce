import type { Request, Response } from 'express';
import { removeItem } from '../services/cart.service.js';
import { deleteCartItemHandler } from './cart.items.delete.controller.js';

jest.mock('../services/cart.service.js', () => ({ removeItem: jest.fn() }));
jest.mock('../../../middleware/require-sub.js', () => ({ requireSub: () => 'user' }));

const ID = '6f1c2a34-9d8b-4c1e-8f2a-1b3c4d5e6f70';

const call = async (params: Record<string, string>, body: unknown) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn(), end: jest.fn() };
  await deleteCartItemHandler({ params, body } as Request, res as Partial<Response> as Response);
  return res;
};

describe('deleteCartItemHandler', () => {
  it('answers 204 once the line is removed', async () => {
    jest.mocked(removeItem).mockResolvedValue(true);

    const res = await call({ id: ID }, undefined);

    expect(removeItem).toHaveBeenCalledWith('user', ID);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalled();
  });

  it('answers 404 for a line that is not found', async () => {
    jest.mocked(removeItem).mockResolvedValue(false);

    const res = await call({ id: ID }, undefined);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('answers 400 for a bad id', async () => {
    const res = await call({ id: '1' }, undefined);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(removeItem).not.toHaveBeenCalled();
  });
});
