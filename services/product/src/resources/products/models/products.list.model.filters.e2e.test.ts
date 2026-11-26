import {
  createCategory,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';
import { findActiveProducts } from './products.list.model.js';
import type { ProductListFilters } from './products.list.model.js';

type VariantSpec = {
  price: number;
  salePrice?: number | null;
  stock?: number;
  options?: number[];
};

describe('findActiveProducts filters', () => {
  setupCatalogSchema();

  let categoryId: string;
  let sizeS: number;
  let sizeM: number;
  let sizeL: number;
  let colourBlack: number;
  let colourWhite: number;

  const addProduct = async (name: string, variants: VariantSpec[]) => {
    const productId = await createProduct({ categoryId, name });
    for (const variant of variants) {
      await createVariant({
        productId,
        price: variant.price,
        salePrice: variant.salePrice,
        stock: variant.stock,
        optionValueIds: variant.options,
      });
    }
    return productId;
  };

  const find = async (filters: Partial<ProductListFilters>) => {
    const { total, rows } = await findActiveProducts({
      limit: 100,
      offset: 0,
      orderBy: 'name',
      sort: 'asc',
      ...filters,
    });
    return { total, names: rows.map((row) => row.name), rows };
  };

  beforeEach(async () => {
    categoryId = await createCategory();
    sizeS = await createOptionValue('Size', 'S');
    sizeM = await createOptionValue('Size', 'M');
    sizeL = await createOptionValue('Size', 'L');
    colourBlack = await createOptionValue('Colour', 'Black');
    colourWhite = await createOptionValue('Colour', 'White');
  });

  describe('price range', () => {
    it('matches on the cheapest variant of the product', async () => {
      await addProduct('A cheap and dear', [
        { price: 100000 },
        { price: 500000 },
      ]);
      await addProduct('B mid', [{ price: 300000 }]);

      expect((await find({ minPrice: 200000 })).names).toEqual(['B mid']);
      expect((await find({ maxPrice: 150000 })).names).toEqual([
        'A cheap and dear',
      ]);
    });

    it('includes both bounds', async () => {
      await addProduct('A', [{ price: 100000 }]);
      await addProduct('B', [{ price: 200000 }]);
      await addProduct('C', [{ price: 300000 }]);

      const result = await find({ minPrice: 100000, maxPrice: 200000 });

      expect(result.names).toEqual(['A', 'B']);
      expect(result.total).toBe(2);
    });

    it('uses the sale price when it is lower', async () => {
      await addProduct('On sale', [{ price: 300000, salePrice: 150000 }]);

      expect((await find({ maxPrice: 200000 })).names).toEqual(['On sale']);
      expect((await find({ minPrice: 200000 })).names).toEqual([]);
    });

    it('ignores a sold-out variant while another variant is in stock', async () => {
      await addProduct('Partly sold out', [
        { price: 100000, stock: 0 },
        { price: 200000, stock: 5 },
      ]);

      expect((await find({ maxPrice: 150000 })).names).toEqual([]);
      expect((await find({ minPrice: 150000 })).names).toEqual([
        'Partly sold out',
      ]);
    });

    it('keeps a product that is sold out entirely at its own price', async () => {
      await addProduct('Sold out', [
        { price: 100000, stock: 0 },
        { price: 120000, stock: 0 },
      ]);

      expect((await find({ maxPrice: 150000 })).names).toEqual(['Sold out']);
      expect((await find({ minPrice: 110000 })).names).toEqual([]);
    });

    it('excludes a product without variants once a bound is set', async () => {
      await addProduct('No variants', []);

      expect((await find({})).names).toEqual(['No variants']);
      expect((await find({ minPrice: 0 })).names).toEqual([]);
      expect((await find({ maxPrice: 1_000_000_000 })).names).toEqual([]);
    });
  });

  describe('onSale', () => {
    it('includes a product whose cheapest variant is on sale', async () => {
      await addProduct('Cheapest on sale', [
        { price: 200000, salePrice: 150000 },
        { price: 300000 },
      ]);
      await addProduct('Not on sale', [{ price: 100000 }]);

      expect((await find({ onSale: true })).names).toEqual([
        'Cheapest on sale',
      ]);
    });

    it('excludes a product whose only sale is on a dearer variant', async () => {
      await addProduct('Sale on dearer variant', [
        { price: 100000 },
        { price: 300000, salePrice: 250000 },
      ]);

      expect((await find({ onSale: true })).names).toEqual([]);
    });

    it('lets the lower list price win a tie on effective price', async () => {
      await addProduct('Tie', [
        { price: 100000 },
        { price: 150000, salePrice: 100000 },
      ]);

      expect((await find({ onSale: true })).names).toEqual([]);
    });

    it('ignores a sold-out sale variant while another variant is in stock', async () => {
      await addProduct('Sale variant sold out', [
        { price: 150000, salePrice: 100000, stock: 0 },
        { price: 300000, stock: 5 },
      ]);

      expect((await find({ onSale: true })).names).toEqual([]);
    });

    it('does not filter when onSale is not set', async () => {
      await addProduct('A', [{ price: 100000 }]);
      await addProduct('B', [{ price: 200000, salePrice: 100000 }]);

      expect((await find({})).total).toBe(2);
      expect((await find({ onSale: undefined })).total).toBe(2);
    });
  });

  describe('options', () => {
    it('matches a product with an in-stock variant of the option', async () => {
      await addProduct('Has M', [
        { price: 100000, options: [sizeS] },
        { price: 100000, options: [sizeM] },
      ]);
      await addProduct('Only S', [{ price: 100000, options: [sizeS] }]);

      expect((await find({ options: [sizeM] })).names).toEqual(['Has M']);
    });

    it('treats values of one group as alternatives', async () => {
      await addProduct('Has S', [{ price: 100000, options: [sizeS] }]);
      await addProduct('Has L', [{ price: 100000, options: [sizeL] }]);
      await addProduct('Has M', [{ price: 100000, options: [sizeM] }]);

      expect((await find({ options: [sizeS, sizeL] })).names).toEqual([
        'Has L',
        'Has S',
      ]);
    });

    it('requires every selected group on the same variant', async () => {
      await addProduct('Same variant', [
        { price: 100000, options: [sizeM, colourBlack] },
      ]);
      await addProduct('Split across variants', [
        { price: 100000, options: [sizeM, colourWhite] },
        { price: 100000, options: [sizeL, colourBlack] },
      ]);

      expect((await find({ options: [sizeM, colourBlack] })).names).toEqual([
        'Same variant',
      ]);
    });

    it('combines alternatives within a group with the other group', async () => {
      await addProduct('M black', [
        { price: 100000, options: [sizeM, colourBlack] },
      ]);
      await addProduct('L white', [
        { price: 100000, options: [sizeL, colourWhite] },
      ]);
      await addProduct('S black', [
        { price: 100000, options: [sizeS, colourBlack] },
      ]);

      const result = await find({
        options: [sizeM, sizeL, colourBlack],
      });

      expect(result.names).toEqual(['M black']);
    });

    it('ignores variants that are sold out', async () => {
      await addProduct('M sold out', [
        { price: 100000, stock: 0, options: [sizeM] },
        { price: 100000, stock: 5, options: [sizeS] },
      ]);

      expect((await find({ options: [sizeM] })).names).toEqual([]);
    });

    it('hides a product that is sold out entirely', async () => {
      await addProduct('Sold out', [
        { price: 100000, stock: 0, options: [sizeM] },
      ]);

      expect((await find({})).names).toEqual(['Sold out']);
      expect((await find({ options: [sizeM] })).names).toEqual([]);
    });

    it('does not filter on an empty list', async () => {
      await addProduct('A', [{ price: 100000, options: [sizeS] }]);
      await addProduct('No variants', []);

      expect((await find({ options: [] })).total).toBe(2);
    });

    it('applies the price range to the variants that match', async () => {
      await addProduct('S cheap, M dear', [
        { price: 100000, options: [sizeS] },
        { price: 500000, options: [sizeM] },
      ]);

      expect((await find({ minPrice: 400000 })).names).toEqual([]);
      expect(
        (await find({ minPrice: 400000, options: [sizeM] })).names,
      ).toEqual(['S cheap, M dear']);
      expect(
        (await find({ minPrice: 400000, options: [sizeS] })).names,
      ).toEqual([]);
      expect(
        (await find({ minPrice: 400000, options: [sizeS, sizeM] })).names,
      ).toEqual([]);
    });

    it('ignores a cheaper variant that is sold out when pricing a size', async () => {
      await addProduct('M cheap sold out', [
        { price: 100000, stock: 0, options: [sizeM] },
        { price: 300000, stock: 5, options: [sizeM] },
      ]);

      expect(
        (await find({ maxPrice: 200000, options: [sizeM] })).names,
      ).toEqual([]);
      expect(
        (await find({ minPrice: 200000, options: [sizeM] })).names,
      ).toEqual(['M cheap sold out']);
    });

    it('applies onSale to the variants that match', async () => {
      await addProduct('S plain, M on sale', [
        { price: 200000, options: [sizeS] },
        { price: 300000, salePrice: 250000, options: [sizeM] },
      ]);

      expect((await find({ onSale: true })).names).toEqual([]);
      expect((await find({ onSale: true, options: [sizeM] })).names).toEqual([
        'S plain, M on sale',
      ]);
      expect((await find({ onSale: true, options: [sizeS] })).names).toEqual(
        [],
      );
    });

    it('counts only the matching products in the total', async () => {
      await addProduct('A', [{ price: 100000, options: [sizeM] }]);
      await addProduct('B', [{ price: 100000, options: [sizeM] }]);
      await addProduct('C', [{ price: 100000, options: [sizeS] }]);

      const result = await find({ options: [sizeM], limit: 1 });

      expect(result.total).toBe(2);
      expect(result.rows).toHaveLength(1);
    });
  });

  describe('variants returned with each product', () => {
    it('are the in-stock variants when there are no options', async () => {
      await addProduct('Partly sold out', [
        { price: 100000, stock: 0 },
        { price: 200000, stock: 5 },
      ]);

      const [row] = (await find({})).rows;

      expect(row?.variants).toEqual([
        { price: 200000, salePrice: null, stock: 5 },
      ]);
    });

    it('are all variants when the product is sold out entirely', async () => {
      await addProduct('Sold out', [
        { price: 100000, stock: 0 },
        { price: 120000, stock: 0 },
      ]);

      const [row] = (await find({})).rows;

      expect(row?.variants.map((variant) => variant.price).sort()).toEqual([
        100000, 120000,
      ]);
    });

    it('are only the in-stock variants that match the options', async () => {
      await addProduct('Sizes', [
        { price: 100000, salePrice: 90000, stock: 3, options: [sizeS] },
        { price: 200000, stock: 4, options: [sizeM] },
        { price: 300000, stock: 0, options: [sizeM] },
      ]);

      const [row] = (await find({ options: [sizeM] })).rows;

      expect(row?.variants).toEqual([
        { price: 200000, salePrice: null, stock: 4 },
      ]);
    });

    it('are empty for a product without variants', async () => {
      await addProduct('No variants', []);

      expect((await find({})).rows[0]?.variants).toEqual([]);
    });
  });
});
