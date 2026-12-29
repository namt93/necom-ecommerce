import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import {
  useMutationCreateAddress,
  useMutationUpdateAddress,
  useQueryAddresses,
} from '@/services/api/addresses';
import { address, addressList } from '@/test/address';
import { render, screen, waitFor } from '@/test/test-utils';
import { AddressPrompt } from './AddressPrompt';

jest.mock('@/services/api/addresses');

const { form } = COPY.addresses;

const mockQuery = (data: ReturnType<typeof useQueryAddresses>['data']) =>
  jest.mocked(useQueryAddresses).mockReturnValue({ data } as ReturnType<typeof useQueryAddresses>);

const dialog = () => screen.queryByRole('dialog', { name: form.promptTitle });
const idle = { mutate: jest.fn(), isPending: false, isError: false };

beforeEach(() => {
  jest.resetAllMocks();
  localStorage.clear();
  mockQuery(addressList([]));
  jest
    .mocked(useMutationCreateAddress)
    .mockReturnValue(
      idle as Partial<ReturnType<typeof useMutationCreateAddress>> as ReturnType<
        typeof useMutationCreateAddress
      >
    );
  jest
    .mocked(useMutationUpdateAddress)
    .mockReturnValue(
      idle as Partial<ReturnType<typeof useMutationUpdateAddress>> as ReturnType<
        typeof useMutationUpdateAddress
      >
    );
});

describe('AddressPrompt', () => {
  it('asks a user with no address to add one', () => {
    render(<AddressPrompt />);

    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    ['the list has not loaded, or the visitor is anonymous', undefined],
    ['the user has an address', addressList([address()])],
  ])('stays closed when %s', (_label, data) => {
    mockQuery(data);

    render(<AddressPrompt />);

    expect(dialog()).not.toBeInTheDocument();
  });

  it.each(['/account/addresses', '/account/addresses/', '/login', '/login/'])(
    'stays closed on %s',
    (route) => {
      render(<AddressPrompt />, { route });

      expect(dialog()).not.toBeInTheDocument();
    }
  );

  it('closes on "later" and stays closed until the flag is cleared', async () => {
    const { unmount } = render(<AddressPrompt />);

    await userEvent.click(screen.getByRole('button', { name: form.later }));
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    unmount();
    render(<AddressPrompt />);

    expect(dialog()).not.toBeInTheDocument();
  });
});
