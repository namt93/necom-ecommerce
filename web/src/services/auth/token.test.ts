import { getAccessToken, setAccessTokenProvider } from './token';

afterEach(() => {
  setAccessTokenProvider(null);
});

describe('getAccessToken', () => {
  it('returns null when no provider is set', async () => {
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('returns the token from the provider', async () => {
    setAccessTokenProvider(() => Promise.resolve('token-1'));

    await expect(getAccessToken()).resolves.toBe('token-1');
  });

  it('returns null when the provider gives no token', async () => {
    setAccessTokenProvider(() => Promise.resolve(undefined));

    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('returns null when the provider rejects', async () => {
    setAccessTokenProvider(() => Promise.reject(new Error('login_required')));

    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('returns null again after the provider is cleared', async () => {
    setAccessTokenProvider(() => Promise.resolve('token-1'));
    setAccessTokenProvider(null);

    await expect(getAccessToken()).resolves.toBeNull();
  });
});
