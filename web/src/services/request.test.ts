import { rest } from 'msw';
import { server } from '@/test/server';
import { setAccessTokenProvider } from '@/services/auth/token';
import { get } from './request';

const URL_PATH = '/api/things';

afterEach(() => {
  setAccessTokenProvider(null);
});

describe('get', () => {
  it('sends the params as the query string and returns the body', async () => {
    let query: URLSearchParams | undefined;
    server.use(
      rest.get(URL_PATH, (req, res, ctx) => {
        query = req.url.searchParams;
        return res(ctx.json({ ok: true }));
      })
    );

    await expect(get<{ ok: boolean }>(URL_PATH, { limit: 16, search: 'áo thun' })).resolves.toEqual(
      { ok: true }
    );
    expect(query?.get('limit')).toBe('16');
    expect(query?.get('search')).toBe('áo thun');
  });

  it('rejects with the response status on an error', async () => {
    server.use(rest.get(URL_PATH, (_req, res, ctx) => res(ctx.status(500))));

    await expect(get(URL_PATH)).rejects.toMatchObject({
      response: { status: 500 },
    });
  });

  it('rejects when the signal is aborted', async () => {
    server.use(rest.get(URL_PATH, (_req, res, ctx) => res(ctx.json({}))));
    const controller = new AbortController();
    controller.abort();

    await expect(get(URL_PATH, undefined, controller.signal)).rejects.toMatchObject({
      code: 'ERR_CANCELED',
    });
  });

  it('sends the access token as a bearer header when one is available', async () => {
    let authorization: string | null = null;
    server.use(
      rest.get(URL_PATH, (req, res, ctx) => {
        authorization = req.headers.get('authorization');
        return res(ctx.json({}));
      })
    );
    setAccessTokenProvider(() => Promise.resolve('token-1'));

    await get(URL_PATH);

    expect(authorization).toBe('Bearer token-1');
  });

  it('sends no authorization header when there is no token', async () => {
    let authorization: string | null = 'unset';
    server.use(
      rest.get(URL_PATH, (req, res, ctx) => {
        authorization = req.headers.get('authorization');
        return res(ctx.json({}));
      })
    );

    await get(URL_PATH);

    expect(authorization).toBeNull();
  });
});
