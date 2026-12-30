import { rest } from 'msw';
import { useAuth } from '@/services/auth/useAuth';
import { addressUrl, apiUrls } from '@/services/request';
import { address, addressList } from '@/test/address';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { act, renderHook, waitFor } from '@/test/test-utils';
import {
  useMutationCreateAddress,
  useMutationDeleteAddress,
  useMutationUpdateAddress,
  useQueryAddresses,
} from './index';

jest.mock('@/services/auth/useAuth');

const SIGNED_IN = authState({ isAuthenticated: true, user: { id: 'auth0|abc' } });

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useAuth).mockReturnValue(SIGNED_IN);
});

describe('useQueryAddresses', () => {
  it('asks for the addresses of the signed-in user', async () => {
    let userId: string | null = null;
    server.use(
      rest.get(apiUrls.addresses, (req, res, ctx) => {
        userId = req.url.searchParams.get('userId');
        return res(ctx.json(addressList([address()])));
      })
    );

    const { result } = renderHook(() => useQueryAddresses());

    await waitFor(() => expect(result.current.data).toEqual(addressList([address()])));
    expect(userId).toBe('auth0|abc');
  });

  it('does not fetch while anonymous', () => {
    jest.mocked(useAuth).mockReturnValue(authState());

    const { result } = renderHook(() => useQueryAddresses());

    expect(result.current.fetchStatus).toBe('idle');
  });

  it('does not retry a 401', async () => {
    let requests = 0;
    server.use(
      rest.get(apiUrls.addresses, (_req, res, ctx) => {
        requests += 1;
        return res(ctx.status(401));
      })
    );

    const { result } = renderHook(() => useQueryAddresses());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(requests).toBe(1);
  });
});

describe('address mutations', () => {
  const ID = address().id;
  let lists: number;
  let sent: unknown;

  beforeEach(() => {
    lists = 0;
    sent = undefined;
    server.use(
      rest.get(apiUrls.addresses, (_req, res, ctx) => {
        lists += 1;
        return res(ctx.json(addressList([])));
      }),
      rest.post(apiUrls.addresses, async (req, res, ctx) => {
        sent = await req.json();
        return res(ctx.status(201), ctx.json(address()));
      }),
      rest.patch(addressUrl(ID), async (req, res, ctx) => {
        sent = await req.json();
        return res(ctx.json(address()));
      }),
      rest.delete(addressUrl(ID), (_req, res, ctx) => {
        sent = 'deleted';
        return res(ctx.status(204));
      })
    );
  });

  const setup = async <T,>(useMutationHook: () => T) => {
    const hook = renderHook(() => ({ list: useQueryAddresses(), mutation: useMutationHook() }));
    await waitFor(() => expect(hook.result.current.list.isSuccess).toBe(true));
    return hook.result;
  };

  it('creates an address and reloads the list', async () => {
    const result = await setup(useMutationCreateAddress);
    const { id: _id, isDefault: _isDefault, ...body } = address();

    await act(() => result.current.mutation.mutateAsync(body));

    expect(sent).toEqual(body);
    expect(lists).toBe(2);
  });

  it('updates an address and reloads the list', async () => {
    const result = await setup(useMutationUpdateAddress);

    await act(() => result.current.mutation.mutateAsync({ id: ID, changes: { isDefault: true } }));

    expect(sent).toEqual({ isDefault: true });
    expect(lists).toBe(2);
  });

  it('deletes an address and reloads the list', async () => {
    const result = await setup(useMutationDeleteAddress);

    await act(() => result.current.mutation.mutateAsync(ID));

    expect(sent).toBe('deleted');
    expect(lists).toBe(2);
  });

  it('reloads the list when a change fails, so a stale entry disappears', async () => {
    server.use(rest.delete(addressUrl(ID), (_req, res, ctx) => res(ctx.status(404))));
    const result = await setup(useMutationDeleteAddress);

    await act(() => result.current.mutation.mutateAsync(ID).catch(() => undefined));

    expect(lists).toBe(2);
  });
});
