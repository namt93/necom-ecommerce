import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { COPY } from '@/constants/copy';
import { useMutationDeleteAddress } from '@/services/api/addresses';
import type { Address } from '@/types/address';
import { formatAddress } from '@/utils/formatAddress';

export interface Props {
  address: Address;
  onClose: () => void;
}

export function DeleteAddressDialog({ address, onClose }: Props) {
  const { mutate, isPending, isError } = useMutationDeleteAddress();
  const copy = COPY.addresses.removeDialog;

  const close = () => {
    if (!isPending) onClose();
  };

  return (
    <Dialog open maxWidth="xs" fullWidth onClose={close}>
      <DialogTitle>{copy.title}</DialogTitle>
      <DialogContent>
        {isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {copy.error}
          </Alert>
        )}
        <DialogContentText>
          {copy.message(address.recipientName, formatAddress(address))}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={close} disabled={isPending}>
          {copy.cancel}
        </Button>
        <Button
          color="error"
          variant="contained"
          disabled={isPending}
          onClick={() => mutate(address.id, { onSuccess: onClose })}
        >
          {copy.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
