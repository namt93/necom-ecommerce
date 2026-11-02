import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes, useLocation } from 'react-router';
import { render, screen } from '@/test/test-utils';
import { useAuth } from '@/services/auth/useAuth';
import { PrivateRoute } from './PrivateRoute';

vi.mock('@/services/auth/useAuth');

function LoginStub() {
  const state: { returnTo?: { pathname: string; search: string } } | null =
    useLocation().state;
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
    { route },
  );

beforeEach(() => {
  vi.resetAllMocks();
});

describe('PrivateRoute', () => {
  it('redirects an anonymous visitor to the login page with the return location', () => {
    vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false, user: null });

    renderRoutes('/account?tab=orders');

    expect(
      screen.getByText('login page, return to /account?tab=orders'),
    ).toBeInTheDocument();
    expect(screen.queryByText('account page')).not.toBeInTheDocument();
  });

  it('renders the child for an authenticated visitor', () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      user: { id: 'u1' },
    });

    renderRoutes('/account');

    expect(screen.getByText('account page')).toBeInTheDocument();
    expect(screen.queryByText(/login page/)).not.toBeInTheDocument();
  });
});
