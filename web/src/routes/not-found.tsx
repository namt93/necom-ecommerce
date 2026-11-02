import { Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';

export default function NotFound() {
  return (
    <Stack spacing={2} alignItems="center" textAlign="center" sx={{ py: 8 }}>
      <Typography variant="h4" component="h1">
        {COPY.notFound.title}
      </Typography>
      <Typography color="text.secondary">{COPY.notFound.message}</Typography>
      <Button component={RouterLink} to={ROUTE_NAMES.home} variant="contained">
        {COPY.notFound.backHome}
      </Button>
    </Stack>
  );
}
