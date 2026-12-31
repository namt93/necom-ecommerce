import { useRef } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { AddToCartToast } from '@/modules/product-detail/components/AddToCartToast';
import { ProductDetailLayout } from '@/modules/product-detail/components/ProductDetailLayout';
import { ProductGallery } from '@/modules/product-detail/components/ProductGallery';
import { ProductSummary } from '@/modules/product-detail/components/ProductSummary';
import { StickyPurchaseBar } from '@/modules/product-detail/components/StickyPurchaseBar';
import { useAddToCart } from '@/modules/product-detail/hooks/useAddToCart';
import { useScrolledPast } from '@/modules/product-detail/hooks/useScrolledPast';
import { useVariantSelection } from '@/modules/product-detail/hooks/useVariantSelection';
import { useQueryProduct } from '@/services/api/products';
import type { ProductDetail as ProductDetailData } from '@/types/product';
import { readListSearch } from '@/utils/listSearchState';
import { ProductDetailSkeleton } from './ProductDetailSkeleton';

const NOT_FOUND_STATUSES = [400, 404];

function useListLink() {
  const { state } = useLocation();
  return { pathname: ROUTE_NAMES.home, search: readListSearch(state) };
}

function BackLink() {
  const listLink = useListLink();

  return (
    <Button component={RouterLink} to={listLink} sx={{ alignSelf: 'flex-start' }}>
      {COPY.productDetail.backToList}
    </Button>
  );
}

interface ContentProps {
  product: ProductDetailData;
}

function ProductDetailContent({ product }: ContentProps) {
  const selection = useVariantSelection(product);
  const addToCart = useAddToCart();
  const actionsRef = useRef<HTMLDivElement>(null);
  const scrolledPast = useScrolledPast(actionsRef);

  return (
    <Stack spacing={2}>
      <BackLink />
      <ProductDetailLayout
        gallery={<ProductGallery name={product.name} images={selection.images} />}
        summary={
          <ProductSummary
            product={product}
            selection={selection}
            addToCart={addToCart}
            actionsRef={actionsRef}
          />
        }
      />
      {scrolledPast && (
        <StickyPurchaseBar product={product} selection={selection} addToCart={addToCart} />
      )}
      <AddToCartToast {...addToCart.toast} />
    </Stack>
  );
}

export interface Props {
  productSlug: string;
}

export function ProductDetail({ productSlug }: Props) {
  const listLink = useListLink();
  const { data, error, isPending, isError, refetch } = useQueryProduct(productSlug);

  if (isPending) return <ProductDetailSkeleton />;

  const isNotFound =
    isError && error.response !== undefined && NOT_FOUND_STATUSES.includes(error.response.status);

  if (data && !isNotFound) return <ProductDetailContent product={data} />;

  if (isNotFound) {
    return (
      <Stack spacing={2} alignItems="center" textAlign="center" sx={{ py: 8 }}>
        <Typography variant="h4" component="h1">
          {COPY.productDetail.notFoundTitle}
        </Typography>
        <Typography color="text.secondary">{COPY.productDetail.notFoundMessage}</Typography>
        <Button component={RouterLink} to={listLink} variant="contained">
          {COPY.productDetail.backToList}
        </Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <BackLink />
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => refetch()}>
            {COPY.productDetail.retry}
          </Button>
        }
      >
        {COPY.productDetail.error}
      </Alert>
    </Stack>
  );
}
