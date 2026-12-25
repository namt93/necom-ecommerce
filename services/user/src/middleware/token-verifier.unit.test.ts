import express from 'express';
import request from 'supertest';

import { AUDIENCE, type AuthServer, startAuthServer } from '../test/auth-server.js';

import { authErrorHandler } from './auth-error-handler.js';
import { requireSub } from './require-sub.js';

let authServer: AuthServer;
let app: express.Express;

beforeAll(async () => {
  authServer = await startAuthServer();
  jest.doMock('../config.js', () => ({
    config: { auth0: { issuerBaseUrl: authServer.issuer, audience: AUDIENCE } },
  }));
  const { verifyToken } =
    jest.requireActual<typeof import('./token-verifier.js')>('./token-verifier.js');
  app = express();
  app.get('/private', verifyToken, (req, res) => {
    res.json({ sub: requireSub(req) });
  });
  app.use(authErrorHandler);
});

afterAll(async () => {
  await authServer.close();
});

const get = (authorization?: string) => {
  const req = request(app).get('/private');
  return authorization === undefined ? req : req.set('Authorization', authorization);
};

describe('verifyToken', () => {
  it('lets a valid token through', async () => {
    const res = await get(`Bearer ${authServer.signToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ sub: 'auth0|user-1' });
  });

  it.each([
    ['no token', () => undefined],
    ['a token that is not a JWT', () => 'Bearer not-a-jwt'],
    ['an expired token', () => `Bearer ${authServer.signToken({ exp: 1 })}`],
    ['another audience', () => `Bearer ${authServer.signToken({ aud: 'https://other.test' })}`],
    ['another issuer', () => `Bearer ${authServer.signToken({ iss: 'https://other.test/' })}`],
    ['a foreign signature', () => `Bearer ${authServer.signToken({}, authServer.foreignKey)}`],
    ['no sub', () => `Bearer ${authServer.signToken({ sub: undefined })}`],
  ])('rejects %s with a generic 401', async (_label, authorization) => {
    const res = await get(authorization());

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
    expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
  });
});
