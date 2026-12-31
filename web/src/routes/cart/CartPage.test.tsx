import { COPY } from '@/constants/copy';
import { useQueryCart } from '@/services/api/cart';
import { render, screen } from '@/test/test-utils';
import CartPage from './CartPage';

jest.mock('@/services/api/cart');

describe('CartPage', () => {
  it('shows the heading and the cart', () => {
    jest
      .mocked(useQueryCart)
      .mockReturnValue({ isPending: true, isError: false } as ReturnType<typeof useQueryCart>);

    render(<CartPage />);

    expect(screen.getByRole('heading', { level: 1, name: COPY.cart.heading })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: COPY.cart.loading })).toBeInTheDocument();
  });
});
