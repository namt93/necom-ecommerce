import { Suspense } from 'react';
import { LinearProgress } from '@mui/material';
import { COPY } from '@/constants/copy';
import { AddressPrompt } from '@/modules/addresses/AddressPrompt';
import { RenderRoutes } from '@/routes-config/handle';
import { ROUTES } from '@/routes-config/routes';
import { useSyncCurrentUser } from '@/services/auth/useSyncCurrentUser';

export default function Root() {
  useSyncCurrentUser();

  return (
    <Suspense fallback={<LinearProgress aria-label={COPY.loading} />}>
      <RenderRoutes routes={ROUTES} />
      <AddressPrompt />
    </Suspense>
  );
}
