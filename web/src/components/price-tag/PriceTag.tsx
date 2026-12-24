import { Chip, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { formatPrice } from '@/utils/formatPrice';

const SEMI_BOLD = 600;
const BOLD = 700;

export interface Props {
  price: number | null;
  salePrice: number | null;
  size?: 'medium' | 'large';
}

export function PriceTag({ price, salePrice, size = 'medium' }: Props) {
  const large = size === 'large';
  const priceVariant = large ? 'h4' : 'subtitle1';

  if (price === null) {
    return (
      <Typography variant="body2" color="text.secondary">
        {COPY.products.priceUnavailable}
      </Typography>
    );
  }

  if (salePrice === null || salePrice >= price) {
    return (
      <Typography variant={priceVariant} fontWeight={large ? BOLD : SEMI_BOLD}>
        {formatPrice(price)}
      </Typography>
    );
  }

  const percent = Math.round(((price - salePrice) / price) * 100);

  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
      <Typography variant={priceVariant} fontWeight={700} color="error.main">
        {formatPrice(salePrice)}
      </Typography>
      <Typography
        component="del"
        variant={large ? 'body1' : 'body2'}
        color="text.secondary"
        sx={{ textDecoration: 'line-through' }}
      >
        {formatPrice(price)}
      </Typography>
      {percent > 0 && (
        <Chip
          size={large ? 'medium' : 'small'}
          color="error"
          label={COPY.products.discount(percent)}
        />
      )}
    </Stack>
  );
}
