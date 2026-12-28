import { COPY } from '@/constants/copy';
import { ProductList } from '@/modules/product-list/ProductList';
import { render, screen } from '@/test/test-utils';
import ProductListPage from './ProductListPage';

jest.mock('@/modules/product-list/ProductList');

describe('ProductListPage', () => {
  it('shows the page heading above the product list', () => {
    jest.mocked(ProductList).mockReturnValue(<p>product list</p>);

    render(<ProductListPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: COPY.products.heading })
    ).toBeInTheDocument();
    expect(screen.getByText('product list')).toBeInTheDocument();
  });
});
