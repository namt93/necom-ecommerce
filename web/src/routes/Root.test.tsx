import { RenderRoutes } from '@/routes-config/handle';
import { useSyncCurrentUser } from '@/services/auth/useSyncCurrentUser';
import { render, screen } from '@/test/test-utils';
import Root from './Root';

jest.mock('@/services/auth/useSyncCurrentUser');
jest.mock('@/routes-config/handle');

describe('Root', () => {
  it('renders the routes and keeps the current user in sync', () => {
    jest.mocked(RenderRoutes).mockReturnValue(<p>routes</p>);

    render(<Root />);

    expect(screen.getByText('routes')).toBeInTheDocument();
    expect(useSyncCurrentUser).toHaveBeenCalledTimes(1);
  });
});
