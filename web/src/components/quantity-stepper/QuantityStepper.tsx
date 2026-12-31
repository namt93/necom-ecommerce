import { IconButton, Stack, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material';
import { MAX_QUANTITY } from '@/constants/cart';
import { COPY } from '@/constants/copy';

export interface Props {
  quantity: number;
  onChange: (quantity: number) => void;
  label: string;
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

export function QuantityStepper({ quantity, onChange, label, disabled = false, sx }: Props) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      role="group"
      aria-label={label}
      sx={[
        { border: 1, borderColor: 'divider', borderRadius: 6 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <IconButton
        aria-label={COPY.productDetail.decreaseQuantity}
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <Typography component="output" aria-live="polite" sx={{ minWidth: 32, textAlign: 'center' }}>
        {quantity}
      </Typography>
      <IconButton
        aria-label={COPY.productDetail.increaseQuantity}
        disabled={disabled || quantity >= MAX_QUANTITY}
        onClick={() => onChange(quantity + 1)}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Stack>
  );
}
