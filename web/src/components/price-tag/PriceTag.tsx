import { Chip, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { formatPrice } from '@/utils/formatPrice';

export interface Props {
  price: number | null;
  salePrice: number | null;
}

export function PriceTag({ price, salePrice }: Props) {
  if (price === null) {
    return (
      <Typography variant="body2" color="text.secondary">
        {COPY.products.priceUnavailable}
      </Typography>
    );
  }

  if (salePrice === null || salePrice >= price) {
    return (
      <Typography variant="subtitle1" fontWeight={600}>
        {formatPrice(price)}
      </Typography>
    );
  }

  const percent = Math.round(((price - salePrice) / price) * 100);

  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
      <Typography variant="subtitle1" fontWeight={700} color="error.main">
        {formatPrice(salePrice)}
      </Typography>
      <Typography
        component="del"
        variant="body2"
        color="text.secondary"
        sx={{ textDecoration: 'line-through' }}
      >
        {formatPrice(price)}
      </Typography>
      {percent > 0 && (
        <Chip
          size="small"
          color="error"
          label={COPY.products.discount(percent)}
        />
      )}
    </Stack>
  );
}
