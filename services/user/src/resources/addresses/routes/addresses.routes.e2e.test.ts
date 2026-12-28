import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { UserAddress } from '../../../models/user-address.model.js';
import { startTestApp, type TestApp } from '../../../test/app.js';
import { setupUserSchema } from '../../../test/database.js';

const URL = '/api/addresses';
const SUB = 'auth0|abc';
const OTHER = 'auth0|other';
const INPUT = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};

let testApp: TestApp;

const api = (sub = SUB) => {
  const agent = request(testApp.app);
  const authorization = testApp.bearer(sub);
  return {
    list: (userId = sub) => agent.get(URL).query({ userId }).set('Authorization', authorization),
    create: (body: object = INPUT) =>
      agent.post(URL).set('Authorization', authorization).send(body),
    get: (id: string) => agent.get(`${URL}/${id}`).set('Authorization', authorization),
    update: (id: string, body: object) =>
      agent.patch(`${URL}/${id}`).set('Authorization', authorization).send(body),
    remove: (id: string) => agent.delete(`${URL}/${id}`).set('Authorization', authorization),
  };
};

const add = async (body: object = {}, sub = SUB): Promise<string> => {
  const res = await api(sub).create({ ...INPUT, ...body });
  expect(res.status).toBe(201);
  return (res.body as { id: string }).id;
};

const defaults = async (): Promise<string[]> =>
  (await UserAddress.findAll({ where: { userId: SUB, isDefault: true } })).map(({ id }) => id);

const fill = (count: number) =>
  UserAddress.bulkCreate(
    Array.from({ length: count }, (_, index) => ({
      ...INPUT,
      userId: SUB,
      isDefault: index === 0,
    }))
  );

