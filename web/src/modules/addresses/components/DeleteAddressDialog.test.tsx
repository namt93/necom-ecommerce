import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { useMutationDeleteAddress } from '@/services/api/addresses';
import { address } from '@/test/address';
import { render, screen } from '@/test/test-utils';
import { DeleteAddressDialog } from './DeleteAddressDialog';

jest.mock('@/services/api/addresses');

const copy = COPY.addresses.removeDialog;
const mutate = jest.fn();

const renderDialog = (state: { isPending?: boolean; isError?: boolean } = {}) => {
  jest.mocked(useMutationDeleteAddress).mockReturnValue({
    mutate,
    isPending: false,
    isError: false,
    ...state,
  } as Partial<ReturnType<typeof useMutationDeleteAddress>> as ReturnType<
    typeof useMutationDeleteAddress
  >);
  const onClose = jest.fn();
  render(<DeleteAddressDialog address={address()} onClose={onClose} />);
  return onClose;
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('DeleteAddressDialog', () => {
  it('names the address before deleting it, then closes', async () => {
    mutate.mockImplementation((_id, options: { onSuccess: () => void }) => options.onSuccess());
    const onClose = renderDialog();

    expect(
      screen.getByText(copy.message('Nguyễn Văn An', '12 Lý Thường Kiệt, Phường Cửa Nam, Hà Nội'))
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: copy.confirm }));

    expect(mutate).toHaveBeenCalledWith(address().id, expect.anything());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the address when cancelled', async () => {
    const onClose = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: copy.cancel }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mutate).not.toHaveBeenCalled();
  });

  it('cannot be closed while deleting', async () => {
    const onClose = renderDialog({ isPending: true });

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: copy.confirm })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says when deleting failed', () => {
    renderDialog({ isError: true });

    expect(screen.getByRole('alert')).toHaveTextContent(copy.error);
  });
});
