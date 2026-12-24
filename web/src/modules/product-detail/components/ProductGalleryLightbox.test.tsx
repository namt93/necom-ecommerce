import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { ProductGalleryLightbox } from './ProductGalleryLightbox';

jest.mock('@/config', () => ({
  config: { assetBase: '' },
}));

const IMAGES = [{ path: 'images/a.jpg' }, { path: 'images/b.jpg' }, { path: 'images/c.jpg' }];

const setup = (index: number, images = IMAGES) => {
  const onIndexChange = jest.fn();
  const onClose = jest.fn();
  render(
    <ProductGalleryLightbox
      name="Áo"
      images={images}
      index={index}
      onIndexChange={onIndexChange}
      onClose={onClose}
    />
  );
  return { onIndexChange, onClose };
};

describe('ProductGalleryLightbox', () => {
  it('is a dialog named after the gallery', () => {
    setup(0);

    expect(screen.getByRole('dialog', { name: COPY.productDetail.gallery })).toBeInTheDocument();
  });

  it('shows the image at the index with its position', () => {
    setup(1);

    expect(screen.getByRole('img', { name: 'Áo' })).toHaveAttribute('src', '/images/b.jpg');
    expect(screen.getByText(COPY.productDetail.imageCounter(2, 3))).toBeInTheDocument();
  });

  it('asks for the next and previous image, wrapping at the ends', async () => {
    const { onIndexChange } = setup(2);

    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.nextImage }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.previousImage }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('asks for the neighbouring image on the arrow keys', async () => {
    const { onIndexChange } = setup(0);

    await userEvent.keyboard('{ArrowLeft}');
    expect(onIndexChange).toHaveBeenLastCalledWith(2);

    await userEvent.keyboard('{ArrowRight}');
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('closes from the close button and from Escape', async () => {
    const { onClose } = setup(0);

    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.closeImage }));
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes when the empty space around the image is clicked', async () => {
    const { onClose } = setup(0);

    await userEvent.click(screen.getByTestId('lightbox-backdrop'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open when the image itself is clicked', async () => {
    const { onClose } = setup(0);

    await userEvent.click(screen.getByRole('img', { name: 'Áo' }));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('has no arrows and ignores the arrow keys with one image', async () => {
    const { onIndexChange } = setup(0, [{ path: 'images/a.jpg' }]);

    await userEvent.keyboard('{ArrowRight}');

    expect(onIndexChange).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: COPY.productDetail.nextImage })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: COPY.productDetail.previousImage })
    ).not.toBeInTheDocument();
  });
});
