import { useState } from 'react';
import { ButtonBase, Stack } from '@mui/material';
import { styled } from '@mui/material/styles';
import { ProductImage } from '@/components/product-image/ProductImage';
import { COPY } from '@/constants/copy';
import { ProductGalleryLightbox } from './ProductGalleryLightbox';

const THUMBNAIL_COLUMNS = 5;
const GALLERY_VIEWPORT_OFFSET = 180;
const GALLERY_HEIGHT_PER_WIDTH = 1.6;
const GALLERY_MIN_WIDTH = 320;

const MainImageButton = styled(ButtonBase)({
  display: 'block',
  width: '100%',
  cursor: 'zoom-in',
});

const Thumbnails = styled('ul')(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing(1),
  gridTemplateColumns: `repeat(${THUMBNAIL_COLUMNS}, minmax(0, 1fr))`,
  listStyle: 'none',
  margin: 0,
  padding: 0,
}));

const ThumbnailButton = styled(ButtonBase, {
  shouldForwardProp: (prop) => prop !== 'active',
})<{ active: boolean }>(({ theme, active }) => ({
  display: 'block',
  width: '100%',
  border: `2px solid ${active ? theme.palette.primary.main : 'transparent'}`,
}));

export interface Props {
  name: string;
  images: { path: string }[];
}

function GalleryContent({ name, images }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasImages = images.length > 0;
  const showThumbnails = images.length > 1;

  return (
    <Stack
      spacing={1}
      aria-label={COPY.productDetail.gallery}
      role="group"
      sx={{
        mx: 'auto',
        width: `min(100%, max(${GALLERY_MIN_WIDTH}px, calc((100vh - ${GALLERY_VIEWPORT_OFFSET}px) / ${GALLERY_HEIGHT_PER_WIDTH})))`,
      }}
    >
      {hasImages ? (
        <MainImageButton
          aria-label={COPY.productDetail.zoomImage}
          onClick={() => setLightboxIndex(activeIndex)}
        >
          <ProductImage path={images[activeIndex].path} alt={name} loading="eager" />
        </MainImageButton>
      ) : (
        <ProductImage path={null} alt={name} />
      )}
      {showThumbnails && (
        <Thumbnails>
          {images.map((image, index) => (
            <li key={image.path}>
              <ThumbnailButton
                active={index === activeIndex}
                aria-label={COPY.productDetail.showImage(index + 1, images.length)}
                aria-current={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  setActiveIndex(index);
                  setLightboxIndex(index);
                }}
              >
                <ProductImage path={image.path} alt="" />
              </ThumbnailButton>
            </li>
          ))}
        </Thumbnails>
      )}
      {lightboxIndex !== null && (
        <ProductGalleryLightbox
          name={name}
          images={images}
          index={lightboxIndex}
          onIndexChange={(index) => {
            setLightboxIndex(index);
            setActiveIndex(index);
          }}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </Stack>
  );
}

export function ProductGallery({ name, images }: Props) {
  return (
    <GalleryContent key={images.map((image) => image.path).join('|')} name={name} images={images} />
  );
}
