import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { COPY } from '@/constants/copy';
import type { Address } from '@/types/address';
import { formatAddress } from '@/utils/formatAddress';
import { formatPhone } from '@/utils/formatPhone';

const ParcelStripe = styled('div')(({ theme }) => ({
  height: theme.spacing(1),
  backgroundImage: `repeating-linear-gradient(135deg, ${theme.palette.primary.main} 0 14px, transparent 14px 20px, ${theme.palette.common.black} 20px 34px, transparent 34px 40px)`,
}));

export interface Props {
  address: Address;
  hasOtherAddresses: boolean;
  disabled: boolean;
  onEdit: (address: Address) => void;
  onDelete: (address: Address) => void;
  onSetDefault: (address: Address) => void;
}

export function AddressCard({
  address,
  hasOtherAddresses,
  disabled,
  onEdit,
  onDelete,
  onSetDefault,
}: Props) {
  const { recipientName, phone, isDefault } = address;

  return (
    <Card variant="outlined" sx={isDefault ? { borderColor: 'primary.main' } : undefined}>
      {isDefault && <ParcelStripe aria-hidden />}
      <CardContent sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h6" component="h2">
              {recipientName}
            </Typography>
            <Typography>{formatPhone(phone)}</Typography>
            <Typography color="text.secondary">{formatAddress(address)}</Typography>
          </Box>
          {isDefault && <Chip color="primary" size="small" label={COPY.addresses.defaultBadge} />}
        </Stack>
        {isDefault && hasOtherAddresses && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {COPY.addresses.keepDefaultHint}
          </Typography>
        )}
      </CardContent>
      <CardActions sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {!isDefault && (
          <Button
            size="small"
            disabled={disabled}
            aria-label={COPY.addresses.setDefaultLabel(recipientName)}
            onClick={() => onSetDefault(address)}
          >
            {COPY.addresses.setDefault}
          </Button>
        )}
        <Button
          size="small"
          disabled={disabled}
          aria-label={COPY.addresses.editLabel(recipientName)}
          onClick={() => onEdit(address)}
        >
          {COPY.addresses.edit}
        </Button>
        {!isDefault && (
          <Button
            size="small"
            color="error"
            disabled={disabled}
            aria-label={COPY.addresses.removeLabel(recipientName)}
            onClick={() => onDelete(address)}
          >
            {COPY.addresses.remove}
          </Button>
        )}
      </CardActions>
    </Card>
  );
}
