import userEvent from '@testing-library/user-event';
import { MAX_QUANTITY } from '@/constants/cart';
import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { PurchaseActions, type Props } from './PurchaseActions';

const renderActions = (props: Partial<Props> = {}) => {
  const onQuantityChange = jest.fn();
  const onAdd = jest.fn();
  render(
    <PurchaseActions
      quantity={3}
      onQuantityChange={onQuantityChange}
      inStock
      onAdd={onAdd}
      adding={false}
      {...props}
    />
  );
  return { onQuantityChange, onAdd };
};

const addButton = () => screen.getByRole('button', { name: COPY.productDetail.addToCart });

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

  it('adds to the cart', async () => {
    const { onAdd } = renderActions();

    await userEvent.click(addButton());

    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('cannot add again while adding', () => {
    renderActions({ adding: true });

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
