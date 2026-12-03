import { productsListQuerySchema } from './products.list.schema.js';

const CATEGORY_ID = '3f2b8a52-6c1e-4d0a-9b57-2e8f4c1a7d90';

const parse = (query: unknown) => productsListQuerySchema.safeParse(query);

const failedFields = (query: unknown): string[] => {
  const result = parse(query);
  if (result.success) return [];
  return result.error.issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys' ? issue.keys : [issue.path.join('.')],
  );
};

describe('productsListQuerySchema', () => {
  it('applies the defaults for an empty query', () => {
    expect(parse({}).data).toEqual({
      limit: 20,
      offset: 0,
      orderBy: 'createdAt',
      sort: 'desc',
    });
  });

  it('converts numeric strings to numbers', () => {
    expect(parse({ limit: '5', offset: '10' }).data).toMatchObject({
      limit: 5,
      offset: 10,
    });
  });

  it('accepts every supported parameter', () => {
    const result = parse({
      limit: '100',
      offset: '0',
      categoryId: CATEGORY_ID,
      search: '  áo thun  ',
      orderBy: 'name',
      sort: 'asc',
    });

    expect(result.data).toEqual({
      limit: 100,
      offset: 0,
      categoryId: CATEGORY_ID,
      search: 'áo thun',
      orderBy: 'name',
      sort: 'asc',
    });
  });

  it.each(['0', '101', '-1', 'abc', '', '1.5', '1e1', '0x10'])(
    'rejects limit=%j',
    (limit) => {
      expect(failedFields({ limit })).toEqual(['limit']);
    },
  );

  it.each(['-1', 'abc', '', '1.5', '99999999999999999999'])(
    'rejects offset=%j',
    (offset) => {
      expect(failedFields({ offset })).toEqual(['offset']);
    },
  );

  it('rejects a categoryId that is not a UUID', () => {
    expect(failedFields({ categoryId: 'abc' })).toEqual(['categoryId']);
  });

  it.each(['', '   ', 'a'.repeat(101)])(
    'rejects an empty or too long search (%#)',
    (search) => {
      expect(failedFields({ search })).toEqual(['search']);
    },
  );

  it('rejects orderBy and sort values outside the allowed lists', () => {
    expect(failedFields({ orderBy: 'price' })).toEqual(['orderBy']);
    expect(failedFields({ sort: 'up' })).toEqual(['sort']);
  });

  it('rejects a repeated parameter', () => {
    expect(failedFields({ limit: ['1', '2'] })).toEqual(['limit']);
    expect(failedFields({ search: ['a', 'b'] })).toEqual(['search']);
  });

  it.each(['minPrice', 'maxPrice', 'options', 'onSale', 'foo'])(
    'rejects the unknown parameter %s',
    (key) => {
      expect(failedFields({ [key]: '1' })).toEqual([key]);
    },
  );
});
