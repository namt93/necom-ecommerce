import { useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import type { AuthState } from '@/types/auth';

export function useAuth(): AuthState {
  const { isAuthenticated, isLoading, user, loginWithRedirect, logout } = useAuth0();

  const login = useCallback(
    (returnTo?: string) =>
      loginWithRedirect({
        appState: { returnTo },
        openUrl: (url: string) => window.location.replace(url),
      }),
    [loginWithRedirect]
  );

  const signOut = useCallback(
    () => logout({ logoutParams: { returnTo: window.location.origin } }),
    [logout]
  );

  return {
    isAuthenticated,
    isLoading,
    user: isAuthenticated && user?.sub ? { id: user.sub } : null,
    login,
    logout: signOut,
  };
}
