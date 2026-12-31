import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import request from 'supertest';
import { z } from 'zod';
import { app } from './app.js';
import { listProductsHandler } from './resources/products/controllers/products.list.controller.js';

jest.mock('./resources/products/controllers/products.get.controller.js', () => ({
  getProductHandler: jest.fn(),
}));
jest.mock('./resources/products/controllers/products.list.controller.js', () => ({
  listProductsHandler: jest.fn(),
}));
jest.mock('./resources/products/controllers/products.search.controller.js', () => ({
  searchProductsHandler: jest.fn(),
}));

jest.mock('./resources/products/controllers/products.lookup-variants.controller.js', () => ({
  lookupVariantsHandler: jest.fn(),
}));

const EXCLUDED_OPERATIONS = ['GET /api/health'];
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
  it('mounts at least one route', () => {
    expect(mountedOperations.length).toBeGreaterThan(0);
  });

  it('has an operation in the spec for every mounted route', () => {
    expect(specOperations).toEqual(expect.arrayContaining(mountedOperations));
  });
});

describe('malformed request paths', () => {
  let log: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('answers a malformed escape in the slug with a 400 and no log', async () => {
    const res = await request(app).get('/api/products/%E0');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid path parameters' });
    expect(log).not.toHaveBeenCalled();
  });

  it('hides a URIError thrown by a handler behind a 500', async () => {
    jest.mocked(listProductsHandler).mockRejectedValueOnce(new URIError('secret'));

    const res = await request(app).get('/api/products');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
  });
});
