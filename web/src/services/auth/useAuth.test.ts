import { useAuth0 } from '@auth0/auth0-react';
import { renderHook } from '@testing-library/react';
import { useAuth } from './useAuth';

jest.mock('@auth0/auth0-react');

const loginWithRedirect = jest.fn();
const logout = jest.fn();

const mockAuth0 = (overrides: Partial<ReturnType<typeof useAuth0>> = {}) =>
  jest.mocked(useAuth0).mockReturnValue({
    isAuthenticated: false,
    isLoading: false,
    user: undefined,
    loginWithRedirect,
    logout,
    ...overrides,
  } as ReturnType<typeof useAuth0>);

beforeEach(() => {
  jest.resetAllMocks();
});

describe('useAuth', () => {
  it('is anonymous with no user when the SDK is not authenticated', () => {
    mockAuth0();

    const { result } = renderHook(() => useAuth());

    expect(result.current).toMatchObject({ isAuthenticated: false, isLoading: false, user: null });
  });

  it('reports the loading state', () => {
    mockAuth0({ isLoading: true });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isLoading).toBe(true);
  });

  it('exposes the token subject as the user id', () => {
    mockAuth0({ isAuthenticated: true, user: { sub: 'auth0|abc', email: 'a@example.com' } });

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual({ id: 'auth0|abc' });
  });

  it('has no user when authenticated without a subject', () => {
    mockAuth0({ isAuthenticated: true, user: {} });

    const { result } = renderHook(() => useAuth());

    expect(result.current.user).toBeNull();
  });

  it('logs in with a redirect and remembers where to return to', async () => {
    loginWithRedirect.mockResolvedValue(undefined);
    mockAuth0();

    const { result } = renderHook(() => useAuth());
    await result.current.login('/account?tab=orders');

    expect(loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: '/account?tab=orders' },
      openUrl: expect.any(Function),
    });
  });

  it('logs out and returns to the site origin', async () => {
    logout.mockResolvedValue(undefined);
    mockAuth0({ isAuthenticated: true, user: { sub: 'auth0|abc' } });

    const { result } = renderHook(() => useAuth());
    await result.current.logout();

    expect(logout).toHaveBeenCalledWith({ logoutParams: { returnTo: window.location.origin } });
  });

  it('clears the login retry guard on logout', async () => {
    logout.mockResolvedValue(undefined);
    mockAuth0({ isAuthenticated: true, user: { sub: 'auth0|abc' } });
    sessionStorage.setItem('necom:login-retry', 'true');

    const { result } = renderHook(() => useAuth());
    await result.current.logout();

    expect(sessionStorage.getItem('necom:login-retry')).toBeNull();
  });
});

describe('useAuth and the address prompt', () => {
  it.each(['login', 'logout'] as const)('forgets on %s that it was dismissed', async (action) => {
    loginWithRedirect.mockResolvedValue(undefined);
    logout.mockResolvedValue(undefined);
    mockAuth0({ isAuthenticated: true, user: { sub: 'auth0|abc' } });
    localStorage.setItem('necom:address-prompt-dismissed', 'true');

    const { result } = renderHook(() => useAuth());
    await result.current[action]();

    expect(localStorage.getItem('necom:address-prompt-dismissed')).toBeNull();
  });
});
