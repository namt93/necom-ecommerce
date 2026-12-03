import type { Request, Response } from 'express';
import { searchProducts } from '../services/products.service.js';
import { searchProductsHandler } from './products.search.controller.js';

jest.mock('../services/products.service.js', () => ({
  searchProducts: jest.fn(),
}));

describe('searchProductsHandler', () => {
  const response = { total: 1, offset: 0, limit: 20, items: [] };
  const mockSearchProducts = jest.mocked(searchProducts);
  let mockResponse: {
    status: jest.Mock;
    json: jest.Mock;
  };

  const run = (body: unknown, query: unknown = {}) =>
    searchProductsHandler(
      { body, query } as unknown as Request,
      mockResponse as unknown as Response,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockResponse = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    mockSearchProducts.mockResolvedValue(response);
  });

  it('passes the parsed body with the defaults to the service', async () => {
    await run({});

    expect(mockSearchProducts).toHaveBeenCalledWith({
      limit: 20,
      offset: 0,
      orderBy: 'createdAt',
      sort: 'desc',
    });
  });

  it('forwards every filter in the body to the service', async () => {
    const body = {
      limit: 10,
      offset: 20,
      categoryId: '3f2b8a52-6c1e-4d0a-9b57-2e8f4c1a7d90',
      search: 'áo',
      minPrice: 100000,
      maxPrice: 500000,
      options: [2, 5],
      onSale: true,
      orderBy: 'name',
      sort: 'asc',
    };

    await run(body);

    expect(mockSearchProducts).toHaveBeenCalledWith(body);
  });

  it('removes duplicate option ids before calling the service', async () => {
    await run({ options: [2, 2, 5] });

    expect(mockSearchProducts).toHaveBeenCalledWith(
      expect.objectContaining({ options: [2, 5] }),
    );
  });

  it('responds with the service result', async () => {
    await run({});

    expect(mockResponse.json).toHaveBeenCalledWith(response);
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('responds 400 with the field details for an invalid body', async () => {
    await run({ minPrice: 500000, maxPrice: 100000, options: [0] });

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid request body',
      details: [
        { field: 'options.0', message: expect.any(String) },
        {
          field: 'maxPrice',
          message: 'Must be greater than or equal to minPrice',
        },
      ],
    });
    expect(mockSearchProducts).not.toHaveBeenCalled();
  });

  it('responds 400 when the body is missing', async () => {
    await run(undefined);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Invalid request body' }),
    );
    expect(mockSearchProducts).not.toHaveBeenCalled();
  });

  it('reports each unknown field by name', async () => {
    await run({ foo: 1, size: 'M' });

    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid request body',
      details: [
        { field: 'foo', message: 'Unknown parameter' },
        { field: 'size', message: 'Unknown parameter' },
      ],
    });
  });

  it('responds 400 for a query parameter and does not read the body', async () => {
    await run({ minPrice: 100000 }, { minPrice: '100000' });

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid query parameters',
      details: [{ field: 'minPrice', message: 'Unknown parameter' }],
    });
    expect(mockSearchProducts).not.toHaveBeenCalled();
  });

  it('lets a service failure propagate instead of responding', async () => {
    mockSearchProducts.mockRejectedValue(new Error('db down'));

    await expect(run({})).rejects.toThrow('db down');
    expect(mockResponse.json).not.toHaveBeenCalled();
  });
});
