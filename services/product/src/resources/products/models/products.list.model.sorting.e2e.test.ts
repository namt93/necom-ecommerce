import { sequelize } from '../../../db.js';
import {
  createCategory,
  createImage,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';
import {
  findActiveProducts,
  findKnownOptionValueIds,
} from './products.list.model.js';
import type { ProductListFilters } from './products.list.model.js';

describe('findActiveProducts listing', () => {
  setupCatalogSchema();

  const find = async (filters: Partial<ProductListFilters> = {}) => {
    const { total, rows } = await findActiveProducts({
      limit: 100,
      offset: 0,
      orderBy: 'name',
      sort: 'asc',
      ...filters,
    });
    return { total, names: rows.map((row) => row.name), rows };
  };

  describe('active products', () => {
    it('lists only products that are active', async () => {
      const categoryId = await createCategory();
      await createProduct({ categoryId, name: 'Active' });
      await createProduct({ categoryId, name: 'Hidden', isActive: false });

      const result = await find();

      expect(result.names).toEqual(['Active']);
      expect(result.total).toBe(1);
    });

    it('returns nothing and a total of zero for an empty catalog', async () => {
      expect(await find()).toMatchObject({ total: 0, names: [] });
    });

    it('returns the category of each product', async () => {
      const categoryId = await createCategory({
        name: 'Áo thun nam',
        slug: 'ao-thun-nam',
      });
      await createProduct({ categoryId, name: 'Áo' });

      const [row] = (await find()).rows;

      expect(row?.category).toEqual({
        id: categoryId,
        name: 'Áo thun nam',
        slug: 'ao-thun-nam',
      });
    });
  });

  describe('category filter', () => {
    it('returns only the products of the category', async () => {
      const shirts = await createCategory({ slug: 'shirts' });
      const jackets = await createCategory({ slug: 'jackets' });
      await createProduct({ categoryId: shirts, name: 'Shirt' });
      await createProduct({ categoryId: jackets, name: 'Jacket' });

      const result = await find({ categoryId: jackets });

      expect(result.names).toEqual(['Jacket']);
      expect(result.total).toBe(1);
    });

    it('returns nothing for a category without products', async () => {
      const empty = await createCategory();

      expect((await find({ categoryId: empty })).total).toBe(0);
    });
  });

  describe('name search', () => {
    const seedNames = async (names: string[]) => {
      const categoryId = await createCategory();
      for (const name of names) await createProduct({ categoryId, name });
    };

    it('matches any part of the name without regard to case', async () => {
      await seedNames(['Áo Thun Basic', 'Quần jean', 'áo sơ mi']);

      const names = (await find({ search: 'áo' })).names;

      expect(names).toHaveLength(2);
      expect(names).toEqual(
        expect.arrayContaining(['Áo Thun Basic', 'áo sơ mi']),
      );
      expect((await find({ search: 'THUN' })).names).toEqual(['Áo Thun Basic']);
    });

    it('treats a percent sign as a literal character', async () => {
      await seedNames(['Giảm 50% hôm nay', 'Áo thun', 'Quần']);

      expect((await find({ search: '%' })).names).toEqual(['Giảm 50% hôm nay']);
    });

    it('treats an underscore as a literal character', async () => {
      await seedNames(['Áo_thun', 'Áo thun', 'Áo-thun']);

      expect((await find({ search: '_' })).names).toEqual(['Áo_thun']);
    });

    it('treats a backslash as a literal character', async () => {
      await seedNames(['Áo\\thun', 'Áo thun']);

      expect((await find({ search: '\\' })).names).toEqual(['Áo\\thun']);
    });

    it('does not read a colon as a query parameter', async () => {
      await seedNames(['Áo :optionValueIds', 'Áo thun']);

      expect((await find({ search: ':optionValueIds' })).names).toEqual([
        'Áo :optionValueIds',
      ]);
    });

    it('keeps a quote inside the search term from breaking the query', async () => {
      await seedNames(["Men's shirt", 'Shirt']);

      expect((await find({ search: "'s" })).names).toEqual(["Men's shirt"]);
      expect((await find({ search: "'; DROP TABLE products; --" })).total).toBe(
        0,
      );
      expect((await find()).total).toBe(2);
    });

    it('counts only the matching products in the total', async () => {
      await seedNames(['Áo A', 'Áo B', 'Quần']);

      const result = await find({ search: 'áo', limit: 1 });

      expect(result.total).toBe(2);
      expect(result.names).toHaveLength(1);
    });
  });

  describe('ordering', () => {
    const seedByAge = async () => {
      const categoryId = await createCategory();
      await createProduct({
        categoryId,
        name: 'Middle',
        createdAt: new Date('2026-02-01T00:00:00Z'),
      });
      await createProduct({
        categoryId,
        name: 'Oldest',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      });
      await createProduct({
        categoryId,
        name: 'Newest',
        createdAt: new Date('2026-03-01T00:00:00Z'),
      });
    };

    it('orders by creation date with the newest first', async () => {
      await seedByAge();

      expect(
        (await find({ orderBy: 'createdAt', sort: 'desc' })).names,
      ).toEqual(['Newest', 'Middle', 'Oldest']);
    });

    it('orders by creation date with the oldest first', async () => {
      await seedByAge();

      expect((await find({ orderBy: 'createdAt', sort: 'asc' })).names).toEqual(
        ['Oldest', 'Middle', 'Newest'],
      );
    });

    it('orders by name in both directions', async () => {
      await seedByAge();

      expect((await find({ orderBy: 'name', sort: 'asc' })).names).toEqual([
        'Middle',
        'Newest',
        'Oldest',
      ]);
      expect((await find({ orderBy: 'name', sort: 'desc' })).names).toEqual([
        'Oldest',
        'Newest',
        'Middle',
      ]);
    });

    it('keeps the order stable for products created at the same moment', async () => {
      const categoryId = await createCategory();
      const createdAt = new Date('2026-01-01T00:00:00Z');
      for (const name of ['A', 'B', 'C', 'D', 'E', 'F']) {
        await createProduct({ categoryId, name, createdAt });
      }

      const first = await find({ orderBy: 'createdAt', sort: 'desc' });
      const again = await find({ orderBy: 'createdAt', sort: 'desc' });
      const pages = [
        ...(
          await find({
            orderBy: 'createdAt',
            sort: 'desc',
            limit: 2,
            offset: 0,
          })
        ).names,
        ...(
          await find({
            orderBy: 'createdAt',
            sort: 'desc',
            limit: 2,
            offset: 2,
          })
        ).names,
        ...(
          await find({
            orderBy: 'createdAt',
            sort: 'desc',
            limit: 2,
            offset: 4,
          })
        ).names,
      ];

      expect(again.names).toEqual(first.names);
      expect(pages).toEqual(first.names);
      expect(new Set(pages).size).toBe(6);
    });
  });

  describe('pagination', () => {
    const seedNumbered = async (count: number) => {
      const categoryId = await createCategory();
      for (let index = 1; index <= count; index += 1) {
        await createProduct({
          categoryId,
          name: `Product ${String(index).padStart(2, '0')}`,
        });
      }
    };

    it('returns the requested page and the full total', async () => {
      await seedNumbered(7);

      const result = await find({ limit: 3, offset: 3 });

      expect(result.names).toEqual(['Product 04', 'Product 05', 'Product 06']);
      expect(result.total).toBe(7);
    });

    it('returns a short last page', async () => {
      await seedNumbered(7);

      expect((await find({ limit: 3, offset: 6 })).names).toEqual([
        'Product 07',
      ]);
    });

    it('returns an empty page with the real total past the end', async () => {
      await seedNumbered(7);

      const result = await find({ limit: 3, offset: 100 });

      expect(result.names).toEqual([]);
      expect(result.total).toBe(7);
    });

    it('does not repeat or skip a product across pages', async () => {
      await seedNumbered(7);

      const names = [
        ...(await find({ limit: 3, offset: 0 })).names,
        ...(await find({ limit: 3, offset: 3 })).names,
        ...(await find({ limit: 3, offset: 6 })).names,
      ];

      expect(names).toEqual(
        Array.from({ length: 7 }, (_, index) => `Product 0${index + 1}`),
      );
    });

    it('issues the same number of statements whatever the limit', async () => {
      await seedNumbered(5);
      const categoryId = await createCategory({ slug: 'with-variants' });
      const sizeM = await createOptionValue('Size', 'M');
      for (let index = 0; index < 5; index += 1) {
        const productId = await createProduct({
          categoryId,
          name: `Variant product ${index}`,
        });
        await createVariant({
          productId,
          price: 100000,
          optionValueIds: [sizeM],
        });
        await createImage({ productId, path: `${index}.jpg` });
      }

      const countStatements = async (limit: number) => {
        const statements: string[] = [];
        const original = sequelize.options.logging;
        sequelize.options.logging = (sql: string) => {
          statements.push(sql);
        };
        try {
          await find({ limit, options: [sizeM] });
        } finally {
          sequelize.options.logging = original;
        }
        return statements.length;
      };

      const one = await countStatements(1);
      const many = await countStatements(100);

      expect(one).toBe(many);
      expect(many).toBe(4);
    });
  });

  describe('images', () => {
    it('returns the images ordered by position', async () => {
      const categoryId = await createCategory();
      const productId = await createProduct({ categoryId, name: 'Áo' });
      await createImage({ productId, path: 'third.jpg', position: 2 });
      await createImage({ productId, path: 'first.jpg', position: 0 });
      await createImage({ productId, path: 'second.jpg', position: 1 });

      const [row] = (await find()).rows;

      expect(row?.images.map((image) => image.path)).toEqual([
        'first.jpg',
        'second.jpg',
        'third.jpg',
      ]);
    });

    it('returns an empty list for a product without images', async () => {
      const categoryId = await createCategory();
      await createProduct({ categoryId, name: 'No images' });

      expect((await find()).rows[0]?.images).toEqual([]);
    });

    it('keeps images with the product they belong to', async () => {
      const categoryId = await createCategory();
      const a = await createProduct({ categoryId, name: 'A' });
      const b = await createProduct({ categoryId, name: 'B' });
      await createImage({ productId: a, path: 'a.jpg' });
      await createImage({ productId: b, path: 'b.jpg' });

      const { rows } = await find();

      expect(rows.map((row) => row.images.map((image) => image.path))).toEqual([
        ['a.jpg'],
        ['b.jpg'],
      ]);
    });
  });

  describe('findKnownOptionValueIds', () => {
    it('returns the ids that exist, in ascending order', async () => {
      const m = await createOptionValue('Size', 'M');
      const black = await createOptionValue('Colour', 'Black');

      expect(await findKnownOptionValueIds([black, 999999, m])).toEqual(
        [m, black].sort((a, b) => a - b),
      );
    });

    it('returns an empty list when none of the ids exist', async () => {
      expect(await findKnownOptionValueIds([999998, 999999])).toEqual([]);
    });
  });
});
