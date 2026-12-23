import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { ProductGallery } from './ProductGallery';

jest.mock('@/config', () => ({
  config: { assetBase: '' },
}));

describe('ProductGallery', () => {
  it('shows every image, the first one eagerly', () => {
    render(
      <ProductGallery name="Áo" images={[{ path: 'images/a.jpg' }, { path: 'images/b.jpg' }]} />
    );

    const images = screen.getAllByRole('img', { name: 'Áo' });
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', '/images/a.jpg');
    expect(images[0]).toHaveAttribute('loading', 'eager');
    expect(images[1]).toHaveAttribute('src', '/images/b.jpg');
    expect(images[1]).toHaveAttribute('loading', 'lazy');
    expect(screen.getByRole('list', { name: COPY.productDetail.gallery })).toBeInTheDocument();
  });

  it('shows one placeholder when the product has no image', () => {
    render(<ProductGallery name="Áo" images={[]} />);

    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: COPY.products.noImage })).toBeInTheDocument();
  });
});
