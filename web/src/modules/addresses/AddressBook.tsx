import { useState } from 'react';
import { Add as AddIcon } from '@mui/icons-material';
import { Alert, Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { AddressCard } from '@/modules/addresses/components/AddressCard';
import { AddressFormDialog } from '@/modules/addresses/components/AddressFormDialog';
import { DeleteAddressDialog } from '@/modules/addresses/components/DeleteAddressDialog';
import { useMutationUpdateAddress, useQueryAddresses } from '@/services/api/addresses';
import type { Address } from '@/types/address';

type OpenDialog =
  { type: 'create' } | { type: 'edit'; address: Address } | { type: 'delete'; address: Address };

export function AddressBook() {
  const { data, isPending, isError, refetch } = useQueryAddresses();
  const setDefault = useMutationUpdateAddress();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  if (isPending) return <LinearProgress aria-label={COPY.addresses.loading} />;

  const loadError = isError && (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={() => refetch()}>
          {COPY.addresses.retry}
        </Button>
      }
    >
      {COPY.addresses.error}
    </Alert>
  );

  if (!data) return loadError;

  const isFull = data.total >= data.limit;
  const edited = dialog?.type === 'edit' ? dialog.address : undefined;

  return (
    <Stack spacing={2}>
      {loadError}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          disabled={isFull}
          onClick={() => setDialog({ type: 'create' })}
        >
          {COPY.addresses.add}
        </Button>
      </Box>
      {isFull && <Alert severity="info">{COPY.addresses.limitReached(data.limit)}</Alert>}
      {setDefault.isError && <Alert severity="error">{COPY.addresses.setDefaultError}</Alert>}
      {data.total === 0 && <Typography color="text.secondary">{COPY.addresses.empty}</Typography>}
      {data.items.map((address) => (
        <AddressCard
          key={address.id}
          address={address}
          hasOtherAddresses={data.total > 1}
          disabled={setDefault.isPending}
          onEdit={() => setDialog({ type: 'edit', address })}
          onDelete={() => setDialog({ type: 'delete', address })}
          onSetDefault={() => setDefault.mutate({ id: address.id, changes: { isDefault: true } })}
        />
      ))}
      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <AddressFormDialog
          title={edited ? COPY.addresses.form.editTitle : COPY.addresses.form.createTitle}
          cancelLabel={COPY.addresses.form.cancel}
          address={edited}
          canChooseDefault={edited ? !edited.isDefault : data.total > 0}
          onClose={close}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteAddressDialog address={dialog.address} onClose={close} />
      )}
    </Stack>
  );
}
