import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { formatPrice } from '@/utils/formatPrice';
import type { ProductListItem } from '@/types/product';
import { ProductCard } from './ProductCard';

vi.mock('@/config', () => ({
  config: { assetBase: 'https://cdn.example.com' },
}));

const normalise = (value: string) => value.replace(/\s/g, ' ');

const priceText = (amount: number) =>
  screen.getByText(
    (content) => normalise(content) === normalise(formatPrice(amount)),
  );

const makeProduct = (
  overrides: Partial<ProductListItem> = {},
): ProductListItem => ({
  id: 'p1',
  name: 'Áo thun oversize',
  category: { id: 'c1', name: 'Áo thun', slug: 'ao-thun' },
  imagePath: 'products/ao-thun.jpg',
  price: 199000,
  salePrice: null,
  inStock: true,
  ...overrides,
});

describe('ProductCard', () => {
  it('shows the name and the category', () => {
    render(<ProductCard product={makeProduct()} />);

    expect(
      screen.getByRole('heading', { name: 'Áo thun oversize' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Áo thun')).toBeInTheDocument();
  });

  it('loads the image lazily from the asset base', () => {
    render(
      <ProductCard
        product={makeProduct({ imagePath: '/products/ao-thun.jpg' })}
      />,
    );

    const image = screen.getByRole('img', { name: 'Áo thun oversize' });
    expect(image).toHaveAttribute(
      'src',
      'https://cdn.example.com/products/ao-thun.jpg',
    );
    expect(image).toHaveAttribute('loading', 'lazy');
  });

  it('shows the normal price', () => {
    render(<ProductCard product={makeProduct()} />);

    expect(priceText(199000)).toBeInTheDocument();
  });

  it('shows the sale price, the struck-through original and the discount', () => {
    render(
      <ProductCard
        product={makeProduct({ price: 200000, salePrice: 150000 })}
      />,
    );

    expect(priceText(150000)).toBeInTheDocument();
    expect(priceText(200000).tagName).toBe('DEL');
    expect(screen.getByText('-25%')).toBeInTheDocument();
  });

  it('rounds the discount percentage', () => {
    render(
      <ProductCard
        product={makeProduct({ price: 300000, salePrice: 200000 })}
      />,
    );

    expect(screen.getByText('-33%')).toBeInTheDocument();
  });

  it('shows the out-of-stock chip only when the product is out of stock', () => {
    const { rerender } = render(
      <ProductCard product={makeProduct({ inStock: false })} />,
    );
    expect(screen.getByText(COPY.products.outOfStock)).toBeInTheDocument();

    rerender(<ProductCard product={makeProduct({ inStock: true })} />);
    expect(
      screen.queryByText(COPY.products.outOfStock),
    ).not.toBeInTheDocument();
  });

  it('shows the unavailable text when there is no price', () => {
    render(
      <ProductCard product={makeProduct({ price: null, salePrice: null })} />,
    );

    expect(
      screen.getByText(COPY.products.priceUnavailable),
    ).toBeInTheDocument();
  });

  it('shows the placeholder when there is no image', () => {
    render(<ProductCard product={makeProduct({ imagePath: null })} />);

    expect(
      screen.getByRole('img', { name: COPY.products.noImage }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: 'Áo thun oversize' }),
    ).not.toBeInTheDocument();
  });

  it('shows the placeholder when the image fails to load', () => {
    render(<ProductCard product={makeProduct()} />);

    fireEvent.error(screen.getByRole('img', { name: 'Áo thun oversize' }));

    expect(
      screen.getByRole('img', { name: COPY.products.noImage }),
    ).toBeInTheDocument();
  });
});
