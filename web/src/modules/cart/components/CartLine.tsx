import { Alert, Box, Button, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { PriceTag } from '@/components/price-tag/PriceTag';
import { ProductImage } from '@/components/product-image/ProductImage';
import { QuantityStepper } from '@/components/quantity-stepper/QuantityStepper';
import { productPath } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { useMutationDeleteCartItem, useMutationUpdateCartItem } from '@/services/api/cart';
import type { CartItem } from '@/types/cart';
import { formatPrice } from '@/utils/formatPrice';

export interface Props {
  item: CartItem;
}

export function CartLine({ item }: Props) {
  const updateItem = useMutationUpdateCartItem();
  const deleteItem = useMutationDeleteCartItem();
  const { variant, quantity } = item;
  const name = variant?.productName ?? COPY.cart.unavailable;
  const label = [name, variant?.name].filter(Boolean).join(', ');
  const busy = updateItem.isPending || deleteItem.isPending;
  const link = variant && productPath(variant.productSlug);

  return (
    <Box
      component="li"
      aria-label={label}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '88px 1fr', sm: '112px 1fr auto' },
        columnGap: 2,
        rowGap: 1,
        py: 2.5,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ gridRow: { xs: 'span 2', sm: 'auto' } }}>
        <ProductImage path={variant?.imagePath ?? null} alt={name} />
      </Box>
      <Stack spacing={1} alignItems="flex-start" sx={{ minWidth: 0 }}>
        {link ? (
          <Link
            component={RouterLink}
            to={link}
            variant="subtitle1"
            color="text.primary"
            underline="hover"
          >
            {name}
          </Link>
        ) : (
          <Typography color="text.secondary">{name}</Typography>
        )}
        {variant && (
          <>
            <Typography variant="body2" color="text.secondary">
              {variant.name}
            </Typography>
            <PriceTag price={variant.price} salePrice={variant.salePrice} />
          </>
        )}
        {variant && !variant.inStock && (
          <Typography variant="body2" color="error">
            {COPY.products.outOfStock}
          </Typography>
        )}
        <Stack direction="row" spacing={1} alignItems="center">
          {variant?.inStock && (
            <QuantityStepper
              quantity={quantity}
              onChange={(next) => updateItem.mutate({ id: item.id, quantity: next })}
              label={COPY.cart.quantityLabel(label)}
              disabled={busy}
            />
          )}
          <Button
            color="inherit"
            aria-label={COPY.cart.removeLabel(label)}
            disabled={busy}
            onClick={() => deleteItem.mutate(item.id)}
          >
            {COPY.cart.remove}
          </Button>
        </Stack>
        {updateItem.isError && <Alert severity="error">{COPY.cart.updateError}</Alert>}
        {deleteItem.isError && <Alert severity="error">{COPY.cart.removeError}</Alert>}
      </Stack>
      {variant?.inStock && (
        <Typography
          variant="subtitle1"
          fontWeight={600}
          sx={{
            gridColumn: { xs: 2, sm: 'auto' },
            textAlign: 'right',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatPrice((variant.salePrice ?? variant.price) * quantity)}
        </Typography>
      )}
    </Box>
  );
}
