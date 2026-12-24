import request from 'supertest';
import { app } from '../../../app.js';
import {
  createCategory,
  createImage,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';
import { sequelize } from '../../../db.js';

const PRODUCTS_URL = '/api/products';

describe('v1:integration:products get', () => {
  setupCatalogSchema();

  it('responds 200 with the product, images, options and variants', async () => {
    const categoryId = await createCategory({ name: 'Áo thun nam', slug: 'ao-thun-nam' });
    const productId = await createProduct({
      categoryId,
      name: 'Áo thun basic',
      slug: 'ao-thun-basic',
    });
    await sequelize.query('UPDATE products SET description = :description WHERE id = :productId', {
      replacements: { description: 'Mềm, thoáng mát', productId },
    });
    const sizeS = await createOptionValue('Size', 'S');
    const sizeM = await createOptionValue('Size', 'M');
    const black = await createOptionValue('Màu sắc', 'Đen', '#1A1A1A');
    const inStockId = await createVariant({
      productId,
      price: 250000,
      salePrice: 199000,
      stock: 3,
      optionValueIds: [sizeS, black],
    });
    const soldOutId = await createVariant({
      productId,
      price: 250000,
      stock: 0,
      optionValueIds: [sizeM, black],
    });
    await createImage({ productId, path: 'images/second.jpg', position: 1 });
    await createImage({
      productId,
      path: 'images/first.jpg',
      position: 0,
      optionValueId: black,
    });

    const response = await request(app).get(`${PRODUCTS_URL}/ao-thun-basic`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: productId,
      slug: 'ao-thun-basic',
      name: 'Áo thun basic',
      description: 'Mềm, thoáng mát',
      category: { id: categoryId, name: 'Áo thun nam', slug: 'ao-thun-nam' },
      images: [
        { path: 'images/first.jpg', optionValueId: black },
        { path: 'images/second.jpg', optionValueId: null },
      ],
      options: [
        {
          id: expect.any(Number),
          name: 'Size',
          values: [
            { id: sizeS, value: 'S', hexCode: null },
            { id: sizeM, value: 'M', hexCode: null },
          ],
        },
        {
          id: expect.any(Number),
          name: 'Màu sắc',
          values: [{ id: black, value: 'Đen', hexCode: '#1A1A1A' }],
        },
      ],
      variants: expect.arrayContaining([
        {
          id: inStockId,
          sku: expect.any(String),
          price: 250000,
          salePrice: 199000,
          inStock: true,
          optionValueIds: expect.arrayContaining([sizeS, black]),
        },
        {
          id: soldOutId,
          sku: expect.any(String),
          price: 250000,
          salePrice: null,
          inStock: false,
          optionValueIds: expect.arrayContaining([sizeM, black]),
        },
      ]),
    });
    expect(response.body.variants).toHaveLength(2);
  });

  it('responds 200 with empty lists for a product without images or variants', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Áo trơn', slug: 'ao-tron' });

    const response = await request(app).get(`${PRODUCTS_URL}/ao-tron`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      description: null,
      images: [],
      options: [],
      variants: [],
    });
  });

  it('does not find a product by its uuid', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });

    const response = await request(app).get(`${PRODUCTS_URL}/${productId}`);

    expect(response.status).toBe(404);
  });

  it('responds 404 for an inactive product', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Ẩn', slug: 'an', isActive: false });

    const response = await request(app).get(`${PRODUCTS_URL}/an`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product not found' });
  });

  it('responds 404 for an unknown slug', async () => {
    const response = await request(app).get(`${PRODUCTS_URL}/does-not-exist`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product not found' });
  });

  it('responds 400 for a slug that is not valid', async () => {
    const response = await request(app).get(`${PRODUCTS_URL}/Not-A-Slug`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid path parameters',
      details: [{ field: 'slug', message: expect.any(String) }],
    });
  });
});
