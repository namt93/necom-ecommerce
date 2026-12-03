import userEvent from '@testing-library/user-event';
import { act, render, screen } from '@/test/test-utils';
import { COPY } from '@/constants/copy';
import {
  SEARCH_MAX_LENGTH,
  type ProductSortKey,
} from '@/modules/product-list/hooks/useProductListParams';
import { ProductFilters } from './ProductFilters';

interface FilterProps {
  search?: string;
  sort?: ProductSortKey;
}

const renderFilters = ({ search = '', sort = 'newest' }: FilterProps = {}) => {
  const onSearchChange = jest.fn();
  const onSortChange = jest.fn();
  const element = (props: Required<FilterProps>) => (
    <ProductFilters
      search={props.search}
      sort={props.sort}
      onSearchChange={onSearchChange}
      onSortChange={onSortChange}
    />
  );
  const view = render(element({ search, sort }));
  const rerender = (props: Required<FilterProps>) =>
    view.rerender(element(props));

  return { onSearchChange, onSortChange, rerender };
};

const searchBox = () =>
  screen.getByRole('textbox', { name: COPY.products.searchLabel });

describe('ProductFilters', () => {
  describe('search', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      act(() => jest.runOnlyPendingTimers());
      jest.useRealTimers();
    });

    const setupUser = () =>
      userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    it('reports the search once, after the debounce', async () => {
      const user = setupUser();
      const { onSearchChange } = renderFilters();

      await user.type(searchBox(), 'oversize');
      act(() => jest.advanceTimersByTime(399));
      expect(onSearchChange).not.toHaveBeenCalled();

      act(() => jest.advanceTimersByTime(1));
      expect(onSearchChange).toHaveBeenCalledTimes(1);
      expect(onSearchChange).toHaveBeenCalledWith('oversize');
    });

    it('does not report a change that is only whitespace', async () => {
      const user = setupUser();
      const { onSearchChange } = renderFilters({ search: 'oversize' });

      await user.type(searchBox(), ' ');
      act(() => jest.advanceTimersByTime(400));

      expect(searchBox()).toHaveValue('oversize ');
      expect(onSearchChange).not.toHaveBeenCalled();
    });

    it('keeps the typed text when the parent echoes back the trimmed search', async () => {
      const user = setupUser();
      const { onSearchChange, rerender } = renderFilters();

      await user.type(searchBox(), 'ao ');
      act(() => jest.advanceTimersByTime(400));
      expect(onSearchChange).toHaveBeenCalledWith('ao ');

      rerender({ search: 'ao', sort: 'newest' });

      expect(searchBox()).toHaveValue('ao ');
    });

    it('shows a search that changes from outside without reporting it back', () => {
      const { onSearchChange, rerender } = renderFilters({ search: 'ao' });

      rerender({ search: 'quan', sort: 'newest' });
      act(() => jest.advanceTimersByTime(400));

      expect(searchBox()).toHaveValue('quan');
      expect(onSearchChange).not.toHaveBeenCalled();
    });

    it('clears the search immediately with the clear button', async () => {
      const user = setupUser();
      const { onSearchChange } = renderFilters({ search: 'oversize' });

      await user.click(
        screen.getByRole('button', { name: COPY.products.clearSearch }),
      );

      expect(onSearchChange).toHaveBeenCalledWith('');
      expect(searchBox()).toHaveValue('');
      expect(
        screen.queryByRole('button', { name: COPY.products.clearSearch }),
      ).not.toBeInTheDocument();
    });

    it('shows the clear button only when there is text', () => {
      renderFilters();

      expect(
        screen.queryByRole('button', { name: COPY.products.clearSearch }),
      ).not.toBeInTheDocument();
    });

    it('limits the search length', () => {
      renderFilters();

      expect(searchBox()).toHaveAttribute(
        'maxlength',
        String(SEARCH_MAX_LENGTH),
      );
    });
  });

  describe('sort', () => {
    it('shows the current sort', () => {
      renderFilters({ sort: 'name-asc' });

      expect(
        screen.getByRole('combobox', { name: COPY.products.sortLabel }),
      ).toHaveTextContent(COPY.products.sortOptions['name-asc']);
    });

    it('reports the chosen sort', async () => {
      const { onSortChange } = renderFilters();

      await userEvent.click(
        screen.getByRole('combobox', { name: COPY.products.sortLabel }),
      );
      await userEvent.click(
        screen.getByRole('option', {
          name: COPY.products.sortOptions['name-desc'],
        }),
      );

      expect(onSortChange).toHaveBeenCalledWith('name-desc');
    });
  });
});
