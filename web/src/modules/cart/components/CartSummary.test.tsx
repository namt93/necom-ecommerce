import { COPY } from '@/constants/copy';
import { getByPrice } from '@/test/price';
import { render, screen } from '@/test/test-utils';
import { CartSummary } from './CartSummary';

describe('CartSummary', () => {
  it('shows the subtotal and a checkout button that is not available yet', () => {
    render(<CartSummary subtotal={597000} hasExcludedItems={false} />);

    expect(getByPrice(597000)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: COPY.cart.checkout })).toBeDisabled();
    expect(screen.queryByText(COPY.cart.excluded)).not.toBeInTheDocument();
  });

  it('says when some lines are not counted', () => {
    render(<CartSummary subtotal={0} hasExcludedItems />);

    expect(screen.getByText(COPY.cart.excluded)).toBeInTheDocument();
  });
});
