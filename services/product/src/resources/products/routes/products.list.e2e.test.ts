import request from 'supertest';
import { app } from '../../../app.js';
import {
  createCategory,
  createImage,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';

const PRODUCTS_URL = '/api/products';

describe('v1:integration:products list', () => {
  setupCatalogSchema();

  it('responds 200 with an empty page for an empty catalog', async () => {
    const response = await request(app).get(PRODUCTS_URL);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 0,
      offset: 0,
      limit: 20,
      items: [],
    });
  });

  it('lists a product with its category, image, price and stock', async () => {
    const categoryId = await createCategory({
      name: 'Áo thun nam',
      slug: 'ao-thun-nam',
    });
    const productId = await createProduct({
      categoryId,
      name: 'Áo thun basic',
    });
    await createVariant({
      productId,
      price: 250000,
      salePrice: 199000,
      stock: 3,
    });
    await createVariant({ productId, price: 300000, stock: 0 });
    await createImage({ productId, path: 'images/second.jpg', position: 1 });
    await createImage({ productId, path: 'images/first.jpg', position: 0 });

    const response = await request(app).get(PRODUCTS_URL);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 1,
      offset: 0,
      limit: 20,
      items: [
        {
          id: productId,
          name: 'Áo thun basic',
          category: {
            id: categoryId,
            name: 'Áo thun nam',
            slug: 'ao-thun-nam',
          },
          imagePath: 'images/first.jpg',
          price: 250000,
          salePrice: 199000,
          inStock: true,
        },
      ],
    });
  });

  it('shows null prices and a null image for a product without variants or images', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Bare' });

    const response = await request(app).get(PRODUCTS_URL);

    expect(response.body.items[0]).toMatchObject({
      name: 'Bare',
      imagePath: null,
      price: null,
      salePrice: null,
      inStock: false,
    });
  });

  it('does not return the description or any other field', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Áo' });

    const response = await request(app).get(PRODUCTS_URL);

    expect(Object.keys(response.body.items[0]).sort()).toEqual([
      'category',
      'id',
      'imagePath',
      'inStock',
      'name',
      'price',
      'salePrice',
    ]);
  });

  it('leaves out inactive products', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Active' });
    await createProduct({ categoryId, name: 'Hidden', isActive: false });

    const response = await request(app).get(PRODUCTS_URL);

    expect(response.body.total).toBe(1);
    expect(
      response.body.items.map((item: { name: string }) => item.name),
    ).toEqual(['Active']);
  });

  it('paginates with limit and offset and keeps the real total', async () => {
    const categoryId = await createCategory();
    for (const name of ['A', 'B', 'C', 'D', 'E']) {
      await createProduct({ categoryId, name });
    }

    const response = await request(app)
      .get(PRODUCTS_URL)
      .query({ limit: 2, offset: 2, orderBy: 'name', sort: 'asc' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ total: 5, offset: 2, limit: 2 });
    expect(
      response.body.items.map((item: { name: string }) => item.name),
    ).toEqual(['C', 'D']);
  });

  it('returns an empty page with the real total past the end', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'A' });

    const response = await request(app).get(PRODUCTS_URL).query({ offset: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 1,
      offset: 50,
      limit: 20,
      items: [],
    });
  });

  it('filters by category and by name', async () => {
    const shirts = await createCategory({ slug: 'shirts' });
    const jackets = await createCategory({ slug: 'jackets' });
    await createProduct({ categoryId: shirts, name: 'Blue shirt' });
    await createProduct({ categoryId: shirts, name: 'Red shirt' });
    await createProduct({ categoryId: jackets, name: 'Blue jacket' });

    const byCategory = await request(app)
      .get(PRODUCTS_URL)
      .query({ categoryId: shirts });
    const byName = await request(app)
      .get(PRODUCTS_URL)
      .query({ search: 'BLUE' });
    const both = await request(app)
      .get(PRODUCTS_URL)
      .query({ categoryId: shirts, search: 'blue' });

    expect(byCategory.body.total).toBe(2);
    expect(byName.body.total).toBe(2);
    expect(both.body.items.map((item: { name: string }) => item.name)).toEqual([
      'Blue shirt',
    ]);
  });

  it('orders by name in either direction', async () => {
    const categoryId = await createCategory();
    for (const name of ['B', 'A', 'C'])
      await createProduct({ categoryId, name });

    const asc = await request(app)
      .get(PRODUCTS_URL)
      .query({ orderBy: 'name', sort: 'asc' });
    const desc = await request(app)
      .get(PRODUCTS_URL)
      .query({ orderBy: 'name', sort: 'desc' });

    expect(asc.body.items.map((item: { name: string }) => item.name)).toEqual([
      'A',
      'B',
      'C',
    ]);
    expect(desc.body.items.map((item: { name: string }) => item.name)).toEqual([
      'C',
      'B',
      'A',
    ]);
  });

  describe('invalid query', () => {
    it.each([
      ['limit=0', 'limit'],
      ['limit=101', 'limit'],
      ['limit=abc', 'limit'],
      ['offset=-1', 'offset'],
      ['categoryId=abc', 'categoryId'],
      ['search=', 'search'],
      ['orderBy=price', 'orderBy'],
      ['sort=up', 'sort'],
      ['limit=1&limit=2', 'limit'],
    ])('responds 400 for %s', async (queryString, field) => {
      const response = await request(app).get(`${PRODUCTS_URL}?${queryString}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid query parameters');
      expect(response.body.details).toEqual([
        { field, message: expect.any(String) },
      ]);
    });

    it.each([
      'foo=bar',
      'minPrice=100',
      'maxPrice=100',
      'options=1',
      'onSale=true',
    ])(
      'responds 400 and names the unknown parameter in %s',
      async (queryString) => {
        const response = await request(app).get(
          `${PRODUCTS_URL}?${queryString}`,
        );
        const [name] = queryString.split('=');

        expect(response.status).toBe(400);
        expect(response.body.details).toEqual([
          { field: name, message: 'Unknown parameter' },
        ]);
      },
    );

    it('reports every problem at once', async () => {
      const response = await request(app).get(
        `${PRODUCTS_URL}?limit=0&offset=-1&foo=1`,
      );

      expect(response.status).toBe(400);
      expect(
        response.body.details.map((detail: { field: string }) => detail.field),
      ).toEqual(['limit', 'offset', 'foo']);
    });
  });

  it('no longer serves the filters endpoint', async () => {
    const response = await request(app).get(`${PRODUCTS_URL}/filters`);

    expect(response.status).toBe(404);
  });

  it('responds to the health check', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'product' });
  });
});
