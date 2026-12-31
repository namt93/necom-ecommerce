import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { lookupVariants } from '../services/products.lookup-variants.service.js';
import { lookupVariantsHandler } from './products.lookup-variants.controller.js';

jest.mock('../services/products.lookup-variants.service.js', () => ({
  lookupVariants: jest.fn(),
}));

const call = async (body: unknown, query: unknown = {}) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await lookupVariantsHandler({ body, query } as Request, res as Partial<Response> as Response);
  return res;
};

describe('lookupVariantsHandler', () => {
  it('sends the variants that were found', async () => {
    const id = randomUUID();
    jest.mocked(lookupVariants).mockResolvedValue({ items: [] });

    const res = await call({ ids: [id] });

    expect(lookupVariants).toHaveBeenCalledWith([id]);
    expect(res.json).toHaveBeenCalledWith({ items: [] });
  });

  it.each([
    ['body', { ids: [] }, {}, 'Invalid request body'],
    ['query', { ids: [randomUUID()] }, { a: '1' }, 'Invalid query parameters'],
  ])('answers 400 for a bad %s', async (_label, body, query, error) => {
    const res = await call(body, query);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error }));
    expect(lookupVariants).not.toHaveBeenCalled();
  });
});
