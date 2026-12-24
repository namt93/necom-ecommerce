import { Route, Routes } from 'react-router';
import { COPY } from '@/constants/copy';
import { useQueryProduct } from '@/services/api/products';
import { render, screen } from '@/test/test-utils';
import ProductDetailPage from './ProductDetailPage';

jest.mock('@/services/api/products');

type ProductQuery = ReturnType<typeof useQueryProduct>;

describe('ProductDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    jest.mocked(useQueryProduct).mockReturnValue({ isPending: true } as ProductQuery);
  });

  it('loads the product for the slug in the URL', () => {
    render(
      <Routes>
        <Route path="/products/:slug" element={<ProductDetailPage />} />
      </Routes>,
      { route: '/products/ao-thun-abc' }
    );

    expect(useQueryProduct).toHaveBeenCalledWith('ao-thun-abc');
    expect(screen.getByLabelText(COPY.productDetail.loading)).toBeInTheDocument();
  });

  it('scrolls to the top when the page opens', () => {
    render(
      <Routes>
        <Route path="/products/:slug" element={<ProductDetailPage />} />
      </Routes>,
      { route: '/products/ao-thun-abc' }
    );

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it('shows the not-found page when the URL has no slug', () => {
    render(<ProductDetailPage />);

    expect(screen.getByRole('heading', { name: COPY.notFound.title })).toBeInTheDocument();
    expect(useQueryProduct).not.toHaveBeenCalled();
  });
});
