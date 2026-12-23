import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { MAX_QUANTITY } from '@/modules/product-detail/hooks/useVariantSelection';
import { PurchaseActions } from './PurchaseActions';

const renderActions = (props: Partial<Parameters<typeof PurchaseActions>[0]> = {}) => {
  const onQuantityChange = jest.fn();
  render(<PurchaseActions quantity={3} onQuantityChange={onQuantityChange} inStock {...props} />);
  return { onQuantityChange };
};

describe('PurchaseActions', () => {
  it('shows the quantity and changes it by one', async () => {
    const { onQuantityChange } = renderActions();

    expect(screen.getByRole('group', { name: COPY.productDetail.quantity })).toHaveTextContent('3');

    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );
    expect(onQuantityChange).toHaveBeenLastCalledWith(4);

    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.decreaseQuantity })
    );
    expect(onQuantityChange).toHaveBeenLastCalledWith(2);
  });

  it('cannot go below 1', () => {
    renderActions({ quantity: 1 });

    expect(
      screen.getByRole('button', { name: COPY.productDetail.decreaseQuantity })
    ).toBeDisabled();
  });

  it('cannot go above the maximum', () => {
    renderActions({ quantity: MAX_QUANTITY });

    expect(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    ).toBeDisabled();
  });

  it('shows a disabled add-to-cart button while the cart does not exist', () => {
    renderActions();

    expect(screen.getByRole('button', { name: COPY.productDetail.addToCart })).toBeDisabled();
  });

  it('says out of stock instead of add to cart when the variant is sold out', () => {
    renderActions({ inStock: false });

    expect(screen.getByRole('button', { name: COPY.products.outOfStock })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: COPY.productDetail.addToCart })
    ).not.toBeInTheDocument();
  });
});
