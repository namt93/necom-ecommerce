import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import {
  useMutationCreateAddress,
  useMutationDeleteAddress,
  useMutationUpdateAddress,
  useQueryAddresses,
} from '@/services/api/addresses';
import { address, addressList } from '@/test/address';
import { render, screen, within } from '@/test/test-utils';
import { AddressBook } from './AddressBook';

jest.mock('@/services/api/addresses');

type Query = ReturnType<typeof useQueryAddresses>;

const { form } = COPY.addresses;
const refetch = jest.fn();
const update = jest.fn();

const HOME = address({ id: 'a', recipientName: 'An', isDefault: true });
const OFFICE = address({ id: 'b', recipientName: 'Bình' });

const mockQuery = (query: Partial<Query>) =>
  jest.mocked(useQueryAddresses).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch,
    ...query,
  } as Query);

const mockUpdate = (state: { isError?: boolean } = {}) =>
  jest.mocked(useMutationUpdateAddress).mockReturnValue({
    mutate: update,
    isPending: false,
    isError: false,
    ...state,
  } as Partial<ReturnType<typeof useMutationUpdateAddress>> as ReturnType<
    typeof useMutationUpdateAddress
  >);

const idle = { mutate: jest.fn(), isPending: false, isError: false };
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  mockQuery({ data: addressList([HOME, OFFICE]) });
  mockUpdate();
  jest
    .mocked(useMutationCreateAddress)
    .mockReturnValue(
      idle as Partial<ReturnType<typeof useMutationCreateAddress>> as ReturnType<
        typeof useMutationCreateAddress
      >
    );
  jest
    .mocked(useMutationDeleteAddress)
    .mockReturnValue(
      idle as Partial<ReturnType<typeof useMutationDeleteAddress>> as ReturnType<
        typeof useMutationDeleteAddress
      >
    );
});

describe('AddressBook', () => {
  it('shows progress while loading', () => {
    mockQuery({ isPending: true });

    render(<AddressBook />);

    expect(screen.getByLabelText(COPY.addresses.loading)).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    mockQuery({ isError: true });

    render(<AddressBook />);
    await click(COPY.addresses.retry);

    expect(screen.getByRole('alert')).toHaveTextContent(COPY.addresses.error);
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the open form and its input when a reload fails', async () => {
    const { rerender } = render(<AddressBook />);
    await click(COPY.addresses.add);
    await userEvent.type(screen.getByRole('textbox', { name: new RegExp(form.ward) }), 'Phường 1');

    mockQuery({ data: addressList([HOME, OFFICE]), isError: true });
    rerender(<AddressBook />);

    expect(screen.getByDisplayValue('Phường 1')).toBeInTheDocument();
    expect(screen.getByText(COPY.addresses.error)).toBeInTheDocument();
  });

  it('keeps the order of the API, default first', () => {
    render(<AddressBook />);

    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)).toEqual([
      'An',
      'Bình',
    ]);
  });

  it('invites the user to add the first address', async () => {
    mockQuery({ data: addressList([]) });

    render(<AddressBook />);
    await click(COPY.addresses.add);

    expect(screen.getByText(COPY.addresses.empty)).toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: form.createTitle });
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('lets a further address be chosen as default', async () => {
    render(<AddressBook />);

    await click(COPY.addresses.add);

    expect(screen.getByRole('checkbox', { name: form.isDefault })).toBeInTheDocument();
  });

  it.each([
    ['the default address', HOME, 0],
    ['another address', OFFICE, 1],
  ])('opens the edit form for %s', async (_label, item, choices) => {
    render(<AddressBook />);

    await click(COPY.addresses.editLabel(item.recipientName));

    const dialog = screen.getByRole('dialog', { name: form.editTitle });
    expect(within(dialog).getByDisplayValue(item.recipientName)).toBeInTheDocument();
    expect(within(dialog).queryAllByRole('checkbox')).toHaveLength(choices);
  });

  it('asks before deleting', async () => {
    render(<AddressBook />);

    await click(COPY.addresses.removeLabel('Bình'));

    expect(
      screen.getByRole('dialog', { name: COPY.addresses.removeDialog.title })
    ).toBeInTheDocument();
  });

  it('sets another address as default', async () => {
    render(<AddressBook />);

    await click(COPY.addresses.setDefaultLabel('Bình'));

    expect(update).toHaveBeenCalledWith({ id: 'b', changes: { isDefault: true } });
  });

  it('says when the default could not be changed', () => {
    mockUpdate({ isError: true });

    render(<AddressBook />);

    expect(screen.getByRole('alert')).toHaveTextContent(COPY.addresses.setDefaultError);
  });

  it('stops adding at the limit and says why', () => {
    mockQuery({ data: { ...addressList([HOME, OFFICE]), limit: 2 } });

    render(<AddressBook />);

    expect(screen.getByRole('button', { name: COPY.addresses.add })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(COPY.addresses.limitReached(2));
  });
});
