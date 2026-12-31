import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import {
  useMutationDeleteCartItem,
  useMutationUpdateCartItem,
  useQueryCart,
} from '@/services/api/cart';
import { makeCartItem } from '@/test/cart';
import { render, screen } from '@/test/test-utils';
import { Cart } from './Cart';

jest.mock('@/services/api/cart');

type CartQuery = ReturnType<typeof useQueryCart>;

const refetch = jest.fn();

const mockCart = (state: Partial<CartQuery>) =>
  jest
    .mocked(useQueryCart)
    .mockReturnValue({ isPending: false, isError: false, refetch, ...state } as CartQuery);

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(useMutationUpdateCartItem)
    .mockReturnValue({} as ReturnType<typeof useMutationUpdateCartItem>);
  jest
    .mocked(useMutationDeleteCartItem)
    .mockReturnValue({} as ReturnType<typeof useMutationDeleteCartItem>);
});

describe('Cart', () => {
  it('shows progress while loading', () => {
    mockCart({ isPending: true });

    render(<Cart />);

    expect(screen.getByRole('progressbar', { name: COPY.cart.loading })).toBeInTheDocument();
  });

  it('shows an error and retries', async () => {
    mockCart({ isError: true });

    render(<Cart />);
    await userEvent.click(screen.getByRole('button', { name: COPY.cart.retry }));

    expect(screen.getByText(COPY.cart.error)).toBeInTheDocument();
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the lines when a refresh fails', () => {
    mockCart({ isError: true, data: { items: [makeCartItem()], subtotal: 398000 } });

    render(<Cart />);

    expect(screen.getByText(COPY.cart.error)).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });

  it('invites the shopper to browse when empty', () => {
    mockCart({ data: { items: [], subtotal: 0 } });

    render(<Cart />);

    expect(screen.getByText(COPY.cart.empty)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COPY.cart.browse })).toHaveAttribute('href', '/');
  });

  it('lists the lines and flags the ones left out of the subtotal', () => {
    mockCart({
      data: {
        items: [makeCartItem(), makeCartItem({ id: 'item-2', variant: null })],
        subtotal: 398000,
      },
    });

    render(<Cart />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText(COPY.cart.excluded)).toBeInTheDocument();
  });
});
