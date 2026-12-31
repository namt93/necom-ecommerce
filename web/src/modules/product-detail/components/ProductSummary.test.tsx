import { createRef } from 'react';
import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { getByPrice } from '@/test/price';
import { makeProductDetail } from '@/test/product-detail';
import { render, screen } from '@/test/test-utils';
import { useVariantSelection } from '@/modules/product-detail/hooks/useVariantSelection';
import type { ProductDetail } from '@/types/product';
import { ProductSummary } from './ProductSummary';

const add = jest.fn();
const addToCart = {
  add,
  isBusy: false,
  toast: { open: false, errorMessage: null, onClose: jest.fn() },
};

function Summary({ product }: { product: ProductDetail }) {
  const selection = useVariantSelection(product);
  return (
    <ProductSummary
      product={product}
      selection={selection}
      addToCart={addToCart}
      actionsRef={createRef()}
    />
  );
}

describe('ProductSummary', () => {
  it('shows the name, category, code, price and description of the cheapest variant in stock', () => {
    render(<Summary product={makeProductDetail()} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Áo khoác Daily Wear' })
    ).toBeInTheDocument();
    expect(screen.getByText('Áo khoác')).toBeInTheDocument();
    expect(screen.getByText(`${COPY.productDetail.productCode}: SKU-M-BLK`)).toBeInTheDocument();
    expect(getByPrice(399000)).toBeInTheDocument();
    expect(screen.getByText('Chống tia UV, nhẹ và bền.')).toBeInTheDocument();
  });

  it('updates the code and price when another option is selected', async () => {
    render(<Summary product={makeProductDetail()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'S' }));

    expect(screen.getByText(`${COPY.productDetail.productCode}: SKU-S-BLK`)).toBeInTheDocument();
    expect(getByPrice(499000).tagName).not.toBe('DEL');
    expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
  });

  it('disables the button and says out of stock for a sold-out variant', async () => {
    render(<Summary product={makeProductDetail()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'Trắng' }));

    expect(screen.getByRole('button', { name: COPY.products.outOfStock })).toBeDisabled();
  });

  it('adds the selected variant and quantity', async () => {
    const product = makeProductDetail();
    render(<Summary product={product} />);

    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );
    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.addToCart }));

    const selected = product.variants.find((variant) => variant.sku === 'SKU-M-BLK');
    expect(add).toHaveBeenCalledWith(selected?.id, 2);
  });

  it('shows a picker for each option', () => {
    render(<Summary product={makeProductDetail()} />);

    expect(screen.getByRole('radiogroup', { name: 'Size' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Màu sắc' })).toBeInTheDocument();
  });

  it('shows the unavailable price and no code for a product without variants', () => {
    render(<Summary product={makeProductDetail({ options: [], variants: [] })} />);

    expect(screen.getByText(COPY.products.priceUnavailable)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(COPY.productDetail.productCode))).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('hides the description section when there is no description', () => {
    render(<Summary product={makeProductDetail({ description: null })} />);

    expect(screen.queryByText(COPY.productDetail.description)).not.toBeInTheDocument();
  });

  it('keeps the quantity when another option is selected', async () => {
    render(<Summary product={makeProductDetail()} />);

    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );
    await userEvent.click(screen.getByRole('radio', { name: 'S' }));

    expect(screen.getByRole('group', { name: COPY.productDetail.quantity })).toHaveTextContent('2');
  });
});
