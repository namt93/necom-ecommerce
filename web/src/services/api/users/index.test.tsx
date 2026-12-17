import { rest } from 'msw';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls } from '@/services/request';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { renderHook, waitFor } from '@/test/test-utils';
import type { CurrentUser } from '@/types/user';
import { useQueryCurrentUser } from './index';

jest.mock('@/services/auth/useAuth');

const USER: CurrentUser = {
  id: 'u1',
  role: 'customer',
  email: 'tester1@example.com',
  displayName: 'Tester One',
  avatarUrl: null,
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('useQueryCurrentUser', () => {
  it('fetches the current user when signed in', async () => {
    jest
      .mocked(useAuth)
      .mockReturnValue(authState({ isAuthenticated: true, user: { id: 'auth0|abc' } }));
    server.use(rest.get(apiUrls.currentUser, (_req, res, ctx) => res(ctx.json(USER))));

    const { result } = renderHook(() => useQueryCurrentUser());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(USER);
  });

  it('does not fetch while anonymous', () => {
    jest.mocked(useAuth).mockReturnValue(authState());
    let requests = 0;
    server.use(
      rest.get(apiUrls.currentUser, (_req, res, ctx) => {
        requests += 1;
        return res(ctx.json(USER));
      })
    );

    const { result } = renderHook(() => useQueryCurrentUser());

    expect(result.current.fetchStatus).toBe('idle');
    expect(requests).toBe(0);
  });

  it('does not retry a 401', async () => {
    jest
      .mocked(useAuth)
      .mockReturnValue(authState({ isAuthenticated: true, user: { id: 'auth0|abc' } }));
    let requests = 0;
    server.use(
      rest.get(apiUrls.currentUser, (_req, res, ctx) => {
        requests += 1;
        return res(ctx.status(401), ctx.json({ error: 'Unauthorized' }));
      })
    );

    const { result } = renderHook(() => useQueryCurrentUser());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.response?.status).toBe(401);
    expect(requests).toBe(1);
  });
});
