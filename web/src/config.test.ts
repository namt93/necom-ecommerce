const ORIGINAL_ASSET_BASE = process.env.VITE_ASSET_BASE;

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
});

describe('config', () => {
  it('defaults the asset base to empty', async () => {
    expect((await loadConfig(undefined)).assetBase).toBe('');
  });

  it('keeps an asset base without a trailing slash', async () => {
    expect((await loadConfig('https://cdn.example.com')).assetBase).toBe(
      'https://cdn.example.com',
    );
  });

  it('strips trailing slashes from the asset base', async () => {
    expect((await loadConfig('https://cdn.example.com//')).assetBase).toBe(
      'https://cdn.example.com',
    );
  });
});
