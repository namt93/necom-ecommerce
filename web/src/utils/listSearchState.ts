export type ListSearchState = { listSearch: string };

export const toListSearchState = (search: string): ListSearchState => ({ listSearch: search });

export const readListSearch = (state: unknown): string => {
  if (typeof state !== 'object' || state === null || !('listSearch' in state)) return '';
  const { listSearch } = state;
  return typeof listSearch === 'string' && listSearch.startsWith('?') ? listSearch : '';
};
