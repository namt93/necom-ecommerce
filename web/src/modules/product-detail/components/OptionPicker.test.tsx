import userEvent from '@testing-library/user-event';
import { render, screen } from '@/test/test-utils';
import { makeProductDetail } from '@/test/product-detail';
import { OptionPicker } from './OptionPicker';

const [sizeOption, colorOption] = makeProductDetail().options;

describe('OptionPicker', () => {
  it('shows the option name with the selected value and one radio per value', () => {
    render(
      <OptionPicker
        option={sizeOption}
        selectedValueId={2}
        isAvailable={() => true}
        onSelect={jest.fn()}
      />
    );

    expect(screen.getByText(/Size:/)).toHaveTextContent('Size: M');
    const group = screen.getByRole('radiogroup', { name: 'Size' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'S' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true');
  });

  it('renders a colour value as a swatch named after the colour', () => {
    render(
      <OptionPicker
        option={colorOption}
        selectedValueId={5}
        isAvailable={() => true}
        onSelect={jest.fn()}
      />
    );

    expect(screen.getByRole('radio', { name: 'Đen' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Trắng' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText(/Màu sắc:/)).toHaveTextContent('Màu sắc: Đen');
  });

  it('reports the clicked value, including an unavailable one', async () => {
    const onSelect = jest.fn();
    render(
      <OptionPicker
        option={sizeOption}
        selectedValueId={1}
        isAvailable={(value) => value.id !== 2}
        onSelect={onSelect}
      />
    );

    await userEvent.click(screen.getByRole('radio', { name: 'M' }));

    expect(onSelect).toHaveBeenCalledWith(sizeOption.values[1]);
  });

  it('shows no value when nothing is selected', () => {
    render(
      <OptionPicker
        option={sizeOption}
        selectedValueId={undefined}
        isAvailable={() => true}
        onSelect={jest.fn()}
      />
    );

    expect(screen.getByText(/Size:/)).toHaveTextContent(/^Size:\s*$/);
  });
});
