import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { ProductDetailSkeleton } from './ProductDetailSkeleton';

describe('ProductDetailSkeleton', () => {
  it('is announced as busy and labelled as loading', () => {
    render(<ProductDetailSkeleton />);

    expect(screen.getByLabelText(COPY.productDetail.loading)).toHaveAttribute('aria-busy', 'true');
  });
});
