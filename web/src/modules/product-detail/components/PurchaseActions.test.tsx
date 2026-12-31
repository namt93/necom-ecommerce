import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { Route, Routes, useLocation } from 'react-router';
import { MAX_QUANTITY } from '@/constants/cart';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls } from '@/services/request';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { render, screen, waitFor } from '@/test/test-utils';
import { PurchaseActions, type Props } from './PurchaseActions';

jest.mock('@/services/auth/useAuth');

function LoginProbe() {
  const { state } = useLocation();
  return <p>login, return to {(state as { returnTo: { pathname: string } }).returnTo.pathname}</p>;
}

const renderActions = (props: Partial<Props> = {}) => {
  const onQuantityChange = jest.fn();
  render(
    <Routes>
      <Route
        path="/products/:slug"
        element={
          <PurchaseActions
            variantId="variant-1"
            quantity={3}
            onQuantityChange={onQuantityChange}
            inStock
            {...props}
          />
        }
      />
      <Route path="/login" element={<LoginProbe />} />
    </Routes>,
    { route: '/products/ao-thun' }
  );
  return { onQuantityChange };
};

const addButton = () => screen.getByRole('button', { name: COPY.productDetail.addToCart });

const login = jest.fn().mockResolvedValue(undefined);

const signIn = () =>
  jest
    .mocked(useAuth)
    .mockReturnValue(authState({ isAuthenticated: true, user: { id: 'user' }, login }));

const failWith = (status: number, error: string) =>
  server.use(
    rest.post(apiUrls.cartItems, (_req, res, ctx) => res(ctx.status(status), ctx.json({ error })))
  );

beforeEach(() => {
  jest.clearAllMocks();
  signIn();
});

describe('PurchaseActions', () => {
  it('shows the quantity and changes it', async () => {
    const { onQuantityChange } = renderActions();

    expect(screen.getByRole('group', { name: COPY.productDetail.quantity })).toHaveTextContent('3');
    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );
    expect(onQuantityChange).toHaveBeenLastCalledWith(4);
  });

  it('cannot go above the maximum', () => {
    renderActions({ quantity: MAX_QUANTITY });

    expect(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    ).toBeDisabled();
  });

  it('adds the variant and quantity, then links to the cart', async () => {
    const sent = jest.fn();
    server.use(
      rest.post(apiUrls.cartItems, async (req, res, ctx) => {
        sent(await req.json());
        return res(ctx.json({ id: 'item-1', variantId: 'variant-1', quantity: 3 }));
      })
    );
    renderActions();

    await userEvent.click(addButton());

    expect(await screen.findByText(COPY.productDetail.addedToCart)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COPY.productDetail.viewCart })).toHaveAttribute(
      'href',
      '/cart'
    );
    expect(sent).toHaveBeenCalledWith({ variantId: 'variant-1', quantity: 3 });
  });

  it.each([
    [409, 'Out of stock', COPY.productDetail.soldOutError],
    [409, 'Cart is full', COPY.productDetail.cartFullError],
    [502, 'Bad gateway', COPY.productDetail.addError],
  ])('explains a %i %s answer', async (status, error, message) => {
    failWith(status, error);
    renderActions();

    await userEvent.click(addButton());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText(COPY.productDetail.addedToCart)).not.toBeInTheDocument();
  });

  it('logs in again when the token is rejected', async () => {
    failWith(401, 'Unauthorized');
    renderActions();

    await userEvent.click(addButton());

    await waitFor(() => expect(login).toHaveBeenCalledWith('/products/ao-thun'));
  });

  it('sends an anonymous shopper to login and back to the product', async () => {
    jest.mocked(useAuth).mockReturnValue(authState());
    renderActions();

    await userEvent.click(addButton());

    expect(screen.getByText('login, return to /products/ao-thun')).toBeInTheDocument();
  });

  it('waits for the login state before adding', () => {
    jest.mocked(useAuth).mockReturnValue(authState({ isLoading: true }));
    renderActions();

    expect(addButton()).toBeDisabled();
  });

  it('says out of stock instead of add to cart when the variant is sold out', () => {
    renderActions({ inStock: false });

    expect(screen.getByRole('button', { name: COPY.products.outOfStock })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: COPY.productDetail.addToCart })
    ).not.toBeInTheDocument();
  });
});
