import { Route, Routes } from 'react-router';
import { render, screen, within } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { useQueryCart } from '@/services/api/cart';
import { useAuth } from '@/services/auth/useAuth';
import { authState } from '@/test/auth';
import { makeCartItem } from '@/test/cart';
import userEvent from '@testing-library/user-event';
import { AppLayout } from './AppLayout';

const renderLayout = () =>
  render(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<p>home content</p>} />
      </Route>
    </Routes>
  );

jest.mock('@/services/api/cart');
jest.mock('@/services/auth/useAuth');

type CartQuery = ReturnType<typeof useQueryCart>;

const mockCart = (lines: number) =>
  jest.mocked(useQueryCart).mockReturnValue({
    data: {
      items: Array.from({ length: lines }, (_, line) => makeCartItem({ id: `item-${line}` })),
      subtotal: 0,
    },
  } as Partial<CartQuery> as CartQuery);

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useAuth).mockReturnValue(authState());
  jest.mocked(useQueryCart).mockReturnValue({ data: undefined } as CartQuery);
});

describe('AppLayout', () => {
  it('links the logo to the home page', () => {
    renderLayout();

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: COPY.brand })).toHaveAttribute('href', '/');
  });

  it('shows the login and cart icons as links in the header', () => {
    renderLayout();

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: COPY.header.login })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(within(header).getByRole('link', { name: COPY.header.cart })).toHaveAttribute(
      'href',
      '/cart'
    );
  });

  it('renders the page and the footer', () => {
    renderLayout();

    expect(screen.getByText('home content')).toBeInTheDocument();
    expect(screen.getByText(COPY.footer)).toBeInTheDocument();
  });

  it('shows a logout button instead of the login link when signed in', async () => {
    const state = authState({ isAuthenticated: true, user: { id: 'u1' } });
    jest.mocked(useAuth).mockReturnValue(state);
    renderLayout();

    const header = screen.getByRole('banner');
    expect(within(header).queryByRole('link', { name: COPY.header.login })).not.toBeInTheDocument();
    expect(within(header).getByRole('link', { name: COPY.header.addresses })).toHaveAttribute(
      'href',
      '/account/addresses'
    );
    await userEvent.click(within(header).getByRole('button', { name: COPY.header.logout }));

    expect(state.logout).toHaveBeenCalledTimes(1);
  });

  it('shows no logout button or address book link when anonymous', () => {
    renderLayout();

    expect(screen.queryByRole('link', { name: COPY.header.addresses })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: COPY.header.logout })).not.toBeInTheDocument();
  });

  it('shows how many items are in the cart', () => {
    mockCart(3);
    renderLayout();

    const link = screen.getByRole('link', { name: COPY.header.cartWithCount(3) });
    expect(within(link).getByText('3')).toBeVisible();
  });

  it('shows no count for an empty cart', () => {
    mockCart(0);
    renderLayout();

    const link = screen.getByRole('link', { name: COPY.header.cart });
    expect(link).toHaveTextContent(/^$/);
  });
});
