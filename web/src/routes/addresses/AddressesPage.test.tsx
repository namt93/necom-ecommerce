import { COPY } from '@/constants/copy';
import { AddressBook } from '@/modules/addresses/AddressBook';
import { render, screen } from '@/test/test-utils';
import AddressesPage from './AddressesPage';

jest.mock('@/modules/addresses/AddressBook');

describe('AddressesPage', () => {
  it('shows the page heading above the address book', () => {
    jest.mocked(AddressBook).mockReturnValue(<p>address book</p>);

    render(<AddressesPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: COPY.addresses.heading })
    ).toBeInTheDocument();
    expect(screen.getByText('address book')).toBeInTheDocument();
  });
});
