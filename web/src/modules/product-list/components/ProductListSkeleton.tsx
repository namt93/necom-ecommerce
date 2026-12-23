import { Card, CardContent, Skeleton } from '@mui/material';
import { PRODUCT_IMAGE_ASPECT_RATIO } from '@/components/product-image/ProductImage';
import { COPY } from '@/constants/copy';
import { ProductGridList } from '@/modules/product-list/components/ProductGridList';
import { PAGE_SIZE } from '@/modules/product-list/hooks/useProductListParams';

export function ProductListSkeleton() {
  return (
    <ProductGridList aria-busy="true" aria-label={COPY.products.loading}>
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <li key={index}>
          <Card variant="outlined">
            <Skeleton
              variant="rectangular"
              width="100%"
              height="auto"
              sx={{ aspectRatio: PRODUCT_IMAGE_ASPECT_RATIO }}
            />
            <CardContent>
              <Skeleton width="90%" />
              <Skeleton width="50%" />
              <Skeleton width="40%" />
            </CardContent>
          </Card>
        </li>
      ))}
    </ProductGridList>
  );
}
