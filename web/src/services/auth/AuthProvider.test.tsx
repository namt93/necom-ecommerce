import type { ReactNode } from 'react';
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import type { AppState } from '@auth0/auth0-react';
import { useLocation } from 'react-router';
import { act, render, screen } from '@/test/test-utils';
import { AuthProvider } from './AuthProvider';
import { getAccessToken } from './token';

jest.mock('@auth0/auth0-react');

type ProviderProps = {
  children: ReactNode;
  domain: string;
  clientId: string;
  useRefreshTokens: boolean;
  cacheLocation: string;
  authorizationParams: { audience: string; redirect_uri: string };
  onRedirectCallback: (appState?: AppState) => void;
};

const getAccessTokenSilently = jest.fn();
let providerProps: ProviderProps;

function Where() {
  const { pathname, search } = useLocation();
  return <p>at {pathname + search}</p>;
}

const mockSdk = (isAuthenticated: boolean) => {
  jest.mocked(Auth0Provider).mockImplementation((props: unknown) => {
    providerProps = props as ProviderProps;
    return <>{providerProps.children}</>;
  });
  jest.mocked(useAuth0).mockReturnValue({
    isAuthenticated,
    getAccessTokenSilently,
  } as unknown as ReturnType<typeof useAuth0>);
};

const renderProvider = () =>
  render(
    <AuthProvider>
      <p>app</p>
      <Where />
    </AuthProvider>
  );

beforeEach(() => {
  jest.resetAllMocks();
});

describe('AuthProvider', () => {
  it('renders its children', () => {
    mockSdk(false);

    renderProvider();

    expect(screen.getByText('app')).toBeInTheDocument();
  });

  it('configures the SDK with persisted refresh tokens, the API audience and the site origin as redirect', () => {
    mockSdk(false);

    renderProvider();

    expect(providerProps.useRefreshTokens).toBe(true);
    expect(providerProps.cacheLocation).toBe('localstorage');
    expect(providerProps.authorizationParams).toEqual({
      audience: '',
      redirect_uri: window.location.origin,
    });
  });

  it('sends the visitor to the saved return path after the login redirect', () => {
    mockSdk(false);
    renderProvider();

    act(() => providerProps.onRedirectCallback({ returnTo: '/account?tab=orders' }));

    expect(screen.getByText('at /account?tab=orders')).toBeInTheDocument();
  });

  it('sends the visitor home after the login redirect without a saved path', () => {
    mockSdk(false);
    renderProvider();

    act(() => providerProps.onRedirectCallback(undefined));

    expect(screen.getByText('at /')).toBeInTheDocument();
  });

  it('lets the request layer read an access token once authenticated', async () => {
    getAccessTokenSilently.mockResolvedValue('token-1');
    mockSdk(true);

    const { unmount } = renderProvider();

    await expect(getAccessToken()).resolves.toBe('token-1');
    unmount();
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('gives the request layer no token while anonymous', async () => {
    mockSdk(false);

    renderProvider();

    await expect(getAccessToken()).resolves.toBeNull();
    expect(getAccessTokenSilently).not.toHaveBeenCalled();
  });
});
