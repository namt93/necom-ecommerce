import { Button, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { formatPrice } from '@/utils/formatPrice';

export interface Props {
  subtotal: number;
  hasExcludedItems: boolean;
}

export function CartSummary({ subtotal, hasExcludedItems }: Props) {
  return (
    <Stack
      component="section"
      aria-label={COPY.cart.summary}
      spacing={2}
      sx={{ position: { md: 'sticky' }, top: { md: 24 }, py: 2.5 }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2}>
        <Typography>{COPY.cart.subtotal}</Typography>
        <Typography variant="h4" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatPrice(subtotal)}
        </Typography>
      </Stack>
      {hasExcludedItems && (
        <Typography variant="body2" color="text.secondary">
          {COPY.cart.excluded}
        </Typography>
      )}
      <Button variant="contained" size="large" disabled>
        {COPY.cart.checkout}
      </Button>
      <Typography variant="caption" color="text.secondary">
        {COPY.cart.checkoutComingSoon}
      </Typography>
    </Stack>
  );
}
