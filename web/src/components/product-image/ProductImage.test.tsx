import { fireEvent, render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { ProductImage } from './ProductImage';

jest.mock('@/config', () => ({
  config: { assetBase: 'https://cdn.example.com' },
}));

describe('ProductImage', () => {
  it('loads the image from the asset base without a doubled slash', () => {
    render(<ProductImage path="/images/a.jpg" alt="Áo" />);

    expect(screen.getByRole('img', { name: 'Áo' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/images/a.jpg'
    );
  });

  it('is lazy by default and eager when asked', () => {
    const { rerender } = render(<ProductImage path="images/a.jpg" alt="Áo" />);
    expect(screen.getByRole('img', { name: 'Áo' })).toHaveAttribute('loading', 'lazy');

    rerender(<ProductImage path="images/a.jpg" alt="Áo" loading="eager" />);
    expect(screen.getByRole('img', { name: 'Áo' })).toHaveAttribute('loading', 'eager');
  });

  it('shows the placeholder when there is no path', () => {
    render(<ProductImage path={null} alt="Áo" />);

    expect(screen.getByRole('img', { name: COPY.products.noImage })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Áo' })).not.toBeInTheDocument();
  });

  it('shows the placeholder when the image fails to load', () => {
    render(<ProductImage path="images/a.jpg" alt="Áo" />);

    fireEvent.error(screen.getByRole('img', { name: 'Áo' }));

    expect(screen.getByRole('img', { name: COPY.products.noImage })).toBeInTheDocument();
  });

  it('shows the new image after the path changes following a failed load', () => {
    const { rerender } = render(<ProductImage path="images/a.jpg" alt="Áo" />);

    fireEvent.error(screen.getByRole('img', { name: 'Áo' }));
    rerender(<ProductImage path="images/b.jpg" alt="Áo" />);

    expect(screen.getByRole('img', { name: 'Áo' })).toHaveAttribute(
      'src',
      expect.stringContaining('images/b.jpg')
    );
  });

  it('renders its children over the image', () => {
    render(
      <ProductImage path="images/a.jpg" alt="Áo">
        <span>badge</span>
      </ProductImage>
    );

    expect(screen.getByText('badge')).toBeInTheDocument();
  });
});
