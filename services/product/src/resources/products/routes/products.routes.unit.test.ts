import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { z } from 'zod';
import { productsRouter } from './products.routes.js';

jest.mock('../controllers/index.js', () => ({
  listProductsHandler: jest.fn(),
  searchProductsHandler: jest.fn(),
}));

const MOUNT_PATH = '/api/products';

const specSchema = z.object({
  servers: z.tuple([z.object({ url: z.string() })]),
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
});

const spec = specSchema.parse(
  load(readFileSync(require.resolve('@ecommerce/api-types/bundled.yml'), 'utf8'))
);

const specOperations = Object.entries(spec.paths).flatMap(([path, item]) =>
  Object.keys(item)
    .filter((key) => key !== 'parameters')
    .map((method) => `${method.toUpperCase()} ${spec.servers[0].url}${path}`)
);

const mountedOperations = productsRouter.stack.flatMap((layer) =>
  (layer.route?.stack ?? []).map((handler) => {
    const path = `${MOUNT_PATH}${layer.route?.path === '/' ? '' : layer.route?.path}`;
    return `${handler.method.toUpperCase()} ${path.replace(/:(\w+)/g, '{$1}')}`;
  })
);

describe('products routes and the OpenAPI spec', () => {
  it('mounts at least one route', () => {
    expect(mountedOperations.length).toBeGreaterThan(0);
  });

  it('has an operation in the spec for every mounted route', () => {
    expect(specOperations).toEqual(expect.arrayContaining(mountedOperations));
  });
});
