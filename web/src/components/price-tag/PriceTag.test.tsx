import { render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { getByPrice, queryAllByPrice } from '@/test/price';
import { PriceTag } from './PriceTag';

describe('PriceTag', () => {
  it('shows the unavailable text when there is no price, even with a sale price', () => {
    render(<PriceTag price={null} salePrice={100000} />);

    expect(screen.getByText(COPY.products.priceUnavailable)).toBeInTheDocument();
    expect(queryAllByPrice(100000)).toHaveLength(0);
  });

  it('shows only the price when there is no sale', () => {
    const { container } = render(<PriceTag price={199000} salePrice={null} />);

    expect(getByPrice(199000)).toBeInTheDocument();
    expect(container.querySelector('del')).not.toBeInTheDocument();
  });

  it.each([200000, 250000])(
    'ignores a sale price of %i that is not below the price',
    (salePrice) => {
      const { container } = render(<PriceTag price={200000} salePrice={salePrice} />);

      expect(queryAllByPrice(200000)).toHaveLength(1);
      expect(getByPrice(200000).tagName).not.toBe('DEL');
      expect(container.querySelector('del')).not.toBeInTheDocument();
      expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
    }
  );

  it('shows the sale price, the struck-through original and the discount', () => {
    render(<PriceTag price={200000} salePrice={150000} />);

    expect(getByPrice(150000)).toBeInTheDocument();
    expect(getByPrice(200000).tagName).toBe('DEL');
    expect(screen.getByText(COPY.products.discount(25))).toBeInTheDocument();
  });

  it('hides the discount chip when the discount rounds to 0%', () => {
    render(<PriceTag price={1000000} salePrice={999000} />);

    expect(getByPrice(999000)).toBeInTheDocument();
    expect(getByPrice(1000000).tagName).toBe('DEL');
    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
  });

  it('shows a larger price when the size is large', () => {
    const { rerender } = render(<PriceTag price={199000} salePrice={null} size="large" />);
    expect(getByPrice(199000).tagName).toBe('H4');

    rerender(<PriceTag price={200000} salePrice={150000} size="large" />);
    expect(getByPrice(150000).tagName).toBe('H4');
    expect(getByPrice(200000).tagName).toBe('DEL');
    expect(screen.getByText(COPY.products.discount(25))).toBeInTheDocument();
  });
});
