import {
  findActiveProducts,
  findKnownOptionValueIds,
} from '../models/products.list.model.js';
import type {
  ProductListFilters,
  ProductListRow,
} from '../models/products.list.model.js';
import { listProducts, searchProducts } from './products.service.js';

jest.mock('../models/products.list.model.js', () => ({
  findActiveProducts: jest.fn(),
  findKnownOptionValueIds: jest.fn(),
}));

const filters: ProductListFilters = {
  limit: 20,
  offset: 40,
  orderBy: 'createdAt',
  sort: 'desc',
};

const category = { id: 'c-1', name: 'Áo thun nam', slug: 'ao-thun-nam' };

const makeRow = (overrides: Partial<ProductListRow> = {}): ProductListRow => ({
  id: 'p-1',
  name: 'Áo thun',
  category,
  images: [],
  variants: [],
  ...overrides,
});

const variant = (
  price: number,
  salePrice: number | null = null,
  stock = 5,
) => ({ price, salePrice, stock });

describe('products service', () => {
  const mockFindActiveProducts = jest.mocked(findActiveProducts);
  const mockFindKnownOptionValueIds = jest.mocked(findKnownOptionValueIds);

  const itemFor = async (row: ProductListRow) => {
    mockFindActiveProducts.mockResolvedValue({ total: 1, rows: [row] });
    const result = await listProducts(filters);
    return result.items[0];
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockFindActiveProducts.mockResolvedValue({ total: 0, rows: [] });
  });

  describe('listProducts', () => {
    it('queries the model with the filters it was given', async () => {
      await listProducts(filters);

      expect(mockFindActiveProducts).toHaveBeenCalledWith(filters);
    });

    it('never looks up option values', async () => {
      await listProducts(filters);

      expect(mockFindKnownOptionValueIds).not.toHaveBeenCalled();
    });

    it('echoes limit and offset and returns the real total', async () => {
      mockFindActiveProducts.mockResolvedValue({ total: 42, rows: [] });

      expect(await listProducts(filters)).toEqual({
        total: 42,
        offset: 40,
        limit: 20,
        items: [],
      });
    });

    it('keeps the order of the rows', async () => {
      mockFindActiveProducts.mockResolvedValue({
        total: 2,
        rows: [makeRow({ id: 'b' }), makeRow({ id: 'a' })],
      });

      const result = await listProducts(filters);

      expect(result.items.map((item) => item.id)).toEqual(['b', 'a']);
    });

    it('maps id, name and category and leaves out the description', async () => {
      const item = await itemFor(
        makeRow({ id: 'p-9', name: 'Áo sơ mi', variants: [variant(100000)] }),
      );

      expect(item).toEqual({
        id: 'p-9',
        name: 'Áo sơ mi',
        category,
        imagePath: null,
        price: 100000,
        salePrice: null,
        inStock: true,
      });
    });

    describe('imagePath', () => {
      it('is the first image the model returned', async () => {
        const item = await itemFor(
          makeRow({ images: [{ path: 'first.jpg' }, { path: 'second.jpg' }] }),
        );

        expect(item?.imagePath).toBe('first.jpg');
      });

      it('is null when the product has no images', async () => {
        expect((await itemFor(makeRow({ images: [] })))?.imagePath).toBeNull();
      });
    });

    describe('price and salePrice', () => {
      it('are null when the product has no variants', async () => {
        const item = await itemFor(makeRow({ variants: [] }));

        expect(item?.price).toBeNull();
        expect(item?.salePrice).toBeNull();
      });

      it('come from the variant with the lowest effective price', async () => {
        const item = await itemFor(
          makeRow({
            variants: [
              variant(250000),
              variant(300000, 199000),
              variant(220000),
            ],
          }),
        );

        expect(item?.price).toBe(300000);
        expect(item?.salePrice).toBe(199000);
      });

      it('use the list price when no variant is on sale', async () => {
        const item = await itemFor(
          makeRow({ variants: [variant(300000), variant(250000)] }),
        );

        expect(item?.price).toBe(250000);
        expect(item?.salePrice).toBeNull();
      });

      it('break a tie on effective price with the lowest list price', async () => {
        const item = await itemFor(
          makeRow({ variants: [variant(250000, 200000), variant(200000)] }),
        );

        expect(item?.price).toBe(200000);
        expect(item?.salePrice).toBeNull();
      });

      it('treat a sale price of zero as the cheapest', async () => {
        const item = await itemFor(
          makeRow({ variants: [variant(50), variant(100, 0)] }),
        );

        expect(item?.price).toBe(100);
        expect(item?.salePrice).toBe(0);
      });

      it('do not depend on the order of the variants', async () => {
        const variants = [
          variant(300000, 150000),
          variant(200000),
          variant(180000),
        ];

        const forward = await itemFor(makeRow({ variants }));
        const backward = await itemFor(
          makeRow({ variants: [...variants].reverse() }),
        );

        expect([forward?.price, forward?.salePrice]).toEqual([
          backward?.price,
          backward?.salePrice,
        ]);
        expect(forward?.price).toBe(300000);
        expect(forward?.salePrice).toBe(150000);
      });
    });

    describe('inStock', () => {
      it('is true when any variant has stock', async () => {
        const item = await itemFor(
          makeRow({ variants: [variant(100, null, 0), variant(200, null, 1)] }),
        );

        expect(item?.inStock).toBe(true);
      });

      it('is false when every variant is sold out', async () => {
        const item = await itemFor(
          makeRow({ variants: [variant(100, null, 0), variant(200, null, 0)] }),
        );

        expect(item?.inStock).toBe(false);
      });

      it('is false when the product has no variants', async () => {
        expect((await itemFor(makeRow({ variants: [] })))?.inStock).toBe(false);
      });
    });
  });

  describe('searchProducts', () => {
    it('does not look up option values when there are no options', async () => {
      await searchProducts(filters);

      expect(mockFindKnownOptionValueIds).not.toHaveBeenCalled();
      expect(mockFindActiveProducts).toHaveBeenCalledWith({
        ...filters,
        options: undefined,
      });
    });

    it('treats an empty options list as no option filter', async () => {
      await searchProducts({ ...filters, options: [] });

      expect(mockFindKnownOptionValueIds).not.toHaveBeenCalled();
      expect(mockFindActiveProducts).toHaveBeenCalledWith({
        ...filters,
        options: undefined,
      });
    });

    it('passes the option ids that exist to the model', async () => {
      mockFindKnownOptionValueIds.mockResolvedValue([2, 5]);

      await searchProducts({ ...filters, options: [2, 5] });

      expect(mockFindKnownOptionValueIds).toHaveBeenCalledWith([2, 5]);
      expect(mockFindActiveProducts).toHaveBeenCalledWith({
        ...filters,
        options: [2, 5],
      });
    });

    it('drops option ids that do not exist', async () => {
      mockFindKnownOptionValueIds.mockResolvedValue([2]);

      await searchProducts({ ...filters, options: [2, 999999] });

      expect(mockFindActiveProducts).toHaveBeenCalledWith(
        expect.objectContaining({ options: [2] }),
      );
    });

    it('sends an empty list when none of the option ids exist', async () => {
      mockFindKnownOptionValueIds.mockResolvedValue([]);

      await searchProducts({ ...filters, options: [999999] });

      expect(mockFindActiveProducts).toHaveBeenCalledWith(
        expect.objectContaining({ options: [] }),
      );
    });

    it('forwards the other filters untouched', async () => {
      const search = {
        ...filters,
        categoryId: 'c-1',
        search: 'áo',
        minPrice: 100000,
        maxPrice: 500000,
        onSale: true as const,
      };

      await searchProducts(search);

      expect(mockFindActiveProducts).toHaveBeenCalledWith({
        ...search,
        options: undefined,
      });
    });

    it('returns the same response shape as the list', async () => {
      mockFindActiveProducts.mockResolvedValue({
        total: 7,
        rows: [makeRow({ variants: [variant(100000, 80000)] })],
      });

      const result = await searchProducts(filters);

      expect(result).toEqual({
        total: 7,
        offset: 40,
        limit: 20,
        items: [
          {
            id: 'p-1',
            name: 'Áo thun',
            category,
            imagePath: null,
            price: 100000,
            salePrice: 80000,
            inStock: true,
          },
        ],
      });
    });

    it('lets a model failure propagate', async () => {
      mockFindActiveProducts.mockRejectedValue(new Error('db down'));

      await expect(searchProducts(filters)).rejects.toThrow('db down');
    });
  });
});
