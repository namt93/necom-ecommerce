import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { address } from '@/test/address';
import { render, screen } from '@/test/test-utils';
import { AddressCard, type Props } from './AddressCard';

const NAME = address().recipientName;

const renderCard = (overrides: Partial<Props> = {}) => {
  const props: Props = {
    address: address(),
    hasOtherAddresses: true,
    disabled: false,
    onEdit: jest.fn(),
    onDelete: jest.fn(),
    onSetDefault: jest.fn(),
    ...overrides,
  };
  render(<AddressCard {...props} />);
  return props;
};

const button = (name: string) => screen.queryByRole('button', { name });

describe('AddressCard', () => {
  it('shows who, where and the grouped phone number', () => {
    renderCard();

    expect(screen.getByRole('heading', { name: NAME })).toBeInTheDocument();
    expect(screen.getByText('0901 234 567')).toBeInTheDocument();
    expect(screen.getByText('12 Lý Thường Kiệt, Phường Cửa Nam, Hà Nội')).toBeInTheDocument();
    expect(screen.queryByText(COPY.addresses.defaultBadge)).not.toBeInTheDocument();
  });

  it.each([
    ['onEdit', COPY.addresses.editLabel(NAME)],
    ['onDelete', COPY.addresses.removeLabel(NAME)],
    ['onSetDefault', COPY.addresses.setDefaultLabel(NAME)],
  ] as const)('calls %s with the address', async (handler, label) => {
    const props = renderCard();

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(props[handler]).toHaveBeenCalledWith(props.address);
  });

  it('marks the default and offers neither delete nor set as default', () => {
    renderCard({ address: address({ isDefault: true }) });

    expect(screen.getByText(COPY.addresses.defaultBadge)).toBeInTheDocument();
    expect(screen.getByText(COPY.addresses.keepDefaultHint)).toBeInTheDocument();
    expect(button(COPY.addresses.removeLabel(NAME))).not.toBeInTheDocument();
    expect(button(COPY.addresses.setDefaultLabel(NAME))).not.toBeInTheDocument();
  });

  it('gives no hint about deleting when the default is the only address', () => {
    renderCard({ address: address({ isDefault: true }), hasOtherAddresses: false });

    expect(screen.queryByText(COPY.addresses.keepDefaultHint)).not.toBeInTheDocument();
  });

  it('disables the actions while a change is being saved', () => {
    renderCard({ disabled: true });

    expect(button(COPY.addresses.editLabel(NAME))).toBeDisabled();
    expect(button(COPY.addresses.removeLabel(NAME))).toBeDisabled();
    expect(button(COPY.addresses.setDefaultLabel(NAME))).toBeDisabled();
  });
});
