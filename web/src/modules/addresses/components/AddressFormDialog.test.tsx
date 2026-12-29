import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { useMutationCreateAddress, useMutationUpdateAddress } from '@/services/api/addresses';
import { address } from '@/test/address';
import { render, screen, waitFor } from '@/test/test-utils';
import { AddressFormDialog, type Props } from './AddressFormDialog';

jest.mock('@/services/api/addresses');

const { form } = COPY.addresses;
const create = jest.fn();
const update = jest.fn();

const mockMutations = (state: { isPending?: boolean; isError?: boolean } = {}) => {
  jest.mocked(useMutationCreateAddress).mockReturnValue({
    mutate: create,
    isPending: false,
    isError: false,
    ...state,
  } as Partial<ReturnType<typeof useMutationCreateAddress>> as ReturnType<
    typeof useMutationCreateAddress
  >);
  jest.mocked(useMutationUpdateAddress).mockReturnValue({
    mutate: update,
    isPending: false,
    isError: false,
  } as Partial<ReturnType<typeof useMutationUpdateAddress>> as ReturnType<
    typeof useMutationUpdateAddress
  >);
};

const renderDialog = (overrides: Partial<Props> = {}) => {
  const onClose = jest.fn();
  render(
    <AddressFormDialog
      title={form.createTitle}
      cancelLabel={form.cancel}
      canChooseDefault={false}
      onClose={onClose}
      {...overrides}
    />
  );
  return onClose;
};

const field = (label: string) => screen.getByRole('textbox', { name: new RegExp(label) });
const save = () => userEvent.click(screen.getByRole('button', { name: form.save }));

const fill = async () => {
  await userEvent.type(field(form.recipientName), ' Nguyễn Văn An ');
  await userEvent.type(field(form.phone), '0901 234 567');
  await userEvent.type(field(form.addressLine), '12 Lý Thường Kiệt');
  await userEvent.type(field(form.ward), 'Phường Cửa Nam');
  await userEvent.type(field(form.province), 'Hà Nội');
};

const FIELDS = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};

beforeEach(() => {
  jest.resetAllMocks();
  mockMutations();
});

describe('AddressFormDialog', () => {
  it('creates an address from the cleaned values and closes on success', async () => {
    create.mockImplementation((_body, options: { onSuccess: () => void }) => options.onSuccess());
    const onClose = renderDialog();

    await fill();
    await save();

    await waitFor(() => expect(create).toHaveBeenCalledWith(FIELDS, expect.anything()));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(update).not.toHaveBeenCalled();
  });

  it('asks for the address to become the default when ticked', async () => {
    renderDialog({ canChooseDefault: true });

    await fill();
    await userEvent.click(screen.getByRole('checkbox', { name: form.isDefault }));
    await save();

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({ ...FIELDS, isDefault: true }, expect.anything())
    );
  });

  it('starts from the saved address and updates it', async () => {
    renderDialog({ address: address() });

    await userEvent.clear(field(form.ward));
    await userEvent.type(field(form.ward), 'Phường Hoàn Kiếm');
    await save();

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(
        { id: address().id, changes: { ...FIELDS, ward: 'Phường Hoàn Kiếm' } },
        expect.anything()
      )
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('shows the field errors and sends nothing for an empty form', async () => {
    renderDialog();

    await save();

    expect(await screen.findAllByText(form.required)).toHaveLength(5);
    expect(create).not.toHaveBeenCalled();
  });

  it('offers no default choice when there is none to make', () => {
    renderDialog();

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('closes from the cancel button', async () => {
    const onClose = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: form.cancel }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cannot be closed or submitted again while saving', async () => {
    mockMutations({ isPending: true });
    const onClose = renderDialog();

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: form.save })).toBeDisabled();
    expect(screen.getByRole('button', { name: form.cancel })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says when saving failed', () => {
    mockMutations({ isError: true });

    renderDialog({ message: form.promptMessage });

    expect(screen.getByRole('alert')).toHaveTextContent(form.saveError);
    expect(screen.getByText(form.promptMessage)).toBeInTheDocument();
  });
});
