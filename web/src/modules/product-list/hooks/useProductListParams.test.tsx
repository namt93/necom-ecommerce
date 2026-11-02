import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useProductListParams } from './useProductListParams';

const renderParams = (route: string) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
  );
  return renderHook(() => useProductListParams(), { wrapper });
};

describe('useProductListParams', () => {
  it('uses the defaults when the URL has no params', () => {
    const { result } = renderParams('/');

    expect(result.current.search).toBe('');
    expect(result.current.sort).toBe('newest');
    expect(result.current.page).toBe(1);
    expect(result.current.params).toEqual({
      limit: 12,
      offset: 0,
      orderBy: 'createdAt',
      sort: 'desc',
    });
  });

  it('maps the page to an offset', () => {
    const { result } = renderParams('/?page=3');

    expect(result.current.page).toBe(3);
    expect(result.current.params.offset).toBe(24);
    expect(result.current.params.limit).toBe(12);
  });

  it.each([
    ['newest', 'createdAt', 'desc'],
    ['name-asc', 'name', 'asc'],
    ['name-desc', 'name', 'desc'],
  ])('maps sort=%s to %s %s', (sort, orderBy, direction) => {
    const { result } = renderParams(`/?sort=${sort}`);

    expect(result.current.sort).toBe(sort);
    expect(result.current.params.orderBy).toBe(orderBy);
    expect(result.current.params.sort).toBe(direction);
  });

  it('passes the search term to the API', () => {
    const { result } = renderParams('/?search=oversize');

    expect(result.current.search).toBe('oversize');
    expect(result.current.params.search).toBe('oversize');
  });

  it.each(['abc', '0', '-2', '1.5', '', '99999999999999999999'])(
    'falls back to page 1 for page=%s',
    (page) => {
      const { result } = renderParams(`/?page=${page}`);

      expect(result.current.page).toBe(1);
      expect(result.current.params.offset).toBe(0);
    },
  );

  it('falls back to the default sort for an unknown value', () => {
    const { result } = renderParams('/?sort=price');

    expect(result.current.sort).toBe('newest');
    expect(result.current.params.orderBy).toBe('createdAt');
    expect(result.current.params.sort).toBe('desc');
  });

  it('ignores a blank search and caps a long one', () => {
    expect(
      renderParams('/?search=%20%20').result.current.params,
    ).not.toHaveProperty('search');
    expect(
      renderParams(`/?search=${'a'.repeat(150)}`).result.current.search,
    ).toHaveLength(100);
  });

  it('resets the page when the search changes', () => {
    const { result } = renderParams('/?page=3');

    act(() => result.current.setSearch('  oversize '));

    expect(result.current.search).toBe('oversize');
    expect(result.current.page).toBe(1);
  });

  it('resets the page when the sort changes', () => {
    const { result } = renderParams('/?page=3');

    act(() => result.current.setSort('name-asc'));

    expect(result.current.sort).toBe('name-asc');
    expect(result.current.page).toBe(1);
  });

  it('removes the search param when the search is cleared', () => {
    const { result } = renderParams('/?search=oversize');

    act(() => result.current.setSearch(''));

    expect(result.current.search).toBe('');
    expect(result.current.params).not.toHaveProperty('search');
  });

  it('sets the page', () => {
    const { result } = renderParams('/');

    act(() => result.current.setPage(2));

    expect(result.current.page).toBe(2);
    expect(result.current.params.offset).toBe(12);
  });
});
