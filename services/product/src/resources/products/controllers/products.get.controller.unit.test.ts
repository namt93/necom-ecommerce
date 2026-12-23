import type { Request, Response } from 'express';
import { getProduct } from '../services/products.get.service.js';
import type { ProductDetail } from '../services/products.get.service.js';
import { getProductHandler } from './products.get.controller.js';

jest.mock('../services/products.get.service.js', () => ({
  getProduct: jest.fn(),
}));

const SLUG = 'ao-thun-basic';

describe('getProductHandler', () => {
  const product: ProductDetail = {
    id: '0b6f2f0e-6c3c-4f4e-9a55-3f1f1f1f1f1f',
    slug: SLUG,
    name: 'Áo thun',
    description: null,
    category: { id: 'c-1', name: 'Áo thun nam', slug: 'ao-thun-nam' },
    images: [],
    options: [],
    variants: [],
  };
  const mockGetProduct = jest.mocked(getProduct);
  let mockResponse: { status: jest.Mock; json: jest.Mock };

  const run = (params: Request['params']) =>
    getProductHandler({ params } as Request, mockResponse as unknown as Response);

  beforeEach(() => {
    jest.clearAllMocks();
    mockResponse = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    mockGetProduct.mockResolvedValue(product);
  });

  it('passes the slug to the service and responds with the product', async () => {
    await run({ slug: SLUG });

    expect(mockGetProduct).toHaveBeenCalledWith(SLUG);
    expect(mockResponse.json).toHaveBeenCalledWith(product);
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('responds 404 when the service finds no product', async () => {
    mockGetProduct.mockResolvedValue(null);

    await run({ slug: SLUG });

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Product not found' });
  });

  it('responds 400 with the field details for a slug that is not valid', async () => {
    await run({ slug: 'Not A Slug' });

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid path parameters',
      details: [{ field: 'slug', message: expect.any(String) }],
    });
    expect(mockGetProduct).not.toHaveBeenCalled();
  });
});
