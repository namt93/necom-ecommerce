import { rest } from 'msw';
import { useLocation, useNavigate } from 'react-router';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls } from '@/services/request';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { act, renderHook, waitFor } from '@/test/test-utils';
import { useAddToCart } from './useAddToCart';

jest.mock('@/services/auth/useAuth');
jest.mock('react-router', () => ({
  ...jest.requireActual<typeof import('react-router')>('react-router'),
  useNavigate: jest.fn(),
}));

const navigate = jest.fn();
const login = jest.fn().mockResolvedValue(undefined);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useNavigate).mockReturnValue(navigate);
  jest.mocked(useAuth).mockReturnValue(authState({ isAuthenticated: true, login }));
});

const failWith = (status: number, error: string) =>
  server.use(
    rest.post(apiUrls.cartItems, (_req, res, ctx) => res(ctx.status(status), ctx.json({ error })))
  );

const renderAdd = () =>
  renderHook(() => ({ cart: useAddToCart(), location: useLocation() }), {
    route: '/products/ao-thun',
  });

describe('useAddToCart', () => {
  it('adds the variant and quantity, then opens the confirmation', async () => {
    const sent = jest.fn();
    server.use(
      rest.post(apiUrls.cartItems, async (req, res, ctx) => {
        sent(await req.json<object>());
        return res(ctx.json({ id: 'item-1', variantId: 'variant-1', quantity: 3 }));
      })
    );
    const { result } = renderAdd();

    act(() => result.current.cart.add('variant-1', 3));

    await waitFor(() => expect(result.current.cart.toast.open).toBe(true));
    expect(result.current.cart.toast.errorMessage).toBeNull();
    expect(sent).toHaveBeenCalledWith({ variantId: 'variant-1', quantity: 3 });

    act(() => result.current.cart.toast.onClose());
    expect(result.current.cart.toast.open).toBe(false);
  });

  it.each([
    [409, 'Out of stock', COPY.productDetail.soldOutError],
    [409, 'Cart is full', COPY.productDetail.cartFullError],
    [502, 'Bad gateway', COPY.productDetail.addError],
  ])('explains a %i %s answer', async (status, error, message) => {
    failWith(status, error);
    const { result } = renderAdd();

    act(() => result.current.cart.add('variant-1', 1));

    await waitFor(() => expect(result.current.cart.toast.errorMessage).toBe(message));
    expect(result.current.cart.toast.open).toBe(true);
  });

  it('keeps the error text while closing and on retry, until the new answer', async () => {
    failWith(502, 'Bad gateway');
    const { result } = renderAdd();
    act(() => result.current.cart.add('variant-1', 1));
    await waitFor(() => expect(result.current.cart.toast.open).toBe(true));
    server.use(
      rest.post(apiUrls.cartItems, (_req, res, ctx) =>
        res(ctx.json({ id: 'item-1', variantId: 'variant-1', quantity: 1 }))
      )
    );

    act(() => result.current.cart.add('variant-1', 1));

    expect(result.current.cart.toast).toMatchObject({
      open: false,
      errorMessage: COPY.productDetail.addError,
    });
    await waitFor(() => expect(result.current.cart.toast.open).toBe(true));
    expect(result.current.cart.toast.errorMessage).toBeNull();
  });

  it('logs in again when the token is rejected', async () => {
    failWith(401, 'Unauthorized');
    const { result } = renderAdd();

    act(() => result.current.cart.add('variant-1', 1));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith('/products/ao-thun?variant=variant-1&quantity=1')
    );
    expect(result.current.cart.toast.open).toBe(false);
  });

  it('sends an anonymous shopper to login and back to the product', () => {
    jest.mocked(useAuth).mockReturnValue(authState());
    const { result } = renderAdd();

    act(() => result.current.cart.add('variant-1', 3));

    expect(navigate).toHaveBeenCalledWith('/login', {
      state: {
        returnTo: { ...result.current.location, search: '?variant=variant-1&quantity=3' },
      },
    });
  });

  it('is busy while the login state is loading', () => {
    jest.mocked(useAuth).mockReturnValue(authState({ isLoading: true }));

    const { result } = renderAdd();

    expect(result.current.cart.isBusy).toBe(true);
  });
});
