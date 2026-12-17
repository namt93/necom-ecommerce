import { useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import type { AppState } from '@auth0/auth0-react';
import { useNavigate } from 'react-router';
import { config } from '@/config';
import { ROUTE_NAMES } from '@/config/routeNames';
import { setAccessTokenProvider } from './token';

function TokenBridge() {
  const { isAuthenticated, getAccessTokenSilently } = useAuth0();

  useEffect(() => {
    setAccessTokenProvider(isAuthenticated ? () => getAccessTokenSilently() : null);
    return () => setAccessTokenProvider(null);
  }, [isAuthenticated, getAccessTokenSilently]);

  return null;
}

export interface Props {
  children: ReactNode;
}

export function AuthProvider({ children }: Props) {
  const navigate = useNavigate();

  const onRedirectCallback = useCallback(
    (appState?: AppState) => {
      void navigate(appState?.returnTo ?? ROUTE_NAMES.home, { replace: true });
    },
    [navigate]
  );

  return (
    <Auth0Provider
      domain={config.auth0.domain}
      clientId={config.auth0.clientId}
      cacheLocation="localstorage"
      useRefreshTokens
      authorizationParams={{
        audience: config.auth0.audience,
        redirect_uri: window.location.origin,
      }}
      onRedirectCallback={onRedirectCallback}
    >
      <TokenBridge />
      {children}
    </Auth0Provider>
  );
}
