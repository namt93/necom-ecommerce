import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { useAuth } from '@/services/auth/useAuth';

export interface Props {
  children: ReactNode;
}

export function PrivateRoute({ children }: Props) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate to={ROUTE_NAMES.login} replace state={{ returnTo: location }} />
    );
  }

  return <>{children}</>;
}
