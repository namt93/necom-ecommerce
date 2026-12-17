import { Route, Routes, useLocation } from 'react-router';
import { render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { useAuth } from '@/services/auth/useAuth';
import { authState } from '@/test/auth';
import { PrivateRoute } from './PrivateRoute';

jest.mock('@/services/auth/useAuth');

function LoginStub() {
  const state: { returnTo?: { pathname: string; search: string } } | null = useLocation().state;
  return (
    <p>
      login page, return to {state?.returnTo?.pathname}
      {state?.returnTo?.search}
    </p>
  );
}

const renderRoutes = (route: string) =>
  render(
    <Routes>
      <Route
        path="/account"
        element={
          <PrivateRoute>
            <p>account page</p>
          </PrivateRoute>
        }
      />
      <Route path="/login" element={<LoginStub />} />
    </Routes>,
    { route }
  );

beforeEach(() => {
  jest.resetAllMocks();
});

describe('PrivateRoute', () => {
  it('redirects an anonymous visitor to the login page with the return location', () => {
    jest.mocked(useAuth).mockReturnValue(authState());

    renderRoutes('/account?tab=orders');

    expect(screen.getByText('login page, return to /account?tab=orders')).toBeInTheDocument();
    expect(screen.queryByText('account page')).not.toBeInTheDocument();
  });

  it('shows a progress bar and neither redirects nor renders the child while auth is loading', () => {
    jest.mocked(useAuth).mockReturnValue(authState({ isLoading: true }));

    renderRoutes('/account');

    expect(screen.getByRole('progressbar', { name: COPY.loading })).toBeInTheDocument();
    expect(screen.queryByText('account page')).not.toBeInTheDocument();
    expect(screen.queryByText(/login page/)).not.toBeInTheDocument();
  });

  it('renders the child for an authenticated visitor', () => {
    jest.mocked(useAuth).mockReturnValue(authState({ isAuthenticated: true, user: { id: 'u1' } }));

    renderRoutes('/account');

    expect(screen.getByText('account page')).toBeInTheDocument();
    expect(screen.queryByText(/login page/)).not.toBeInTheDocument();
  });
});
