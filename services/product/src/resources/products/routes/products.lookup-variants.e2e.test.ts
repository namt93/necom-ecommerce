import request from 'supertest';
import { app } from '../../../app.js';
import {
  createCategory,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';

const URL = '/api/products/variants/lookup';

describe('POST /api/products/variants/lookup', () => {
  setupCatalogSchema();

  it('responds 200 with the variant details', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo thun', slug: 'ao-thun' });
    const variantId = await createVariant({ productId, price: 250000, salePrice: 199000 });

    const res = await request(app)
      .post(URL)
      .send({ ids: [variantId] });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      items: [
        {
          id: variantId,
          productSlug: 'ao-thun',
          productName: 'Áo thun',
          name: expect.any(String),
          sku: expect.any(String),
          price: 250000,
          salePrice: 199000,
          inStock: true,
          imagePath: null,
        },
      ],
    });
  });

  it('responds 400 to an empty list', async () => {
    const res = await request(app).post(URL).send({ ids: [] });

    expect(res.status).toBe(400);
  });
});
