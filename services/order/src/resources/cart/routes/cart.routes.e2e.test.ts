import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import type { VariantSummary } from '../../../clients/product-variants.js';
import { config } from '../../../config.js';
import { startTestApp, type TestApp } from '../../../test/app.js';
import { setupOrderSchema } from '../../../test/database.js';

const CART_URL = '/api/cart';
const ITEMS_URL = '/api/cart/items';

const variant: VariantSummary = {
  id: randomUUID(),
  productSlug: 'ao-thun',
  productName: 'Áo thun',
  name: 'Đen / M',
  sku: 'AT-DEN-M',
  price: 250000,
  salePrice: 199000,
  inStock: true,
  imagePath: null,
};

describe('cart routes', () => {
  let testApp: TestApp;
  let productServer: Server;

  beforeAll(async () => {
    testApp = await startTestApp();
    productServer = createServer((_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ items: [variant] }));
    });
    await new Promise<void>((resolve) => productServer.listen(0, '127.0.0.1', resolve));
    const { port } = productServer.address() as AddressInfo;
    config.productServiceUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    productServer.closeAllConnections();
    productServer.close();
    await testApp.authServer.close();
  });

  setupOrderSchema();

  const as = (sub: string) => ({ Authorization: testApp.bearer(sub) });

  const add = (sub: string, body: object) =>
    request(testApp.app).post(ITEMS_URL).set(as(sub)).send(body);

  it.each([
    ['get', CART_URL],
    ['post', ITEMS_URL],
    ['patch', `${ITEMS_URL}/${randomUUID()}`],
    ['delete', `${ITEMS_URL}/${randomUUID()}`],
  ] as const)('answers %s %s without a token with 401', async (method, url) => {
    const res = await request(testApp.app)[method](url);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('adds, lists, changes and removes a line', async () => {
    const added = await add('auth0|a', { variantId: variant.id, quantity: 2 });
    expect(added.status).toBe(200);
    const { id } = added.body as { id: string };

    const changed = await request(testApp.app)
      .patch(`${ITEMS_URL}/${id}`)
      .set(as('auth0|a'))
      .send({ quantity: 3 });
    expect(changed.body).toEqual({ id, variantId: variant.id, quantity: 3 });

    const listed = await request(testApp.app).get(CART_URL).set(as('auth0|a'));
    expect(listed.body).toEqual({
      items: [{ id, variantId: variant.id, quantity: 3, variant }],
      subtotal: 597000,
    });

    const removed = await request(testApp.app).delete(`${ITEMS_URL}/${id}`).set(as('auth0|a'));
    expect(removed.status).toBe(204);
    const emptied = await request(testApp.app).get(CART_URL).set(as('auth0|a'));
    expect(emptied.body).toEqual({ items: [], subtotal: 0 });
  });

  it("hides another user's cart and lines", async () => {
    const added = await add('auth0|a', { variantId: variant.id, quantity: 1 });
    const { id } = added.body as { id: string };

    const listed = await request(testApp.app).get(CART_URL).set(as('auth0|b'));
    expect(listed.body).toEqual({ items: [], subtotal: 0 });

    const changed = await request(testApp.app)
      .patch(`${ITEMS_URL}/${id}`)
      .set(as('auth0|b'))
      .send({ quantity: 9 });
    expect(changed.status).toBe(404);

    const removed = await request(testApp.app).delete(`${ITEMS_URL}/${id}`).set(as('auth0|b'));
    expect(removed.status).toBe(404);
  });

  it('answers 404 for a variant the product service does not know', async () => {
    const res = await add('auth0|a', { variantId: randomUUID(), quantity: 1 });

    expect(res.status).toBe(404);
  });
});
