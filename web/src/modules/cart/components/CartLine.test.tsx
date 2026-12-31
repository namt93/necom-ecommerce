import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { useMutationDeleteCartItem, useMutationUpdateCartItem } from '@/services/api/cart';
import { makeCartItem } from '@/test/cart';
import { getByPrice } from '@/test/price';
import { render, screen } from '@/test/test-utils';
import { CartLine } from './CartLine';

jest.mock('@/services/api/cart');

type Update = ReturnType<typeof useMutationUpdateCartItem>;
type Delete = ReturnType<typeof useMutationDeleteCartItem>;

const update = jest.fn();
const remove = jest.fn();

const mockMutations = (state: { isPending?: boolean; isError?: boolean } = {}) => {
  const base = { isPending: false, isError: false, ...state };
  jest
    .mocked(useMutationUpdateCartItem)
    .mockReturnValue({ ...base, mutate: update } as Partial<Update> as Update);
  jest
    .mocked(useMutationDeleteCartItem)
    .mockReturnValue({ ...base, mutate: remove } as Partial<Delete> as Delete);
};

beforeEach(() => {
  jest.clearAllMocks();
  mockMutations();
});

const removeButton = (name = 'Áo thun, Đen / M') =>
  screen.getByRole('button', { name: COPY.cart.removeLabel(name) });

describe('CartLine', () => {
  it('shows the product, variant, line total and a link to it', () => {
    render(<CartLine item={makeCartItem()} />);

    expect(screen.getByRole('link', { name: 'Áo thun' })).toHaveAttribute(
      'href',
      '/products/ao-thun'
    );
    expect(screen.getByText('Đen / M')).toBeInTheDocument();
    expect(getByPrice(398000)).toBeInTheDocument();
  });

  it('tells two variants of one product apart', () => {
    render(
      <ul>
        <CartLine item={makeCartItem()} />
        <CartLine item={makeCartItem({ id: 'item-2' }, { name: 'Trắng / M' })} />
      </ul>
    );

    expect(removeButton('Áo thun, Đen / M')).toBeInTheDocument();
    expect(removeButton('Áo thun, Trắng / M')).toBeInTheDocument();
  });

  it('changes the quantity and removes the line', async () => {
    render(<CartLine item={makeCartItem()} />);

    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );
    await userEvent.click(removeButton());

    expect(update).toHaveBeenCalledWith({ id: 'item-1', quantity: 3 });
    expect(remove).toHaveBeenCalledWith('item-1');
  });

  it('only offers to remove a sold-out variant', () => {
    render(<CartLine item={makeCartItem({}, { inStock: false })} />);

    expect(screen.getByText(COPY.products.outOfStock)).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(removeButton()).toBeEnabled();
  });

  it('only offers to remove a variant that is no longer sold', () => {
    render(<CartLine item={makeCartItem({ variant: null })} />);

    expect(screen.getByText(COPY.cart.unavailable)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(removeButton(COPY.cart.unavailable)).toBeEnabled();
  });

  it('is locked while a change is saving', () => {
    mockMutations({ isPending: true });

    render(<CartLine item={makeCartItem()} />);

    expect(removeButton()).toBeDisabled();
    expect(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    ).toBeDisabled();
  });

  it('says what failed', () => {
    mockMutations({ isError: true });

    render(<CartLine item={makeCartItem()} />);

    expect(screen.getByText(COPY.cart.updateError)).toBeInTheDocument();
    expect(screen.getByText(COPY.cart.removeError)).toBeInTheDocument();
  });
});
