import { useEffect } from 'react';
import { LinearProgress } from '@mui/material';
import { Navigate, useLocation } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';

export default function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const state: { returnTo?: { pathname: string; search: string } } | null = useLocation().state;
  const returnTo = state?.returnTo
    ? `${state.returnTo.pathname}${state.returnTo.search}`
    : ROUTE_NAMES.home;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      void login(returnTo);
    }
  }, [isLoading, isAuthenticated, login, returnTo]);

  if (isAuthenticated) {
    return <Navigate to={returnTo} replace />;
  }

  return <LinearProgress aria-label={COPY.auth.redirecting} />;
}
