import { Outlet } from 'react-router';
import { render, screen } from '@/test/test-utils';
import { useAuth } from '@/services/auth/useAuth';
import { authState } from '@/test/auth';
import { RenderRoutes } from './handle';
import type { AppRoute } from './types';

jest.mock('@/services/auth/useAuth');

function Layout() {
  return (
    <>
      <p>layout</p>
      <Outlet />
    </>
  );
}

const page = (text: string) =>
  function Page() {
    return <p>{text}</p>;
  };

const TEST_ROUTES: AppRoute[] = [
  {
    path: '/',
    key: 'layout',
    component: Layout,
    routes: [
      { path: '/', key: 'home', component: page('home page') },
      {
        path: '/account',
        key: 'account',
        loginRequired: true,
        component: page('account page'),
      },
      { path: '/login', key: 'login', component: page('login page') },
      {
        path: '/shop',
        key: 'shop',
        routes: [{ path: 'item', key: 'item', component: page('item page') }],
      },
    ],
  },
];

const renderAt = (route: string) => render(<RenderRoutes routes={TEST_ROUTES} />, { route });

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useAuth).mockReturnValue(authState());
});

describe('RenderRoutes', () => {
  it('renders a child route inside its parent component', () => {
    renderAt('/');

    expect(screen.getByText('layout')).toBeInTheDocument();
    expect(screen.getByText('home page')).toBeInTheDocument();
  });

  it('renders the children of a route without a component', () => {
    renderAt('/shop/item');

    expect(screen.getByText('layout')).toBeInTheDocument();
    expect(screen.getByText('item page')).toBeInTheDocument();
  });

  it('sends an anonymous visitor from a login-required route to the login page', () => {
    renderAt('/account');

    expect(screen.getByText('login page')).toBeInTheDocument();
    expect(screen.queryByText('account page')).not.toBeInTheDocument();
  });

  it('renders a login-required route for an authenticated visitor', () => {
    jest.mocked(useAuth).mockReturnValue(authState({ isAuthenticated: true, user: { id: 'u1' } }));

    renderAt('/account');

    expect(screen.getByText('account page')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });
});
