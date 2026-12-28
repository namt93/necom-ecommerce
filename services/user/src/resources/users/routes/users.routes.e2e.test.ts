import request from 'supertest';
import { User } from '../../../models/user.model.js';
import { startTestApp, type TestApp } from '../../../test/app.js';
import { setupUserSchema } from '../../../test/database.js';

const URL = '/api/users/me';
const SUB = 'auth0|abc';

let testApp: TestApp;

const getMe = () => request(testApp.app).get(URL).set('Authorization', testApp.bearer(SUB));

describe('GET /api/users/me', () => {
  setupUserSchema();

  beforeAll(async () => {
    testApp = await startTestApp();
  });

  afterAll(async () => {
    await testApp.authServer.close();
  });

  it('creates the user once and returns it afterwards', async () => {
    const mockFetch = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ email: 'an@example.com' })));

    const first = await getMe();
    const second = await getMe();

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ role: 'customer', email: 'an@example.com' });
    expect(second.body).toEqual(first.body);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    await expect(User.count({ where: { authId: SUB } })).resolves.toBe(1);
  });

  it('responds 401 without a token', async () => {
    const res = await request(testApp.app).get(URL);

    expect(res.status).toBe(401);
  });
});
