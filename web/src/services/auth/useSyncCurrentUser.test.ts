import type { AxiosError } from 'axios';
import { useQueryCurrentUser } from '@/services/api/users';
import { authState } from '@/test/auth';
import { renderHook } from '@/test/test-utils';
import { useAuth } from './useAuth';
import { useSyncCurrentUser } from './useSyncCurrentUser';

jest.mock('./useAuth');
jest.mock('@/services/api/users');

type CurrentUserQuery = ReturnType<typeof useQueryCurrentUser>;

const query = (overrides: Partial<CurrentUserQuery>) =>
  jest.mocked(useQueryCurrentUser).mockReturnValue({
    isSuccess: false,
    error: null,
    ...overrides,
  } as CurrentUserQuery);

const unauthorized = { response: { status: 401 } } as AxiosError;
const serverError = { response: { status: 500 } } as AxiosError;
const badGateway = { response: { status: 502 } } as AxiosError;

beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
});

describe('useSyncCurrentUser', () => {
  it('does nothing while the user has not loaded', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    query({});

    renderHook(() => useSyncCurrentUser());

    expect(state.login).not.toHaveBeenCalled();
  });

  it('sends the user to login with the current location after a 401', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    query({ error: unauthorized });

    renderHook(() => useSyncCurrentUser(), { route: '/account?tab=orders' });

    expect(state.login).toHaveBeenCalledTimes(1);
    expect(state.login).toHaveBeenCalledWith('/account?tab=orders');
  });

  it('signs the user out instead of redirecting again after a login already followed a 401', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    sessionStorage.setItem('necom:login-retry', 'true');
    query({ error: unauthorized });

    renderHook(() => useSyncCurrentUser());

    expect(state.login).not.toHaveBeenCalled();
    expect(state.logout).toHaveBeenCalledTimes(1);
  });

  it('ignores errors other than 401', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    query({ error: serverError });

    renderHook(() => useSyncCurrentUser());

    expect(state.login).not.toHaveBeenCalled();
  });

  it('does not send the user to login after a 502, and clears the login guard', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    sessionStorage.setItem('necom:login-retry', 'true');
    query({ error: badGateway });

    renderHook(() => useSyncCurrentUser());

    expect(state.login).not.toHaveBeenCalled();
    expect(state.logout).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('necom:login-retry')).toBeNull();
  });

  it('clears the login guard once the user loads', () => {
    const state = authState({ isAuthenticated: true });
    jest.mocked(useAuth).mockReturnValue(state);
    sessionStorage.setItem('necom:login-retry', 'true');
    query({ isSuccess: true });

    renderHook(() => useSyncCurrentUser());

    expect(sessionStorage.getItem('necom:login-retry')).toBeNull();
    expect(state.login).not.toHaveBeenCalled();
  });
});
