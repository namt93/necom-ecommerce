import { Card, CardActionArea, CardContent, Chip, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { Link as RouterLink, useLocation } from 'react-router';
import { PriceTag } from '@/components/price-tag/PriceTag';
import { ProductImage } from '@/components/product-image/ProductImage';
import { productPath } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import type { ProductListItem } from '@/types/product';
import { toListSearchState } from '@/utils/listSearchState';

const StockChip = styled(Chip)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  left: theme.spacing(1),
}));

const nameClamp = {
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
} as const;

export interface Props {
  product: ProductListItem;
}

export function ProductCard({ product }: Props) {
  const { search } = useLocation();

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardActionArea
        component={RouterLink}
        to={productPath(product.slug)}
        state={toListSearchState(search)}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <ProductImage path={product.imagePath} alt={product.name}>
          {!product.inStock && <StockChip size="small" label={COPY.products.outOfStock} />}
        </ProductImage>
        <CardContent sx={{ flex: 1 }}>
          <Typography variant="subtitle1" component="h2" gutterBottom sx={nameClamp}>
            {product.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p">
            {product.category.name}
          </Typography>
          <PriceTag price={product.price} salePrice={product.salePrice} />
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
