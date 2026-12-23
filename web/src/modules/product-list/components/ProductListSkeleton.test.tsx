import { COPY } from '@/constants/copy';
import { render, screen, within } from '@/test/test-utils';
import { PAGE_SIZE } from '@/modules/product-list/hooks/useProductListParams';
import { ProductListSkeleton } from './ProductListSkeleton';

describe('ProductListSkeleton', () => {
  it('is announced as busy, labelled as loading, and has one placeholder per page item', () => {
    render(<ProductListSkeleton />);

    const list = screen.getByLabelText(COPY.products.loading);
    expect(list).toHaveAttribute('aria-busy', 'true');
    expect(within(list).getAllByRole('listitem')).toHaveLength(PAGE_SIZE);
  });
});
