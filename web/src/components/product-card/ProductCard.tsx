import { useState } from 'react';
import { Card, CardContent, Chip, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { ImageNotSupportedOutlined as ImageNotSupportedOutlinedIcon } from '@mui/icons-material';
import { PriceTag } from '@/components/price-tag/PriceTag';
import { config } from '@/config';
import { COPY } from '@/constants/copy';
import type { ProductListItem } from '@/types/product';

export const PRODUCT_IMAGE_ASPECT_RATIO = '3 / 4';

const ImageFrame = styled('div')(({ theme }) => ({
  position: 'relative',
  aspectRatio: PRODUCT_IMAGE_ASPECT_RATIO,
  backgroundColor: theme.palette.grey[100],
  overflow: 'hidden',
}));

const Image = styled('img')({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

const Placeholder = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: '100%',
  color: theme.palette.grey[500],
}));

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
  const [imageFailed, setImageFailed] = useState(false);
  const imageSrc =
    product.imagePath === null || imageFailed
      ? null
      : `${config.assetBase}/${product.imagePath.replace(/^\/+/, '')}`;

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <ImageFrame>
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Placeholder role="img" aria-label={COPY.products.noImage}>
            <ImageNotSupportedOutlinedIcon fontSize="large" />
          </Placeholder>
        )}
        {!product.inStock && (
          <StockChip size="small" label={COPY.products.outOfStock} />
        )}
      </ImageFrame>
      <CardContent>
        <Typography
          variant="subtitle1"
          component="h2"
          gutterBottom
          sx={nameClamp}
        >
          {product.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="p">
          {product.category.name}
        </Typography>
        <PriceTag price={product.price} salePrice={product.salePrice} />
      </CardContent>
    </Card>
  );
}
