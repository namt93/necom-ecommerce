jest.mock('dotenv', () => ({ __esModule: true, default: { config: jest.fn() } }));

const VALID = {
  DB_HOST: 'localhost',
  DB_PORT: '6001',
  DB_NAME: 'order_db',
  DB_USER: 'order_svc',
  DB_PASSWORD: 'test-password',
  AUTH0_ISSUER_BASE_URL: 'https://tenant.example.test/',
  AUTH0_AUDIENCE: 'https://api.necom.test',
};

const originalEnv = process.env;

const load = (env: Record<string, string>) => {
  process.env = { ...env };
  jest.resetModules();
  return jest.requireActual<typeof import('./config.js')>('./config.js').config;
};

afterAll(() => {
  process.env = originalEnv;
});

describe('config', () => {
  it('reads the settings and defaults the port', () => {
    expect(load(VALID)).toEqual({
      port: 3011,
      productServiceUrl: 'http://localhost:3012/',
      db: {
        host: 'localhost',
        port: 6001,
        name: 'order_db',
        user: 'order_svc',
        password: 'test-password',
      },
      auth0: {
        issuerBaseUrl: 'https://tenant.example.test/',
        audience: 'https://api.necom.test',
      },
    });
  });

  it.each(Object.keys(VALID))('refuses to start without %s', (name) => {
    expect(() => load({ ...VALID, [name]: '' })).toThrow(name);
  });

  it('reads the product service URL', () => {
    expect(load({ ...VALID, PRODUCT_SERVICE_URL: 'http://product.test/' }).productServiceUrl).toBe(
      'http://product.test/'
    );
  });

  it('refuses an issuer that is not a URL', () => {
    expect(() => load({ ...VALID, AUTH0_ISSUER_BASE_URL: 'tenant' })).toThrow(
      'AUTH0_ISSUER_BASE_URL'
    );
  });
});