describe('addresses routes', () => {
  setupUserSchema();

  beforeAll(async () => {
    testApp = await startTestApp();
  });

  afterAll(async () => {
    await testApp.authServer.close();
  });

  it.each([
    ['get', URL],
    ['post', URL],
    ['get', `${URL}/${randomUUID()}`],
    ['patch', `${URL}/${randomUUID()}`],
    ['delete', `${URL}/${randomUUID()}`],
  ] as const)('responds 401 to %s %s without a token', async (method, url) => {
    const res = await request(testApp.app)[method](url);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('does not parse the body of a request without a token', async () => {
    const res = await request(testApp.app)
      .post(URL)
      .set('Content-Type', 'application/json')
      .send('{"a":');

    expect(res.status).toBe(401);
  });

  it('creates an address and returns it without the user id', async () => {
    const res = await api().create();

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), ...INPUT, isDefault: true });
    const stored = await UserAddress.findOne({ where: { userId: SUB } });
    expect(stored?.id).toBe((res.body as { id: string }).id);
  });

  it("lists only the caller's addresses, default first and then newest", async () => {
    const first = await add();
    const second = await add();
    const third = await add();
    await add({}, OTHER);

    const res = await api().list();

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, offset: 0, limit: 20 });
    expect((res.body as { items: { id: string }[] }).items.map(({ id }) => id)).toEqual([
      first,
      third,
      second,
    ]);
  });

  it('responds 400 to a list without userId and 404 to another userId', async () => {
    const missing = await request(testApp.app).get(URL).set('Authorization', testApp.bearer(SUB));
    const foreign = await api().list(OTHER);

    expect(missing.status).toBe(400);
    expect(missing.body).toMatchObject({ error: 'Invalid query parameters' });
    expect(foreign.status).toBe(404);
  });

  it('gets and updates an own address', async () => {
    const id = await add();

    const updated = await api().update(id, { ward: '  Phường Hoàn Kiếm ' });
    const found = await api().get(id);

    expect(updated.status).toBe(200);
    expect(found.body).toEqual({ id, ...INPUT, ward: 'Phường Hoàn Kiếm', isDefault: true });
    expect(updated.body).toEqual(found.body);
  });

  it("treats another user's address like a missing one", async () => {
    const id = await add({}, OTHER);
    const calls = [
      api().get(id),
      api().update(id, { ward: 'Phường Hoàn Kiếm' }),
      api().remove(id),
      api().get(randomUUID()),
    ];

    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Address not found' });
    }
    const untouched = await api(OTHER).get(id);
    expect(untouched.body).toMatchObject({ ward: INPUT.ward });
  });

  it.each([
    ['an invalid body', () => api().create({ ...INPUT, phone: '123' }), 'Invalid request body'],
    ['a malformed id', () => api().get('42'), 'Invalid path parameters'],
    ['an empty patch', () => api().update(randomUUID(), {}), 'Invalid request body'],
  ])('responds 400 with details to %s', async (_label, send, error) => {
    const res = await send();

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error, details: expect.any(Array) });
  });

  it.each([
    ['malformed JSON', 'application/json', '{"a":', 400, 'Invalid request body'],
    [
      'an oversized body',
      'application/json',
      `"${'x'.repeat(11_000)}"`,
      413,
      'Request body too large',
    ],
    [
      'an unsupported charset',
      'application/json; charset=latin9',
      '{}',
      415,
      'Unsupported media type',
    ],
  ])('answers %s with a generic body', async (_label, type, body, status, error) => {
    const res = await request(testApp.app)
      .post(URL)
      .set('Authorization', testApp.bearer(SUB))
      .set('Content-Type', type)
      .send(body);

    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error });
  });

  it('moves the default when another address asks for it', async () => {
    const first = await add();
    const second = await add({ isDefault: true });
    await expect(defaults()).resolves.toEqual([second]);

    const res = await api().update(first, { isDefault: true });

    expect(res.body).toMatchObject({ isDefault: true });
    await expect(defaults()).resolves.toEqual([first]);
  });

  it('keeps the default when a later address does not ask for it', async () => {
    const first = await add();
    await add({ isDefault: false });

    await expect(defaults()).resolves.toEqual([first]);
  });

  it('refuses to unset the default', async () => {
    const id = await add();

    const res = await api().update(id, { isDefault: false });

    expect(res.status).toBe(400);
    await expect(defaults()).resolves.toEqual([id]);
  });

  it('makes the newest remaining address the default when the default is deleted', async () => {
    const first = await add();
    await add();
    const third = await add();

    const res = await api().remove(first);

    expect(res.status).toBe(204);
    await expect(defaults()).resolves.toEqual([third]);
  });

  it('keeps the default when another address is deleted, and allows deleting the last', async () => {
    const first = await add();
    const second = await add();

    await api().remove(second);
    await expect(defaults()).resolves.toEqual([first]);
    const res = await api().remove(first);

    expect(res.status).toBe(204);
    await expect(UserAddress.count()).resolves.toBe(0);
  });

  it('responds 409 to the 21st address, without affecting other users', async () => {
    await fill(19);
    await add();

    const res = await api().create({ ...INPUT, isDefault: true });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Address limit reached' });
    await expect(UserAddress.count({ where: { userId: SUB } })).resolves.toBe(20);
    await add({}, OTHER);
  });

  it.each([
    ['without asking for the default', {}],
    ['all asking for the default', { isDefault: true }],
  ])('creates exactly one default from concurrent creates %s', async (_label, extra) => {
    const responses = await Promise.all(
      Array.from({ length: 8 }, () => api().create({ ...INPUT, ...extra }))
    );

    expect(responses.map(({ status }) => status)).toEqual(Array(8).fill(201));
    await expect(defaults()).resolves.toHaveLength(1);
  });

  it('does not pass the limit with concurrent creates', async () => {
    await fill(18);

    const responses = await Promise.all(Array.from({ length: 6 }, () => api().create()));

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 201, 409, 409, 409, 409]);
    await expect(UserAddress.count()).resolves.toBe(20);
  });

  it('keeps one default through concurrent changes and deletes', async () => {
    const first = await add();
    const others = [await add(), await add(), await add()];

    const responses = await Promise.all([
      api().remove(first),
      ...others.map((id) => api().update(id, { isDefault: true })),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([204, 200, 200, 200]);
    await expect(defaults()).resolves.toHaveLength(1);
  });
});
