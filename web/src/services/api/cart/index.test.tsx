import { rest } from 'msw';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls, cartItemUrl } from '@/services/request';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { act, renderHook, waitFor } from '@/test/test-utils';
import {
  useMutationAddCartItem,
  useMutationDeleteCartItem,
  useMutationUpdateCartItem,
  useQueryCart,
} from '.';

jest.mock('@/services/auth/useAuth');

const line = { id: 'item-1', variantId: 'variant-1', quantity: 2 };
let reads = 0;

beforeEach(() => {
  reads = 0;
  jest.mocked(useAuth).mockReturnValue(authState({ isAuthenticated: true, user: { id: 'user' } }));
  server.use(
    rest.get(apiUrls.cart, (_req, res, ctx) => {
      reads += 1;
      return res(ctx.json({ items: [], subtotal: 0 }));
    })
  );
});

const withCart = async <T,>(useMutationUnderTest: () => T) => {
  const view = renderHook(() => ({ cart: useQueryCart(), mutation: useMutationUnderTest() }));
  await waitFor(() => expect(view.result.current.cart.isSuccess).toBe(true));
  return view;
};

describe('useQueryCart', () => {
  it('reads the cart', async () => {
    const { result } = renderHook(() => useQueryCart());

    await waitFor(() => expect(result.current.data).toEqual({ items: [], subtotal: 0 }));
  });

  it('does not ask while signed out', () => {
    jest.mocked(useAuth).mockReturnValue(authState());

    const { result } = renderHook(() => useQueryCart());

    expect(result.current.fetchStatus).toBe('idle');
    expect(reads).toBe(0);
  });

  it.each([
    ['does not retry a rejected token', 401, 1],
    ['retries another failure once', 500, 2],
  ])('%s', async (_label, status, requests) => {
    server.use(
      rest.get(apiUrls.cart, (_req, res, ctx) => {
        reads += 1;
        return res(ctx.status(status));
      })
    );

    const { result } = renderHook(() => useQueryCart({ retryDelay: 0 }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(reads).toBe(requests);
  });
});

describe('cart mutations', () => {
  it('adds a line and reads the cart again', async () => {
    server.use(
      rest.post(apiUrls.cartItems, async (req, res, ctx) =>
        res(ctx.json({ ...line, ...(await req.json<object>()) }))
      )
    );
    const { result } = await withCart(useMutationAddCartItem);

    await act(() => result.current.mutation.mutateAsync({ variantId: 'variant-1', quantity: 5 }));

    expect(reads).toBe(2);
  });

  it('changes a quantity and reads the cart again', async () => {
    const sent = jest.fn();
    server.use(
      rest.patch(cartItemUrl('item-1'), async (req, res, ctx) => {
        sent(await req.json());
        return res(ctx.json(line));
      })
    );
    const { result } = await withCart(useMutationUpdateCartItem);

    await act(() => result.current.mutation.mutateAsync({ id: 'item-1', quantity: 2 }));

    expect(sent).toHaveBeenCalledWith({ quantity: 2 });
    expect(reads).toBe(2);
  });

  it('removes a line and reads the cart again', async () => {
    server.use(rest.delete(cartItemUrl('item-1'), (_req, res, ctx) => res(ctx.status(204))));
    const { result } = await withCart(useMutationDeleteCartItem);

    await act(() => result.current.mutation.mutateAsync('item-1'));

    expect(reads).toBe(2);
  });
});
