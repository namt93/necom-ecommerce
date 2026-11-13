import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor, within } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { useQueryProducts } from '@/services/api/products';
import type { ProductListItem, ProductListResponse } from '@/types/product';
import { ProductList } from './ProductList';

vi.mock('@/services/api/products');

type ProductsQuery = ReturnType<typeof useQueryProducts>;

const makeProduct = (index: number): ProductListItem => ({
  id: `p${index}`,
  name: `Sản phẩm ${index}`,
  category: { id: 'c1', name: 'Áo thun', slug: 'ao-thun' },
  imagePath: null,
  price: 100000,
  salePrice: null,
  inStock: true,
});

const makeResponse = (
  total: number,
  count = Math.min(total, 16),
): ProductListResponse => ({
  total,
  offset: 0,
  limit: 16,
  items: Array.from({ length: count }, (_, index) => makeProduct(index + 1)),
});

const mockQuery = (result: Partial<ProductsQuery>) =>
  vi.mocked(useQueryProducts).mockReturnValue(result as ProductsQuery);

const mockSuccess = (data: ProductListResponse) =>
  mockQuery({ data, isPending: false, isError: false });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

describe('ProductList', () => {
  it('shows 16 skeleton cards while loading', () => {
    mockQuery({ data: undefined, isPending: true, isError: false });

    render(<ProductList />);

    const list = screen.getByLabelText(COPY.products.loading);
    expect(within(list).getAllByRole('listitem')).toHaveLength(16);
  });

  it('shows an error and retries on click', async () => {
    const refetch = vi.fn();
    mockQuery({ data: undefined, isPending: false, isError: true, refetch });

    render(<ProductList />);

    expect(screen.getByText(COPY.products.error)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: COPY.products.retry }),
    );
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the filters visible when loading fails', () => {
    mockQuery({ data: undefined, isPending: false, isError: true });

    render(<ProductList />);

    expect(
      screen.getByRole('textbox', { name: COPY.products.searchLabel }),
    ).toBeInTheDocument();
  });

  it('shows the empty catalog message', () => {
    mockSuccess(makeResponse(0));

    render(<ProductList />);

    expect(screen.getByText(COPY.products.emptyCatalog)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows the empty search message when a search has no results', () => {
    mockSuccess(makeResponse(0));

    render(<ProductList />, { route: '/?search=zzz' });

    expect(screen.getByText(COPY.products.emptySearch)).toBeInTheDocument();
    expect(
      screen.queryByText(COPY.products.emptyCatalog),
    ).not.toBeInTheDocument();
  });

  it('shows the products and the pagination', async () => {
    mockSuccess(makeResponse(40));

    render(<ProductList />);

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(16);
    expect(
      screen.getByRole('heading', { name: 'Sản phẩm 1' }),
    ).toBeInTheDocument();
    const pagination = screen.getByRole('navigation', {
      name: COPY.products.pagination,
    });
    expect(within(pagination).getAllByRole('button')).toHaveLength(5);

    await userEvent.click(screen.getByRole('button', { name: 'Trang 2' }));

    expect(useQueryProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ limit: 16, offset: 16 }),
    );
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it('hides the pagination when there is only one page', () => {
    mockSuccess(makeResponse(16));

    render(<ProductList />);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('searches after the debounce and goes back to page 1', async () => {
    mockSuccess(makeResponse(30));

    render(<ProductList />, { route: '/?page=2' });
    expect(useQueryProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 16 }),
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: COPY.products.searchLabel }),
      'oversize',
    );

    await waitFor(() =>
      expect(useQueryProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'oversize', offset: 0 }),
      ),
    );
  });

  it('clears the search with the clear button', async () => {
    mockSuccess(makeResponse(30));

    render(<ProductList />, { route: '/?search=oversize' });
    expect(
      screen.getByRole('textbox', { name: COPY.products.searchLabel }),
    ).toHaveValue('oversize');

    await userEvent.click(
      screen.getByRole('button', { name: COPY.products.clearSearch }),
    );

    expect(
      screen.getByRole('textbox', { name: COPY.products.searchLabel }),
    ).toHaveValue('');
    expect(useQueryProducts).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ search: expect.anything() }),
    );
  });

  it('changes the sort order', async () => {
    mockSuccess(makeResponse(30));

    render(<ProductList />);

    await userEvent.click(
      screen.getByRole('combobox', { name: COPY.products.sortLabel }),
    );
    await userEvent.click(
      screen.getByRole('option', {
        name: COPY.products.sortOptions['name-asc'],
      }),
    );

    expect(useQueryProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderBy: 'name', sort: 'asc', offset: 0 }),
    );
  });
});
