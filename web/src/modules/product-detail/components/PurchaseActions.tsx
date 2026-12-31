import { Box, Button, Stack } from '@mui/material';
import { QuantityStepper } from '@/components/quantity-stepper/QuantityStepper';
import { COPY } from '@/constants/copy';

export interface Props {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  inStock: boolean;
  onAdd: () => void;
  adding: boolean;
  compact?: boolean;
}

export function PurchaseActions({
  quantity,
  onQuantityChange,
  inStock,
  onAdd,
  adding,
  compact = false,
}: Props) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <QuantityStepper
        quantity={quantity}
        onChange={onQuantityChange}
        label={COPY.productDetail.quantity}
        sx={{ display: compact ? { xs: 'none', sm: 'flex' } : 'flex' }}
      />
      <Box sx={{ flex: 1 }}>
        <Button
          variant="contained"
          size={compact ? 'medium' : 'large'}
          fullWidth
          disabled={!inStock || adding}
          onClick={onAdd}
          sx={{ whiteSpace: 'nowrap' }}
        >
          {inStock ? COPY.productDetail.addToCart : COPY.products.outOfStock}
        </Button>
      </Box>
    </Stack>
  );
}
