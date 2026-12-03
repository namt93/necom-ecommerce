import type { Request, Response } from 'express';
import { listProducts } from '../services/products.service.js';
import { listProductsHandler } from './products.list.controller.js';

jest.mock('../services/products.service.js', () => ({
  listProducts: jest.fn(),
}));

describe('listProductsHandler', () => {
  const response = { total: 1, offset: 0, limit: 20, items: [] };
  const mockListProducts = jest.mocked(listProducts);
  let mockResponse: {
    status: jest.Mock;
    json: jest.Mock;
  };

  const run = (query: unknown) =>
    listProductsHandler(
      { query } as unknown as Request,
      mockResponse as unknown as Response,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockResponse = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    mockListProducts.mockResolvedValue(response);
  });

  it('passes the parsed query with the defaults to the service', async () => {
    await run({ limit: '5', search: ' áo ' });

    expect(mockListProducts).toHaveBeenCalledWith({
      limit: 5,
      offset: 0,
      search: 'áo',
      orderBy: 'createdAt',
      sort: 'desc',
    });
  });

  it('responds with the service result', async () => {
    await run({});

    expect(mockResponse.json).toHaveBeenCalledWith(response);
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('responds 400 with the field details for an invalid query', async () => {
    await run({ limit: '0' });

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid query parameters',
      details: [
        {
          field: 'limit',
          message: 'Too small: expected number to be >=1',
        },
      ],
    });
    expect(mockListProducts).not.toHaveBeenCalled();
  });

  it('reports each unknown parameter by name', async () => {
    await run({ foo: '1', minPrice: '100' });

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid query parameters',
      details: [
        { field: 'foo', message: 'Unknown parameter' },
        { field: 'minPrice', message: 'Unknown parameter' },
      ],
    });
  });

  it('lets a service failure propagate instead of responding', async () => {
    mockListProducts.mockRejectedValue(new Error('db down'));

    await expect(run({})).rejects.toThrow('db down');
    expect(mockResponse.json).not.toHaveBeenCalled();
  });
});
