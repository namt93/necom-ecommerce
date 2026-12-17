import { Route, Routes } from 'react-router';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';
import { authState } from '@/test/auth';
import { render, screen } from '@/test/test-utils';
import LoginPage from './LoginPage';

jest.mock('@/services/auth/useAuth');

const renderLogin = (state?: unknown) =>
  render(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<p>other page</p>} />
    </Routes>,
    { route: '/login', state }
  );

beforeEach(() => {
  jest.resetAllMocks();
});

describe('LoginPage', () => {
  it('starts the login redirect and returns home afterwards by default', () => {
    const state = authState();
    jest.mocked(useAuth).mockReturnValue(state);

    renderLogin();

    expect(screen.getByRole('progressbar', { name: COPY.auth.redirecting })).toBeInTheDocument();
    expect(state.login).toHaveBeenCalledWith('/');
  });

  it('asks to return to the page that required login', () => {
    const state = authState();
    jest.mocked(useAuth).mockReturnValue(state);

    renderLogin({ returnTo: { pathname: '/account', search: '?tab=orders' } });

    expect(state.login).toHaveBeenCalledWith('/account?tab=orders');
  });

  it('waits for the SDK before starting the redirect', () => {
    const state = authState({ isLoading: true });
    jest.mocked(useAuth).mockReturnValue(state);

    renderLogin();

    expect(state.login).not.toHaveBeenCalled();
  });

  it('skips the redirect and goes back when already signed in', () => {
    const state = authState({ isAuthenticated: true, user: { id: 'u1' } });
    jest.mocked(useAuth).mockReturnValue(state);

    renderLogin();

    expect(screen.getByText('other page')).toBeInTheDocument();
    expect(state.login).not.toHaveBeenCalled();
  });
});
