import { Alert, Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { CartLine } from '@/modules/cart/components/CartLine';
import { CartSummary } from '@/modules/cart/components/CartSummary';
import { useQueryCart } from '@/services/api/cart';

export function Cart() {
  const { data, isPending, isError, refetch } = useQueryCart();

  if (isPending) return <LinearProgress aria-label={COPY.cart.loading} />;

  const loadError = isError && (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={() => refetch()}>
          {COPY.cart.retry}
        </Button>
      }
    >
      {COPY.cart.error}
    </Alert>
  );

  if (!data) return loadError;

  if (data.items.length === 0) {
    return (
      <Stack spacing={2} alignItems="flex-start">
        <Typography color="text.secondary">{COPY.cart.empty}</Typography>
        <Button component={RouterLink} to={ROUTE_NAMES.home} variant="contained">
          {COPY.cart.browse}
        </Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      {loadError}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 320px' },
          columnGap: 6,
          alignItems: 'start',
        }}
      >
        <Box
          component="ul"
          sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'divider' }}
        >
          {data.items.map((item) => (
            <CartLine key={item.id} item={item} />
          ))}
        </Box>
        <CartSummary
          subtotal={data.subtotal}
          hasExcludedItems={data.items.some((item) => !item.variant?.inStock)}
        />
      </Box>
    </Stack>
  );
}
