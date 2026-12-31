import userEvent from '@testing-library/user-event';
import { COPY } from '@/constants/copy';
import { getByPrice } from '@/test/price';
import { COLOR_BLACK, COLOR_WHITE, makeProductDetail } from '@/test/product-detail';
import { render, screen } from '@/test/test-utils';
import { useVariantSelection } from '@/modules/product-detail/hooks/useVariantSelection';
import type { ProductDetail } from '@/types/product';
import { StickyPurchaseBar } from './StickyPurchaseBar';

jest.mock('@/config', () => ({
  config: { assetBase: '' },
}));

const add = jest.fn();
const addToCart = {
  add,
  isBusy: false,
  toast: { open: false, errorMessage: null, onClose: jest.fn() },
};

function Bar({ product }: { product: ProductDetail }) {
  const selection = useVariantSelection(product);
  return <StickyPurchaseBar product={product} selection={selection} addToCart={addToCart} />;
}

describe('StickyPurchaseBar', () => {
  it('shows the thumbnail, name and price of the selected variant', () => {
    render(<Bar product={makeProductDetail()} />);

    const region = screen.getByRole('region', { name: COPY.productDetail.quickBuy });
    expect(region).toHaveTextContent('Áo khoác Daily Wear');
    expect(screen.getByRole('img', { name: 'Áo khoác Daily Wear' })).toHaveAttribute(
      'src',
      '/images/a.jpg'
    );
    expect(getByPrice(499000)).toBeInTheDocument();
  });

  it('adds the selected variant', async () => {
    const product = makeProductDetail();
    render(<Bar product={product} />);

    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.addToCart }));

    const selected = product.variants.find((variant) => variant.sku === 'SKU-M-BLK');
    expect(add).toHaveBeenCalledWith(selected?.id, 1);
  });

  it('lets the shopper change the option and the quantity', async () => {
    render(<Bar product={makeProductDetail()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'M' }));
    await userEvent.click(
      screen.getByRole('button', { name: COPY.productDetail.increaseQuantity })
    );

    expect(getByPrice(399000)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: COPY.productDetail.quantity })).toHaveTextContent('2');
  });

  it('shows the thumbnail of the selected colour', async () => {
    render(
      <Bar
        product={makeProductDetail({
          images: [
            { path: 'images/black.jpg', optionValueId: COLOR_BLACK },
            { path: 'images/white.jpg', optionValueId: COLOR_WHITE },
          ],
        })}
      />
    );
    expect(screen.getByRole('img', { name: 'Áo khoác Daily Wear' })).toHaveAttribute(
      'src',
      '/images/black.jpg'
    );

    await userEvent.click(screen.getByRole('radio', { name: 'Trắng' }));

    expect(screen.getByRole('img', { name: 'Áo khoác Daily Wear' })).toHaveAttribute(
      'src',
      '/images/white.jpg'
    );
  });

  it('shows the placeholder thumbnail when the product has no image', () => {
    render(<Bar product={makeProductDetail({ images: [] })} />);

    expect(screen.getByRole('img', { name: COPY.products.noImage })).toBeInTheDocument();
  });

  it('shows the unavailable price and a disabled button without variants', () => {
    render(<Bar product={makeProductDetail({ options: [], variants: [] })} />);

    expect(screen.getByText(COPY.products.priceUnavailable)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: COPY.products.outOfStock })).toBeDisabled();
  });
});
