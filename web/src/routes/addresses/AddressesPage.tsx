import { Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';
import { AddressBook } from '@/modules/addresses/AddressBook';

export default function AddressesPage() {
  return (
    <Stack spacing={3} sx={{ maxWidth: 720, mx: 'auto' }}>
      <Typography variant="h4" component="h1">
        {COPY.addresses.heading}
      </Typography>
      <AddressBook />
    </Stack>
  );
}
