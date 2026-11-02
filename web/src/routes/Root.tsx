import { Suspense } from 'react';
import { LinearProgress } from '@mui/material';
import { COPY } from '@/constants/copy';
import { RenderRoutes, ROUTES } from '@/routes-config';

export default function Root() {
  return (
    <Suspense fallback={<LinearProgress aria-label={COPY.loading} />}>
      <RenderRoutes routes={ROUTES} />
    </Suspense>
  );
}
