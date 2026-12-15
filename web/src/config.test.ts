const ORIGINAL_ASSET_BASE = process.env.VITE_ASSET_BASE;
const AUTH0_VARIABLES = [
  'VITE_AUTH0_DOMAIN',
  'VITE_AUTH0_CLIENT_ID',
  'VITE_AUTH0_AUDIENCE',
] as const;
const ORIGINAL_AUTH0 = AUTH0_VARIABLES.map((name) => process.env[name]);

const loadConfig = async (assetBase: string | undefined) => {
  if (assetBase === undefined) delete process.env.VITE_ASSET_BASE;
  else process.env.VITE_ASSET_BASE = assetBase;
  jest.resetModules();
  const { config } = await import('./config');
  return config;
};

afterEach(() => {
  if (ORIGINAL_ASSET_BASE === undefined) delete process.env.VITE_ASSET_BASE;
  else process.env.VITE_ASSET_BASE = ORIGINAL_ASSET_BASE;
  AUTH0_VARIABLES.forEach((name, index) => {
    const original = ORIGINAL_AUTH0[index];
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  });
});

describe('config', () => {
  it('defaults the asset base to empty', async () => {
    expect((await loadConfig(undefined)).assetBase).toBe('');
  });

  it('keeps an asset base without a trailing slash', async () => {
    expect((await loadConfig('https://cdn.example.com')).assetBase).toBe('https://cdn.example.com');
  });

  it('strips trailing slashes from the asset base', async () => {
    expect((await loadConfig('https://cdn.example.com//')).assetBase).toBe(
      'https://cdn.example.com'
    );
  });

  it('reads the Auth0 domain, client id and audience', async () => {
    process.env.VITE_AUTH0_DOMAIN = 'tenant.example.auth0.com';
    process.env.VITE_AUTH0_CLIENT_ID = 'client-1';
    process.env.VITE_AUTH0_AUDIENCE = 'https://api.example.test';

    expect((await loadConfig(undefined)).auth0).toEqual({
      domain: 'tenant.example.auth0.com',
      clientId: 'client-1',
      audience: 'https://api.example.test',
    });
  });

  it('defaults the Auth0 values to empty', async () => {
    AUTH0_VARIABLES.forEach((name) => delete process.env[name]);

    expect((await loadConfig(undefined)).auth0).toEqual({
      domain: '',
      clientId: '',
      audience: '',
    });
  });
});
