import userEvent from '@testing-library/user-event';
import { render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import { ProductListPagination } from './ProductListPagination';

beforeEach(() => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ProductListPagination', () => {
  it.each([0, 1])('renders nothing when there are %i pages', (count) => {
    const { container } = render(
      <ProductListPagination page={1} count={count} onPageChange={jest.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('marks the current page', () => {
    render(
      <ProductListPagination page={2} count={3} onPageChange={jest.fn()} />,
    );

    const pagination = screen.getByRole('navigation', {
      name: COPY.products.pagination,
    });
    expect(pagination).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: COPY.products.paginationItem('page', 2, true),
      }),
    ).toHaveAttribute('aria-current', 'true');
  });

  it('reports the chosen page and scrolls to the top', async () => {
    const onPageChange = jest.fn();
    render(
      <ProductListPagination page={1} count={3} onPageChange={onPageChange} />,
    );

    await userEvent.click(
      screen.getByRole('button', {
        name: COPY.products.paginationItem('page', 3, false),
      }),
    );

    expect(onPageChange).toHaveBeenCalledWith(3);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it('moves to the next page with the next button', async () => {
    const onPageChange = jest.fn();
    render(
      <ProductListPagination page={2} count={3} onPageChange={onPageChange} />,
    );

    await userEvent.click(
      screen.getByRole('button', {
        name: COPY.products.paginationItem('next', null, false),
      }),
    );

    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
