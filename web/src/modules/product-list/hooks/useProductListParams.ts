import { useSearchParams } from 'react-router';
import type { ProductListParams } from '@/types/product';

export const PAGE_SIZE = 12;

export const SEARCH_MAX_LENGTH = 100;

export const SORT_KEYS = ['newest', 'name-asc', 'name-desc'] as const;

export type ProductSortKey = (typeof SORT_KEYS)[number];

const SORT_PARAMS: Record<
  ProductSortKey,
  Pick<ProductListParams, 'orderBy' | 'sort'>
> = {
  newest: { orderBy: 'createdAt', sort: 'desc' },
  'name-asc': { orderBy: 'name', sort: 'asc' },
  'name-desc': { orderBy: 'name', sort: 'desc' },
};

const DEFAULT_SORT: ProductSortKey = 'newest';

export const isSortKey = (value: string | null): value is ProductSortKey =>
  SORT_KEYS.some((key) => key === value);

const parsePage = (value: string | null): number =>
  value !== null && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;

export function useProductListParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = (searchParams.get('search') ?? '')
    .trim()
    .slice(0, SEARCH_MAX_LENGTH);
  const sortValue = searchParams.get('sort');
  const sort = isSortKey(sortValue) ? sortValue : DEFAULT_SORT;
  const page = parsePage(searchParams.get('page'));

  const params: ProductListParams = {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    ...(search ? { search } : {}),
    ...SORT_PARAMS[sort],
  };

  const setSearch = (value: string) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      const trimmed = value.trim();
      if (trimmed) next.set('search', trimmed);
      else next.delete('search');
      next.delete('page');
      return next;
    });

  const setSort = (value: ProductSortKey) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('sort', value);
      next.delete('page');
      return next;
    });

  const setPage = (value: number) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value > 1) next.set('page', String(value));
      else next.delete('page');
      return next;
    });

  return { search, sort, page, params, setSearch, setSort, setPage };
}
