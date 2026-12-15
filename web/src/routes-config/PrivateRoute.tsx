import type { ReactNode } from 'react';
import { LinearProgress } from '@mui/material';
import { Navigate, useLocation } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';

export interface Props {
  children: ReactNode;
}

export function PrivateRoute({ children }: Props) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LinearProgress aria-label={COPY.loading} />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTE_NAMES.login} replace state={{ returnTo: location }} />;
  }

  return <>{children}</>;
}
