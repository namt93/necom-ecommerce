import { readListSearch, toListSearchState } from './listSearchState';

describe('listSearchState', () => {
  it('round-trips a query string', () => {
    expect(readListSearch(toListSearchState('?search=%C3%A1o&page=3'))).toBe(
      '?search=%C3%A1o&page=3'
    );
  });

  it.each([null, undefined, 'text', 5, {}, { listSearch: 5 }, { listSearch: 'page=3' }])(
    'returns an empty string for %p',
    (state) => {
      expect(readListSearch(state)).toBe('');
    }
  );
});
