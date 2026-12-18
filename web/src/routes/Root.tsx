import { Suspense } from 'react';
import { LinearProgress } from '@mui/material';
import { COPY } from '@/constants/copy';
import { RenderRoutes, ROUTES } from '@/routes-config';
import { useSyncCurrentUser } from '@/services/auth/useSyncCurrentUser';

export default function Root() {
  useSyncCurrentUser();

  return (
    <Suspense fallback={<LinearProgress aria-label={COPY.loading} />}>
      <RenderRoutes routes={ROUTES} />
    </Suspense>
  );
}
