import { readFileSync } from 'node:fs';
import type { RequestHandler } from 'express';
import { load } from 'js-yaml';
import request from 'supertest';
import { z } from 'zod';
import { app } from './app.js';
import { listAddressesHandler } from './resources/addresses/controllers/addresses.list.controller.js';

jest.mock('./middleware/token-verifier.js', () => ({
  verifyToken: ((_req, _res, next) => next()) satisfies RequestHandler,
}));
jest.mock('./resources/users/controllers/users.me.controller.js', () => ({
  getMeHandler: jest.fn(),
}));
jest.mock('./resources/addresses/controllers/addresses.create.controller.js', () => ({
  createAddressHandler: jest.fn(),
}));
jest.mock('./resources/addresses/controllers/addresses.delete.controller.js', () => ({
  deleteAddressHandler: jest.fn(),
}));
jest.mock('./resources/addresses/controllers/addresses.get.controller.js', () => ({
  getAddressHandler: jest.fn(),
}));
jest.mock('./resources/addresses/controllers/addresses.list.controller.js', () => ({
  listAddressesHandler: jest.fn(),
}));
jest.mock('./resources/addresses/controllers/addresses.update.controller.js', () => ({
  updateAddressHandler: jest.fn(),
}));

const mockList = jest.mocked(listAddressesHandler);

const EXCLUDED_OPERATIONS = ['GET /health'];
const UNKNOWN_MOUNT = '/<unknown mount>';

const specSchema = z.object({
  servers: z.tuple([z.object({ url: z.string() })]),
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
});

const layerSchema = z.object({
  route: z
    .object({ path: z.string(), stack: z.array(z.object({ method: z.string() })) })
    .optional(),
  handle: z.unknown(),
  matchers: z.array(
    z.custom<(path: string) => false | { path: string }>((value) => typeof value === 'function')
  ),
});

const spec = specSchema.parse(
  load(readFileSync(require.resolve('@ecommerce/api-types/bundled.yml'), 'utf8'))
);

const specPaths = Object.entries(spec.paths).map(([path, item]) => ({
  path: `${spec.servers[0].url}${path}`,
  methods: Object.keys(item).filter((key) => key !== 'parameters'),
}));

const specOperations = specPaths.flatMap(({ path, methods }) =>
  methods.map((method) => `${method.toUpperCase()} ${path}`)
);

const mountCandidates = specPaths.flatMap(({ path }) =>
  path
    .split('/')
    .slice(1)
    .map((_, index, segments) => `/${segments.slice(0, index + 1).join('/')}`)
);

const nestedStack = (handle: unknown): unknown[] =>
  typeof handle === 'function' && 'stack' in handle && Array.isArray(handle.stack)
    ? handle.stack
    : [];

const findMountPath = (matchers: ((path: string) => false | { path: string })[]): string => {
  for (const candidate of mountCandidates) {
    for (const matcher of matchers) {
      const match = matcher(candidate);
      if (match) return match.path;
    }
  }
  return UNKNOWN_MOUNT;
};

const joinPaths = (prefix: string, path: string): string => (path === '/' ? prefix : prefix + path);

const collectOperations = (stack: unknown[], prefix: string): string[] =>
  stack.flatMap((item) => {
    const layer = layerSchema.parse(item);
    if (layer.route) {
      const { path, stack: handlers } = layer.route;
      return handlers.map(
        ({ method }) =>
          `${method.toUpperCase()} ${joinPaths(prefix, path).replace(/:(\w+)/g, '{$1}')}`
      );
    }
    const nested = nestedStack(layer.handle);
    return nested.length === 0
      ? []
      : collectOperations(nested, prefix + findMountPath(layer.matchers));
  });

const mountedOperations = collectOperations(app.router.stack, '').filter(
  (operation) => !EXCLUDED_OPERATIONS.includes(operation)
);

describe('app routes and the OpenAPI spec', () => {
  it('finds the routes of every router', () => {
    expect([...new Set(mountedOperations)].sort()).toEqual([
      'DELETE /api/addresses/{id}',
      'GET /api/addresses',
      'GET /api/addresses/{id}',
      'GET /api/users/me',
      'PATCH /api/addresses/{id}',
      'POST /api/addresses',
    ]);
  });

  it('has an operation in the spec for every mounted route', () => {
    expect(specOperations).toEqual(expect.arrayContaining(mountedOperations));
  });
});

describe('GET /health', () => {
  it('reports the user service as up', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'user' });
  });
});

describe('unexpected errors', () => {
  let log: jest.SpyInstance;

  beforeEach(() => {
    mockList.mockReset();
    log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('logs only the name and database codes, never the message or parameters', async () => {
    const error = Object.assign(new Error('Nguyễn Văn An 0901234567'), {
      name: 'SequelizeUniqueConstraintError',
      parameters: ['0901234567'],
      original: { code: '23505', constraint: 'some_idx', detail: '0901234567' },
    });
    mockList.mockRejectedValue(error);

    const res = await request(app).get('/api/addresses');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(log.mock.calls).toEqual([
      [
        'request failed',
        { name: 'SequelizeUniqueConstraintError', code: '23505', constraint: 'some_idx' },
      ],
    ]);
  });

  it('logs only the type of a thrown value that is not an Error', async () => {
    mockList.mockRejectedValue('0901234567');

    const res = await request(app).get('/api/addresses');

    expect(res.status).toBe(500);
    expect(log.mock.calls).toEqual([['request failed', { name: 'string' }]]);
  });

  it.each([
    [400, 'Invalid request body'],
    [413, 'Request body too large'],
    [415, 'Unsupported media type'],
  ])('answers an exposed %i with a generic body and no log', async (status, message) => {
    mockList.mockRejectedValue(Object.assign(new Error('secret'), { status, expose: true }));

    const res = await request(app).get('/api/addresses');

    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error: message });
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ['a client error that is not exposed', { status: 400 }],
    ['an exposed server error', { status: 503, expose: true }],
  ])('hides %s behind a 500', async (_label, extra) => {
    mockList.mockRejectedValue(Object.assign(new Error('secret'), extra));

    const res = await request(app).get('/api/addresses');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
  });

  it.each(['get', 'patch', 'delete'] as const)(
    'answers %s with a malformed escape in the id with a 400 and no log',
    async (method) => {
      const res = await request(app)[method]('/api/addresses/%E0');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Invalid path parameters' });
      expect(log).not.toHaveBeenCalled();
    }
  );

  it('hides a URIError thrown by a handler behind a 500', async () => {
    mockList.mockRejectedValue(new URIError('secret'));

    const res = await request(app).get('/api/addresses');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
  });

  it('drops the connection when the response has already started', async () => {
    mockList.mockImplementation((_req, res) => {
      res.write('partial');
      return Promise.reject(new Error('boom'));
    });

    await expect(request(app).get('/api/addresses')).rejects.toThrow();
  });
});
