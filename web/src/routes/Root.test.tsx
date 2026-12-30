import { AddressPrompt } from '@/modules/addresses/AddressPrompt';
import { RenderRoutes } from '@/routes-config/handle';
import { useSyncCurrentUser } from '@/services/auth/useSyncCurrentUser';
import { render, screen } from '@/test/test-utils';
import Root from './Root';

jest.mock('@/services/auth/useSyncCurrentUser');
jest.mock('@/routes-config/handle');
jest.mock('@/modules/addresses/AddressPrompt');

describe('Root', () => {
  it('renders the routes and keeps the current user in sync', () => {
    jest.mocked(RenderRoutes).mockReturnValue(<p>routes</p>);
    jest.mocked(AddressPrompt).mockReturnValue(<p>prompt</p>);

    render(<Root />);

    expect(screen.getByText('prompt')).toBeInTheDocument();
    expect(screen.getByText('routes')).toBeInTheDocument();
    expect(useSyncCurrentUser).toHaveBeenCalledTimes(1);
  });
});
