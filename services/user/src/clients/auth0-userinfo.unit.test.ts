import { fetchAuth0Profile } from './auth0-userinfo.js';

jest.mock('../config.js', () => ({
  config: { auth0: { issuerBaseUrl: 'https://tenant.example.auth0.com/' } },
}));

const PROFILE = { email: 'an@example.com', name: 'Nguyễn Văn An', picture: 'https://a.test/1.png' };

let mockFetch: jest.SpyInstance;
let log: jest.SpyInstance;

const answer = (body: unknown, status = 200) =>
  mockFetch.mockResolvedValue(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  mockFetch = jest.spyOn(global, 'fetch');
  log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('fetchAuth0Profile', () => {
  it('sends the token to userinfo and returns the profile', async () => {
    answer(PROFILE);

    await expect(fetchAuth0Profile('token')).resolves.toEqual(PROFILE);
    expect(mockFetch).toHaveBeenCalledWith(
      new URL('https://tenant.example.auth0.com/userinfo'),
      expect.objectContaining({ headers: { Authorization: 'Bearer token' } })
    );
  });

  it.each([
    ['missing', {}],
    ['blank', { name: ' ', picture: ' ' }],
    ['not text', { name: 1, picture: 2 }],
  ])('keeps the email when the name and picture are %s', async (_label, extra) => {
    answer({ email: PROFILE.email, ...extra });

    await expect(fetchAuth0Profile('token')).resolves.toEqual({
      email: PROFILE.email,
      name: null,
      picture: null,
    });
  });

  it('gives up after 5 seconds', async () => {
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    answer(PROFILE);

    await fetchAuth0Profile('token');

    expect(timeout).toHaveBeenCalledWith(5000);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ signal: timeout.mock.results[0]?.value })
    );
  });

  it('keeps an email and name of exactly 255 characters and a longer picture', async () => {
    const profile = { email: 'a'.repeat(255), name: 'b'.repeat(255), picture: 'c'.repeat(300) };
    answer(profile);

    await expect(fetchAuth0Profile('token')).resolves.toEqual(profile);
  });

  it('drops a name over 255 characters', async () => {
    answer({ ...PROFILE, name: 'b'.repeat(256) });

    await expect(fetchAuth0Profile('token')).resolves.toEqual({ ...PROFILE, name: null });
  });

  it.each([
    ['no email', {}],
    ['a too long email', { email: 'a'.repeat(256) }],
    ['a body that is not an object', 'text'],
    ['a null body', null],
  ])('returns null for %s', async (_label, body) => {
    answer(body);

    await expect(fetchAuth0Profile('token')).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('auth0 userinfo failed', { reason: 'no-valid-email' });
  });

  it('returns null and logs the status of a failed call', async () => {
    answer({}, 429);

    await expect(fetchAuth0Profile('token')).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('auth0 userinfo failed', {
      reason: 'http-status',
      status: 429,
    });
  });

  it('returns null for a body that is not JSON', async () => {
    mockFetch.mockResolvedValue(new Response('<html>'));

    await expect(fetchAuth0Profile('token')).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('auth0 userinfo failed', { reason: 'invalid-body' });
  });

  it.each([
    ['an Error', new TypeError('network'), 'TypeError'],
    ['another value', 'boom', 'unknown'],
  ])('returns null when the request throws %s', async (_label, error, errorName) => {
    mockFetch.mockRejectedValue(error);

    await expect(fetchAuth0Profile('token')).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith('auth0 userinfo failed', {
      reason: 'request-failed',
      errorName,
    });
  });
});
