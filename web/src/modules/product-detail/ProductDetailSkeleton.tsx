import { Box, Skeleton, Stack } from '@mui/material';
import { PRODUCT_IMAGE_ASPECT_RATIO } from '@/components/product-image/ProductImage';
import { COPY } from '@/constants/copy';
import { ProductDetailLayout } from '@/modules/product-detail/components/ProductDetailLayout';

export function ProductDetailSkeleton() {
  return (
    <Box aria-busy="true" aria-label={COPY.productDetail.loading}>
      <ProductDetailLayout
        gallery={
          <Skeleton
            variant="rectangular"
            width="100%"
            height="auto"
            sx={{ aspectRatio: PRODUCT_IMAGE_ASPECT_RATIO }}
          />
        }
        summary={
          <Stack spacing={2}>
            <Skeleton width="80%" height={48} />
            <Skeleton width="30%" />
            <Skeleton width="40%" height={40} />
            <Skeleton width="60%" height={56} />
            <Skeleton width="100%" height={56} />
          </Stack>
        }
      />
    </Box>
  );
}
