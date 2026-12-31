import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { AddToCartToast } from './AddToCartToast';

describe('AddToCartToast', () => {
  it('confirms the add and links to the cart', () => {
    render(<AddToCartToast open errorMessage={null} onClose={jest.fn()} />);

    expect(screen.getByText(COPY.productDetail.addedToCart)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COPY.productDetail.viewCart })).toHaveAttribute(
      'href',
      '/cart'
    );
  });

  it('shows the error and can be closed', async () => {
    const onClose = jest.fn();
    render(<AddToCartToast open errorMessage="failed" onClose={onClose} />);

    await userEvent.click(screen.getByRole('button'));

    expect(screen.getByText('failed')).toBeInTheDocument();
    expect(screen.queryByText(COPY.productDetail.addedToCart)).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
