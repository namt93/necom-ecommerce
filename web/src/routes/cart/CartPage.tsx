import { Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { Cart } from '@/modules/cart/Cart';

export default function CartPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {COPY.cart.heading}
      </Typography>
      <Cart />
    </Stack>
  );
}
