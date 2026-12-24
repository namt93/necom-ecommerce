import type { KeyboardEvent, MouseEvent } from 'react';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { Box, Dialog, IconButton, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { PRODUCT_IMAGE_ASPECT_RATIO, ProductImage } from '@/components/product-image/ProductImage';
import { COPY } from '@/constants/copy';

const LIGHTBOX_VERTICAL_PADDING = 32;
const IMAGE_WIDTH_PER_HEIGHT = 0.75;
const ARROW_OFFSET = 16;

const ArrowButton = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== 'side',
})<{ side: 'left' | 'right' }>(({ side }) => ({
  position: 'absolute',
  [side]: ARROW_OFFSET,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'white',
  backgroundColor: 'rgba(0, 0, 0, 0.4)',
  zIndex: 1,
  '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
}));

export interface Props {
  name: string;
  images: { path: string }[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

export function ProductGalleryLightbox({ name, images, index, onIndexChange, onClose }: Props) {
  const total = images.length;
  const showArrows = total > 1;
  const step = (delta: number) => onIndexChange((index + delta + total) % total);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!showArrows) return;
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  };

  const handleBackdropClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <Dialog
      open
      fullScreen
      onClose={onClose}
      onKeyDown={handleKeyDown}
      PaperProps={{
        'aria-label': COPY.productDetail.gallery,
        sx: { bgcolor: 'rgba(0, 0, 0, 0.92)' },
      }}
    >
      <Typography
        variant="body1"
        sx={{ position: 'absolute', top: 16, left: 24, color: 'common.white', zIndex: 1 }}
      >
        {COPY.productDetail.imageCounter(index + 1, total)}
      </Typography>
      <IconButton
        aria-label={COPY.productDetail.closeImage}
        onClick={onClose}
        sx={{ position: 'absolute', top: 8, right: 16, color: 'common.white', zIndex: 1 }}
      >
        <CloseIcon fontSize="large" />
      </IconButton>
      {showArrows && (
        <ArrowButton
          side="left"
          aria-label={COPY.productDetail.previousImage}
          onClick={() => step(-1)}
        >
          <ChevronLeftIcon fontSize="large" />
        </ArrowButton>
      )}
      {showArrows && (
        <ArrowButton side="right" aria-label={COPY.productDetail.nextImage} onClick={() => step(1)}>
          <ChevronRightIcon fontSize="large" />
        </ArrowButton>
      )}
      <Box
        data-testid="lightbox-backdrop"
        onClick={handleBackdropClick}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}
      >
        <Box
          sx={{
            width: `min(100%, calc((100dvh - ${LIGHTBOX_VERTICAL_PADDING}px) * ${IMAGE_WIDTH_PER_HEIGHT}))`,
            aspectRatio: PRODUCT_IMAGE_ASPECT_RATIO,
          }}
        >
          <ProductImage path={images[index].path} alt={name} loading="eager" />
        </Box>
      </Box>
    </Dialog>
  );
}
