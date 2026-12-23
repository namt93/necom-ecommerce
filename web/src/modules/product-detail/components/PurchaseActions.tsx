import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material';
import { COPY } from '@/constants/copy';
import { MAX_QUANTITY } from '@/modules/product-detail/hooks/useVariantSelection';

export interface Props {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  inStock: boolean;
  compact?: boolean;
}

export function PurchaseActions({ quantity, onQuantityChange, inStock, compact = false }: Props) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Stack
        direction="row"
        alignItems="center"
        role="group"
        aria-label={COPY.productDetail.quantity}
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 6,
          display: compact ? { xs: 'none', sm: 'flex' } : 'flex',
        }}
      >
        <IconButton
          aria-label={COPY.productDetail.decreaseQuantity}
          disabled={quantity <= 1}
          onClick={() => onQuantityChange(quantity - 1)}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography
          component="output"
          aria-live="polite"
          sx={{ minWidth: 32, textAlign: 'center' }}
        >
          {quantity}
        </Typography>
        <IconButton
          aria-label={COPY.productDetail.increaseQuantity}
          disabled={quantity >= MAX_QUANTITY}
          onClick={() => onQuantityChange(quantity + 1)}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Stack>
      <Box sx={{ flex: 1 }}>
        <Button
          variant="contained"
          size={compact ? 'medium' : 'large'}
          fullWidth
          disabled
          sx={{ whiteSpace: 'nowrap' }}
        >
          {inStock ? COPY.productDetail.addToCart : COPY.products.outOfStock}
        </Button>
      </Box>
    </Stack>
  );
}
