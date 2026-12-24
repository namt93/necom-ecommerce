import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { render, screen, within } from '@/test/test-utils';
import { ProductGallery } from './ProductGallery';

jest.mock('@/config', () => ({
  config: { assetBase: '' },
}));

const IMAGES = [{ path: 'images/a.jpg' }, { path: 'images/b.jpg' }, { path: 'images/c.jpg' }];

const bigImage = () => screen.getByRole('img', { name: 'Áo' });
const thumbnail = (n: number, total = IMAGES.length) =>
  screen.getByRole('button', { name: COPY.productDetail.showImage(n, total) });

describe('ProductGallery', () => {
  it('shows the first image large, loaded eagerly, with one thumbnail per image', () => {
    render(<ProductGallery name="Áo" images={IMAGES} />);

    expect(bigImage()).toHaveAttribute('src', '/images/a.jpg');
    expect(bigImage()).toHaveAttribute('loading', 'eager');
    expect(screen.getByRole('group', { name: COPY.productDetail.gallery })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Xem ảnh \d+ trên 3$/ })).toHaveLength(3);
    expect(thumbnail(1)).toHaveAttribute('aria-current', 'true');
    expect(thumbnail(2)).toHaveAttribute('aria-current', 'false');
  });

  it('shows no thumbnails when there is a single image', () => {
    render(<ProductGallery name="Áo" images={[{ path: 'images/a.jpg' }]} />);

    expect(bigImage()).toHaveAttribute('src', '/images/a.jpg');
    expect(screen.queryByRole('button', { name: /^Xem ảnh \d+ trên/ })).not.toBeInTheDocument();
  });

  it('shows one placeholder that cannot be zoomed when the product has no image', () => {
    render(<ProductGallery name="Áo" images={[]} />);

    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: COPY.products.noImage })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: COPY.productDetail.gallery })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the hovered thumbnail in the large image', async () => {
    render(<ProductGallery name="Áo" images={IMAGES} />);

    await userEvent.hover(thumbnail(3));

    expect(bigImage()).toHaveAttribute('src', '/images/c.jpg');
    expect(thumbnail(3)).toHaveAttribute('aria-current', 'true');
    expect(thumbnail(1)).toHaveAttribute('aria-current', 'false');
  });

  it('goes back to the first image when the images change', async () => {
    const { rerender } = render(<ProductGallery name="Áo" images={IMAGES} />);
    await userEvent.hover(thumbnail(3));

    rerender(
      <ProductGallery name="Áo" images={[{ path: 'images/x.jpg' }, { path: 'images/y.jpg' }]} />
    );

    expect(bigImage()).toHaveAttribute('src', '/images/x.jpg');
  });

  describe('full-screen view', () => {
    const dialog = () => screen.getByRole('dialog', { name: COPY.productDetail.gallery });

    it('opens on the large image at the current image', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);
      await userEvent.hover(thumbnail(2));

      await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.zoomImage }));

      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(2, 3))).toBeInTheDocument();
      expect(within(dialog()).getByRole('img', { name: 'Áo' })).toHaveAttribute(
        'src',
        '/images/b.jpg'
      );
    });

    it('opens from the keyboard on a thumbnail', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);

      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');

      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(2, 3))).toBeInTheDocument();
    });

    it('opens at the clicked thumbnail', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);

      await userEvent.click(thumbnail(3));

      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(3, 3))).toBeInTheDocument();
      expect(within(dialog()).getByRole('img', { name: 'Áo' })).toHaveAttribute(
        'src',
        '/images/c.jpg'
      );
    });

    it('moves with the arrow buttons and wraps around', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);
      await userEvent.click(thumbnail(3));

      await userEvent.click(
        within(dialog()).getByRole('button', { name: COPY.productDetail.nextImage })
      );
      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(1, 3))).toBeInTheDocument();

      await userEvent.click(
        within(dialog()).getByRole('button', { name: COPY.productDetail.previousImage })
      );
      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(3, 3))).toBeInTheDocument();
    });

    it('moves with the left and right arrow keys', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);
      await userEvent.click(thumbnail(1));

      await userEvent.keyboard('{ArrowRight}');
      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(2, 3))).toBeInTheDocument();

      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(3, 3))).toBeInTheDocument();
    });

    it('keeps the image it was left on in the large image after closing', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);
      await userEvent.click(thumbnail(1));
      await userEvent.keyboard('{ArrowRight}');

      await userEvent.click(
        within(dialog()).getByRole('button', { name: COPY.productDetail.closeImage })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(bigImage()).toHaveAttribute('src', '/images/b.jpg');
    });

    it('closes with Escape', async () => {
      render(<ProductGallery name="Áo" images={IMAGES} />);
      await userEvent.click(thumbnail(1));

      await userEvent.keyboard('{Escape}');

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('has no arrows and ignores the arrow keys with a single image', async () => {
      render(<ProductGallery name="Áo" images={[{ path: 'images/a.jpg' }]} />);
      await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.zoomImage }));

      await userEvent.keyboard('{ArrowRight}');

      expect(
        screen.queryByRole('button', { name: COPY.productDetail.nextImage })
      ).not.toBeInTheDocument();
      expect(within(dialog()).getByText(COPY.productDetail.imageCounter(1, 1))).toBeInTheDocument();
    });
  });
});
