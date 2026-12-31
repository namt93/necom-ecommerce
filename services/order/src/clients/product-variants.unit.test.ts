import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { fetchVariants } from './product-variants.js';

const variant = {
  id: randomUUID(),
  productSlug: 'ao-thun',
  productName: 'Áo thun',
  name: 'Đen / M',
  sku: 'AT-DEN-M',
  price: 250000,
  salePrice: null,
  inStock: true,
  imagePath: null,
};

const respond = (body: string, status = 200) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, { status }));

describe('fetchVariants', () => {
  let log: jest.SpyInstance;

  beforeEach(() => {
    config.productServiceUrl = 'http://product.test';
    log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('posts the ids to the product service and returns the variants', async () => {
    const fetchSpy = respond(JSON.stringify({ items: [variant] }));

    await expect(fetchVariants([variant.id])).resolves.toEqual([variant]);

    expect(fetchSpy).toHaveBeenCalledWith(
      new URL('http://product.test/api/products/variants/lookup'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [variant.id] }),
        signal: expect.any(AbortSignal),
      })
    );
  });

  it.each([
    ['an error status', '{}', 500, { reason: 'http-status', status: 500 }],
    ['a body that is not JSON', 'nope', 200, { reason: 'invalid-body' }],
    [
      'a variant without a price',
      JSON.stringify({ items: [{ ...variant, price: undefined }] }),
      200,
      { reason: 'invalid-body' },
    ],
  ])('returns null for %s', async (_label, body, status, details) => {
    respond(body, status);

    await expect(fetchVariants([variant.id])).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('product variant lookup failed', details);
  });

  it.each([
    ['an Error', new TypeError('connect refused'), 'TypeError'],
    ['another value', 'boom', 'unknown'],
  ])('returns null when the request fails with %s', async (_label, error, errorName) => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(error);

    await expect(fetchVariants([variant.id])).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('product variant lookup failed', {
      reason: 'request-failed',
      errorName,
    });
  });
});
