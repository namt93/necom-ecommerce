import { useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { ADDRESS_PROMPT_DISMISSED_KEY, LOGIN_RETRY_KEY } from '@/constants/auth';
import type { AuthState } from '@/types/auth';

export function useAuth(): AuthState {
  const { isAuthenticated, isLoading, user, loginWithRedirect, logout } = useAuth0();

  const login = useCallback(
    (returnTo?: string) => {
      localStorage.removeItem(ADDRESS_PROMPT_DISMISSED_KEY);
      return loginWithRedirect({
        appState: { returnTo },
        openUrl: (url: string) => window.location.replace(url),
      });
    },
    [loginWithRedirect]
  );

  const signOut = useCallback(() => {
    sessionStorage.removeItem(LOGIN_RETRY_KEY);
    localStorage.removeItem(ADDRESS_PROMPT_DISMISSED_KEY);
    return logout({ logoutParams: { returnTo: window.location.origin } });
  }, [logout]);

  return {
    isAuthenticated,
    isLoading,
    user: isAuthenticated && user?.sub ? { id: user.sub } : null,
    login,
    logout: signOut,
  };
}
