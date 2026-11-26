import {
  productsSearchBodySchema,
  productsSearchQuerySchema,
} from './products.search.schema.js';

const CATEGORY_ID = '3f2b8a52-6c1e-4d0a-9b57-2e8f4c1a7d90';

const parse = (body: unknown) => productsSearchBodySchema.safeParse(body);

const failedFields = (body: unknown): string[] => {
  const result = parse(body);
  if (result.success) return [];
  return result.error.issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys' ? issue.keys : [issue.path.join('.')],
  );
};

describe('productsSearchBodySchema', () => {
  it('applies the defaults for an empty body', () => {
    expect(parse({}).data).toEqual({
      limit: 20,
      offset: 0,
      orderBy: 'createdAt',
      sort: 'desc',
    });
  });

  it('accepts every supported field', () => {
    const body = {
      limit: 50,
      offset: 100,
      categoryId: CATEGORY_ID,
      search: 'áo',
      minPrice: 100000,
      maxPrice: 500000,
      options: [2, 5],
      onSale: true,
      orderBy: 'name',
      sort: 'asc',
    };

    expect(parse(body).data).toEqual(body);
  });

  it('trims the search term', () => {
    expect(parse({ search: '  áo  ' }).data?.search).toBe('áo');
  });

  describe('pagination', () => {
    it.each([0, 101, -1, 1.5, '5', null])('rejects limit %j', (limit) => {
      expect(failedFields({ limit })).toEqual(['limit']);
    });

    it.each([-1, 1.5, '5', Number.MAX_SAFE_INTEGER + 1])(
      'rejects offset %j',
      (offset) => {
        expect(failedFields({ offset })).toEqual(['offset']);
      },
    );

    it('accepts the limit bounds', () => {
      expect(parse({ limit: 1 }).success).toBe(true);
      expect(parse({ limit: 100 }).success).toBe(true);
    });
  });

  describe('price range', () => {
    it.each([-1, 1.5, '100', 1_000_000_001])('rejects minPrice %j', (value) => {
      expect(failedFields({ minPrice: value })).toEqual(['minPrice']);
    });

    it.each([-1, 1.5, '100', 1_000_000_001])('rejects maxPrice %j', (value) => {
      expect(failedFields({ maxPrice: value })).toEqual(['maxPrice']);
    });

    it('accepts a zero price and the maximum price', () => {
      expect(parse({ minPrice: 0, maxPrice: 1_000_000_000 }).success).toBe(
        true,
      );
    });

    it('accepts equal bounds', () => {
      expect(parse({ minPrice: 200000, maxPrice: 200000 }).success).toBe(true);
    });

    it('rejects a minPrice above maxPrice and names maxPrice', () => {
      expect(failedFields({ minPrice: 500000, maxPrice: 100000 })).toEqual([
        'maxPrice',
      ]);
    });
  });

  describe('options', () => {
    it('removes duplicate ids and keeps the order', () => {
      expect(parse({ options: [3, 1, 3, 2, 1] }).data?.options).toEqual([
        3, 1, 2,
      ]);
    });

    it('accepts an empty list', () => {
      expect(parse({ options: [] }).data?.options).toEqual([]);
    });

    it.each([[[0]], [[-1]], [[1.5]], [['1']], [[2_147_483_648]]])(
      'rejects the ids %j',
      (options) => {
        expect(failedFields({ options })).toHaveLength(1);
        expect(failedFields({ options })[0]).toMatch(/^options\.0$/);
      },
    );

    it('rejects a value that is not an array', () => {
      expect(failedFields({ options: '2,5' })).toEqual(['options']);
      expect(failedFields({ options: 2 })).toEqual(['options']);
    });

    it('allows 20 distinct ids and rejects 21', () => {
      const ids = Array.from({ length: 21 }, (_, index) => index + 1);

      expect(parse({ options: ids.slice(0, 20) }).success).toBe(true);
      expect(failedFields({ options: ids })).toEqual(['options']);
    });

    it('counts the limit after removing duplicates', () => {
      const ids = Array.from({ length: 40 }, (_, index) => (index % 20) + 1);

      expect(parse({ options: ids }).success).toBe(true);
    });
  });

  describe('onSale', () => {
    it('accepts true', () => {
      expect(parse({ onSale: true }).data?.onSale).toBe(true);
    });

    it.each([false, 'true', 1, null])('rejects %j', (onSale) => {
      expect(failedFields({ onSale })).toEqual(['onSale']);
    });
  });

  it('rejects a categoryId that is not a UUID', () => {
    expect(failedFields({ categoryId: 'abc' })).toEqual(['categoryId']);
  });

  it.each(['', '   ', 'a'.repeat(101), 5])(
    'rejects the search term %j',
    (search) => {
      expect(failedFields({ search })).toEqual(['search']);
    },
  );

  it('rejects orderBy and sort values outside the allowed lists', () => {
    expect(failedFields({ orderBy: 'price' })).toEqual(['orderBy']);
    expect(failedFields({ sort: 'up' })).toEqual(['sort']);
  });

  it('rejects unknown fields', () => {
    expect(failedFields({ foo: 'bar', size: 'M' })).toEqual(['foo', 'size']);
  });

  it.each([undefined, null, 'text', 5, []])(
    'rejects a body that is not an object (%j)',
    (body) => {
      expect(parse(body).success).toBe(false);
    },
  );
});

describe('productsSearchQuerySchema', () => {
  it('accepts an empty query string', () => {
    expect(productsSearchQuerySchema.safeParse({}).success).toBe(true);
  });

  it.each(['minPrice', 'limit', 'options', 'foo'])(
    'rejects the query parameter %s',
    (key) => {
      const result = productsSearchQuerySchema.safeParse({ [key]: '1' });

      expect(result.success).toBe(false);
    },
  );
});
