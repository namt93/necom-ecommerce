import { AxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { COPY } from '@/constants/copy';
import { COLOR_BLACK, COLOR_WHITE, makeProductDetail } from '@/test/product-detail';
import { installIntersectionObserver } from '@/test/intersection-observer';
import { authState } from '@/test/auth';
import { server } from '@/test/server';
import { act, render, screen } from '@/test/test-utils';
import { useQueryProduct } from '@/services/api/products';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls } from '@/services/request';
import { ProductDetail } from './ProductDetail';

jest.mock('@/services/api/products');
jest.mock('@/services/auth/useAuth');
jest.mock('@/config', () => ({
  config: { assetBase: '' },
}));

type ProductQuery = ReturnType<typeof useQueryProduct>;

const httpError = (status: number) =>
  new AxiosError('failed', String(status), undefined, undefined, { status } as AxiosResponse);

const mockQuery = (query: Partial<ProductQuery>) => {
  jest.mocked(useQueryProduct).mockReturnValue(query as ProductQuery);
};

describe('ProductDetail', () => {
  beforeEach(() => {
    jest.mocked(useAuth).mockReturnValue(authState({ isAuthenticated: true }));
  });

  it('asks for the product by slug', () => {
    mockQuery({ isPending: true });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(useQueryProduct).toHaveBeenCalledWith('ao-khoac-daily-wear');
  });

  it('shows a skeleton while loading', () => {
    mockQuery({ isPending: true });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(screen.getByLabelText(COPY.productDetail.loading)).toHaveAttribute('aria-busy', 'true');
  });

  it('sends the shopper back to the list with its search, sort and page', () => {
    mockQuery({ isPending: false, isError: false, data: makeProductDetail() });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />, {
      state: { listSearch: '?search=%C3%A1o&page=3' },
    });

    expect(screen.getByRole('link', { name: COPY.productDetail.backToList })).toHaveAttribute(
      'href',
      '/?search=%C3%A1o&page=3'
    );
  });

  it('also keeps the list state on the not-found button', () => {
    mockQuery({ isPending: false, isError: true, error: httpError(404) });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />, {
      state: { listSearch: '?page=2' },
    });

    expect(screen.getByRole('link', { name: COPY.productDetail.backToList })).toHaveAttribute(
      'href',
      '/?page=2'
    );
  });

  it.each([404, 400])('shows the not-found state for a %i response', (status) => {
    mockQuery({ isPending: false, isError: true, error: httpError(status) });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(
      screen.getByRole('heading', { name: COPY.productDetail.notFoundTitle })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: COPY.productDetail.backToList })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it.each([
    ['a server error', httpError(500)],
    ['a network error', new AxiosError('Network Error')],
  ])('shows an error with retry for %s', async (_name, error) => {
    const refetch = jest.fn();
    mockQuery({ isPending: false, isError: true, error, refetch });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(screen.getByText(COPY.productDetail.error)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: COPY.productDetail.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps showing the product when a background refetch fails', () => {
    mockQuery({
      isPending: false,
      isError: true,
      error: httpError(500),
      data: makeProductDetail(),
    });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Áo khoác Daily Wear' })
    ).toBeInTheDocument();
    expect(screen.queryByText(COPY.productDetail.error)).not.toBeInTheDocument();
  });

  it('shows the not-found state when a refetch finds the product gone', () => {
    mockQuery({
      isPending: false,
      isError: true,
      error: httpError(404),
      data: makeProductDetail(),
    });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(
      screen.getByRole('heading', { name: COPY.productDetail.notFoundTitle })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Áo khoác Daily Wear' })
    ).not.toBeInTheDocument();
  });

  it('shows the gallery and the summary when the product loads', () => {
    mockQuery({ isPending: false, isError: false, data: makeProductDetail() });

    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Áo khoác Daily Wear' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Áo khoác Daily Wear' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Xem ảnh \d+ trên 2$/ })).toHaveLength(2);
    expect(screen.getByRole('link', { name: COPY.productDetail.backToList })).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: COPY.productDetail.quickBuy })
    ).not.toBeInTheDocument();
  });

  it('swaps the gallery to the images of the colour the shopper picks', async () => {
    mockQuery({
      isPending: false,
      isError: false,
      data: makeProductDetail({
        images: [
          { path: 'images/black.jpg', optionValueId: COLOR_BLACK },
          { path: 'images/white.jpg', optionValueId: COLOR_WHITE },
        ],
      }),
    });
    render(<ProductDetail productSlug="ao-khoac-daily-wear" />);
    const shown = () =>
      screen.getAllByRole('img', { name: 'Áo khoác Daily Wear' }).map((i) => i.getAttribute('src'));

    expect(shown()).toEqual(['/images/black.jpg']);

    await userEvent.click(screen.getByRole('radio', { name: 'Trắng' }));

    expect(shown()).toEqual(['/images/white.jpg']);
  });

  describe('when the shopper scrolls past the add-to-cart button', () => {
    let fake: ReturnType<typeof installIntersectionObserver>;

    beforeEach(() => {
      fake = installIntersectionObserver();
    });

    afterEach(() => {
      fake.restore();
    });

    it('shows the sticky bar, and hides it when the button is back in view', () => {
      mockQuery({ isPending: false, isError: false, data: makeProductDetail() });
      render(<ProductDetail productSlug="ao-khoac-daily-wear" />);

      fake.latest().emit(false, -50, document.body);
      expect(screen.getByRole('region', { name: COPY.productDetail.quickBuy })).toBeInTheDocument();

      fake.latest().emit(true, 100, document.body);
      expect(
        screen.queryByRole('region', { name: COPY.productDetail.quickBuy })
      ).not.toBeInTheDocument();
    });

    it('still confirms an add from the sticky bar after the bar is gone, and blocks a second one', async () => {
      let reply = () => {};
      const replied = new Promise<void>((resolve) => {
        reply = resolve;
      });
      server.use(
        rest.post(apiUrls.cartItems, async (_req, res, ctx) => {
          await replied;
          return res(ctx.json({ id: 'item-1', variantId: 'variant-1', quantity: 1 }));
        })
      );
      mockQuery({ isPending: false, isError: false, data: makeProductDetail() });
      render(<ProductDetail productSlug="ao-khoac-daily-wear" />);
      const addButtons = () =>
        screen.getAllByRole('button', { name: COPY.productDetail.addToCart });

      fake.latest().emit(false, -50, document.body);
      await userEvent.click(addButtons()[1]);
      fake.latest().emit(true, 100, document.body);

      expect(addButtons()).toHaveLength(1);
      expect(addButtons()[0]).toBeDisabled();
      act(() => reply());
      expect(await screen.findByText(COPY.productDetail.addedToCart)).toBeInTheDocument();
    });
  });
});
