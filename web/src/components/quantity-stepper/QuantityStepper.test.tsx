import userEvent from '@testing-library/user-event';
import { MAX_QUANTITY } from '@/constants/cart';
import { COPY } from '@/constants/copy';
import { render, screen } from '@/test/test-utils';
import { QuantityStepper } from './QuantityStepper';

const renderStepper = (quantity: number, disabled = false) => {
  const onChange = jest.fn();
  const { unmount } = render(
    <QuantityStepper quantity={quantity} onChange={onChange} label="Số lượng" disabled={disabled} />
  );
  return {
    onChange,
    unmount,
    decrease: screen.getByRole('button', { name: COPY.productDetail.decreaseQuantity }),
    increase: screen.getByRole('button', { name: COPY.productDetail.increaseQuantity }),
  };
};

describe('QuantityStepper', () => {
  it('shows the quantity and changes it by one', async () => {
    const { onChange, decrease, increase } = renderStepper(3);

    expect(screen.getByRole('group', { name: 'Số lượng' })).toHaveTextContent('3');
    await userEvent.click(increase);
    expect(onChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(decrease);
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it('stops at 1 and at the maximum', () => {
    const atMinimum = renderStepper(1);
    expect(atMinimum.decrease).toBeDisabled();
    atMinimum.unmount();

    expect(renderStepper(MAX_QUANTITY).increase).toBeDisabled();
  });

  it('can be disabled', () => {
    const { decrease, increase } = renderStepper(3, true);

    expect(decrease).toBeDisabled();
    expect(increase).toBeDisabled();
  });
});
