import request from 'supertest';
import { app } from '../../../app.js';
import { sequelize } from '../../../db.js';
import {
  createCategory,
  createImage,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';

const SEARCH_URL = '/api/products/search';

type Item = {
  name: string;
  price: number | null;
  salePrice: number | null;
  inStock: boolean;
};

const names = (items: Item[]): string[] => items.map((item) => item.name);

describe('v1:integration:products search', () => {
  setupCatalogSchema();

  const search = (body: unknown) =>
    request(app)
      .post(SEARCH_URL)
      .send(body as object);

  it('responds 200 with an empty page for an empty catalog', async () => {
    const response = await search({});

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 0,
      offset: 0,
      limit: 20,
      items: [],
    });
  });

  it('returns the same item shape as the list', async () => {
    const categoryId = await createCategory({ name: 'Shirts', slug: 'shirts' });
    const productId = await createProduct({ categoryId, name: 'Shirt' });
    await createVariant({ productId, price: 300000, salePrice: 250000 });
    await createImage({ productId, path: 'images/shirt.jpg' });

    const response = await search({});
    const list = await request(app).get('/api/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 1,
      offset: 0,
      limit: 20,
      items: [
        {
          id: productId,
          name: 'Shirt',
          category: { id: categoryId, name: 'Shirts', slug: 'shirts' },
          imagePath: 'images/shirt.jpg',
          price: 300000,
          salePrice: 250000,
          inStock: true,
        },
      ],
    });
    expect(response.body).toEqual(list.body);
  });

  describe('filters in the body', () => {
    it('filters by price range on the price the card shows', async () => {
      const categoryId = await createCategory();
      for (const [name, price] of [
        ['Cheap', 100000],
        ['Mid', 300000],
        ['Dear', 600000],
      ] as const) {
        const productId = await createProduct({ categoryId, name });
        await createVariant({ productId, price });
      }

      const response = await search({
        minPrice: 200000,
        maxPrice: 400000,
        orderBy: 'name',
        sort: 'asc',
      });

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(1);
      expect(names(response.body.items)).toEqual(['Mid']);
    });

    it('filters on sale', async () => {
      const categoryId = await createCategory();
      const sale = await createProduct({ categoryId, name: 'Sale' });
      await createVariant({
        productId: sale,
        price: 200000,
        salePrice: 150000,
      });
      const plain = await createProduct({ categoryId, name: 'Plain' });
      await createVariant({ productId: plain, price: 200000 });

      const response = await search({ onSale: true });

      expect(names(response.body.items)).toEqual(['Sale']);
      expect(response.body.items[0]).toMatchObject({
        price: 200000,
        salePrice: 150000,
      });
    });

    it('filters by option value ids and prices the matching variant', async () => {
      const categoryId = await createCategory();
      const sizeS = await createOptionValue('Size', 'S');
      const sizeM = await createOptionValue('Size', 'M');
      const productId = await createProduct({ categoryId, name: 'Two sizes' });
      await createVariant({
        productId,
        price: 100000,
        optionValueIds: [sizeS],
      });
      await createVariant({
        productId,
        price: 500000,
        optionValueIds: [sizeM],
      });

      const medium = await search({ options: [sizeM], minPrice: 400000 });
      const small = await search({ options: [sizeS], minPrice: 400000 });

      expect(names(medium.body.items)).toEqual(['Two sizes']);
      expect(medium.body.items[0]).toMatchObject({ price: 500000 });
      expect(small.body.items).toEqual([]);
      expect(small.body.total).toBe(0);
    });

    it('requires size and colour on the same variant', async () => {
      const categoryId = await createCategory();
      const sizeM = await createOptionValue('Size', 'M');
      const sizeL = await createOptionValue('Size', 'L');
      const black = await createOptionValue('Colour', 'Black');
      const white = await createOptionValue('Colour', 'White');
      const split = await createProduct({ categoryId, name: 'Split' });
      await createVariant({
        productId: split,
        price: 1,
        optionValueIds: [sizeM, white],
      });
      await createVariant({
        productId: split,
        price: 1,
        optionValueIds: [sizeL, black],
      });
      const match = await createProduct({ categoryId, name: 'Match' });
      await createVariant({
        productId: match,
        price: 1,
        optionValueIds: [sizeM, black],
      });

      const response = await search({ options: [sizeM, black] });

      expect(names(response.body.items)).toEqual(['Match']);
    });

    it('hides a sold-out product once a size is chosen but not before', async () => {
      const categoryId = await createCategory();
      const sizeM = await createOptionValue('Size', 'M');
      const productId = await createProduct({ categoryId, name: 'Sold out' });
      await createVariant({
        productId,
        price: 100000,
        stock: 0,
        optionValueIds: [sizeM],
      });

      const all = await search({});
      const sized = await search({ options: [sizeM] });

      expect(names(all.body.items)).toEqual(['Sold out']);
      expect(all.body.items[0]).toMatchObject({
        price: 100000,
        inStock: false,
      });
      expect(sized.body.items).toEqual([]);
    });

    it('ignores option ids that do not exist', async () => {
      const categoryId = await createCategory();
      const sizeM = await createOptionValue('Size', 'M');
      const productId = await createProduct({ categoryId, name: 'M only' });
      await createVariant({
        productId,
        price: 100000,
        optionValueIds: [sizeM],
      });
      const other = await createProduct({ categoryId, name: 'No sizes' });
      await createVariant({ productId: other, price: 100000 });

      const onlyUnknown = await search({ options: [999999] });
      const mixed = await search({ options: [sizeM, 999999] });

      expect(onlyUnknown.body.total).toBe(2);
      expect(names(mixed.body.items)).toEqual(['M only']);
    });

    it('combines every filter with category, name search and paging', async () => {
      const shirts = await createCategory({ slug: 'shirts' });
      const jackets = await createCategory({ slug: 'jackets' });
      const sizeM = await createOptionValue('Size', 'M');
      for (const [categoryId, name, price] of [
        [shirts, 'Blue shirt A', 200000],
        [shirts, 'Blue shirt B', 250000],
        [shirts, 'Blue shirt C', 900000],
        [shirts, 'Red shirt', 220000],
        [jackets, 'Blue jacket', 230000],
      ] as const) {
        const productId = await createProduct({ categoryId, name });
        await createVariant({ productId, price, optionValueIds: [sizeM] });
      }

      const response = await search({
        categoryId: shirts,
        search: 'blue',
        minPrice: 100000,
        maxPrice: 500000,
        options: [sizeM],
        orderBy: 'name',
        sort: 'asc',
        limit: 1,
        offset: 1,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ total: 2, offset: 1, limit: 1 });
      expect(names(response.body.items)).toEqual(['Blue shirt B']);
    });

    it('returns an empty page with the real total past the end', async () => {
      const categoryId = await createCategory();
      const productId = await createProduct({ categoryId, name: 'A' });
      await createVariant({ productId, price: 100000 });

      const response = await search({ maxPrice: 200000, offset: 40 });

      expect(response.body).toEqual({
        total: 1,
        offset: 40,
        limit: 20,
        items: [],
      });
    });

    it('treats an empty options list as no option filter', async () => {
      const categoryId = await createCategory();
      const sizeM = await createOptionValue('Size', 'M');
      const sized = await createProduct({ categoryId, name: 'Sized' });
      await createVariant({
        productId: sized,
        price: 100000,
        optionValueIds: [sizeM],
      });
      const plain = await createProduct({ categoryId, name: 'Plain' });
      await createVariant({ productId: plain, price: 100000 });

      const response = await search({ options: [] });
      const unfiltered = await search({});

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(2);
      expect(response.body).toEqual(unfiltered.body);
    });

    it('treats search characters literally', async () => {
      const categoryId = await createCategory();
      await createProduct({ categoryId, name: 'Giảm 50%' });
      await createProduct({ categoryId, name: 'Áo thun' });

      const response = await search({ search: '%' });

      expect(names(response.body.items)).toEqual(['Giảm 50%']);
    });
  });

  describe('invalid body', () => {
    it.each([
      [{ limit: 0 }, 'limit'],
      [{ limit: 101 }, 'limit'],
      [{ limit: '5' }, 'limit'],
      [{ offset: -1 }, 'offset'],
      [{ categoryId: 'abc' }, 'categoryId'],
      [{ search: '' }, 'search'],
      [{ minPrice: -1 }, 'minPrice'],
      [{ maxPrice: 1_000_000_001 }, 'maxPrice'],
      [{ minPrice: '100' }, 'minPrice'],
      [{ options: '2,5' }, 'options'],
      [{ options: [0] }, 'options.0'],
      [{ options: [1.5] }, 'options.0'],
      [{ onSale: false }, 'onSale'],
      [{ onSale: 'true' }, 'onSale'],
      [{ orderBy: 'price' }, 'orderBy'],
      [{ sort: 'up' }, 'sort'],
    ])('responds 400 for %j', async (body, field) => {
      const response = await search(body);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request body');
      expect(response.body.details).toEqual([
        { field, message: expect.any(String) },
      ]);
    });

    it('responds 400 for more than 20 option ids', async () => {
      const response = await search({
        options: Array.from({ length: 21 }, (_, index) => index + 1),
      });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([
        { field: 'options', message: expect.any(String) },
      ]);
    });

    it('responds 400 when minPrice is above maxPrice', async () => {
      const response = await search({ minPrice: 500000, maxPrice: 100000 });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([
        {
          field: 'maxPrice',
          message: 'Must be greater than or equal to minPrice',
        },
      ]);
    });

    it('responds 400 and names every unknown field', async () => {
      const response = await search({ foo: 1, size: 'M' });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([
        { field: 'foo', message: 'Unknown parameter' },
        { field: 'size', message: 'Unknown parameter' },
      ]);
    });

    it('responds 400 for a body that is not an object', async () => {
      const response = await request(app)
        .post(SEARCH_URL)
        .set('content-type', 'application/json')
        .send('[1,2]');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request body');
    });
  });

  describe('query string', () => {
    it('rejects a filter sent in the query string instead of ignoring it', async () => {
      const categoryId = await createCategory();
      const productId = await createProduct({ categoryId, name: 'Cheap' });
      await createVariant({ productId, price: 100000 });

      const unfiltered = await search({});
      const response = await request(app)
        .post(`${SEARCH_URL}?minPrice=999999999`)
        .send({});

      expect(unfiltered.body.total).toBe(1);
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Invalid query parameters',
        details: [{ field: 'minPrice', message: 'Unknown parameter' }],
      });
    });

    it('rejects any query parameter and names each one', async () => {
      const response = await request(app)
        .post(`${SEARCH_URL}?foo=1&bar=2`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([
        { field: 'foo', message: 'Unknown parameter' },
        { field: 'bar', message: 'Unknown parameter' },
      ]);
    });

    it('reports a bad query string before a bad body', async () => {
      const response = await request(app)
        .post(`${SEARCH_URL}?foo=1`)
        .send({ limit: 0 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid query parameters');
    });
  });

  describe('request body handling', () => {
    it('responds 400 for malformed JSON without echoing the body', async () => {
      const response = await request(app)
        .post(SEARCH_URL)
        .set('content-type', 'application/json')
        .send('{"minPrice": 100, secret-value');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid request body' });
      expect(response.text).not.toContain('secret-value');
    });

    it('responds 400 when there is no JSON body', async () => {
      const response = await request(app).post(SEARCH_URL);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request body');
    });

    it('responds 400 when the body is sent as plain text', async () => {
      const response = await request(app)
        .post(SEARCH_URL)
        .set('content-type', 'text/plain')
        .send('{"maxPrice": 1}');

      expect(response.status).toBe(400);
    });

    it('responds 415 for an unsupported charset without logging an error', async () => {
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const response = await request(app)
        .post(SEARCH_URL)
        .set('content-type', 'application/json; charset=latin1')
        .send('{}');

      expect(response.status).toBe(415);
      expect(response.body).toEqual({ error: 'Unsupported media type' });
      expect(consoleError).not.toHaveBeenCalled();
    });

    it('responds 415 for an unsupported content encoding without logging an error', async () => {
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const response = await request(app)
        .post(SEARCH_URL)
        .set('content-type', 'application/json')
        .set('content-encoding', 'compress')
        .send('{}');

      expect(response.status).toBe(415);
      expect(response.body).toEqual({ error: 'Unsupported media type' });
      expect(consoleError).not.toHaveBeenCalled();
    });

    it('responds 413 for a body larger than 10 kb', async () => {
      const response = await request(app)
        .post(SEARCH_URL)
        .send({ search: 'a'.repeat(11 * 1024) });

      expect(response.status).toBe(413);
      expect(response.body).toEqual({ error: 'Request body too large' });
    });

    it('has no GET route on the search path', async () => {
      const response = await request(app).get(SEARCH_URL);

      expect(response.status).toBe(404);
    });
  });

  describe('when the database fails', () => {
    it('responds 500 with a generic message and no SQL', async () => {
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      jest
        .spyOn(sequelize, 'query')
        .mockRejectedValue(new Error('relation "products" does not exist'));

      const response = await search({ options: [1], search: 'secret term' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Internal server error' });
      expect(response.text).not.toMatch(/relation|products|secret term|SELECT/);
      expect(consoleError).toHaveBeenCalledTimes(1);
    });
  });
});
