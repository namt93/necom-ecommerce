import { sequelize } from '../../../db.js';
import {
  createCategory,
  createImage,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';
import { findActiveProductBySlug } from './products.get.model.js';

describe('findActiveProductBySlug', () => {
  setupCatalogSchema();

  it('returns null for an unknown slug', async () => {
    expect(await findActiveProductBySlug('does-not-exist')).toBeNull();
  });

  it('returns null for an inactive product', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Hidden', slug: 'hidden', isActive: false });

    expect(await findActiveProductBySlug('hidden')).toBeNull();
  });

  it('finds the product by its slug, not by the slug of another product', async () => {
    const categoryId = await createCategory();
    const first = await createProduct({ categoryId, name: 'Áo một', slug: 'ao-mot' });
    await createProduct({ categoryId, name: 'Áo hai', slug: 'ao-hai' });

    expect(await findActiveProductBySlug('ao-mot')).toMatchObject({ id: first, name: 'Áo một' });
  });

  it('returns the product with its category and an empty list of everything else', async () => {
    const categoryId = await createCategory({ name: 'Áo thun nam', slug: 'ao-thun-nam' });
    const productId = await createProduct({ categoryId, name: 'Áo trơn', slug: 'ao-tron' });

    expect(await findActiveProductBySlug('ao-tron')).toEqual({
      id: productId,
      slug: 'ao-tron',
      name: 'Áo trơn',
      description: null,
      category: { id: categoryId, name: 'Áo thun nam', slug: 'ao-thun-nam' },
      images: [],
      variants: [],
      optionRows: [],
    });
  });

  it('returns the description', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });
    await sequelize.query('UPDATE products SET description = :description WHERE id = :productId', {
      replacements: { description: 'Mềm, thoáng mát', productId },
    });

    expect(await findActiveProductBySlug('ao')).toMatchObject({
      description: 'Mềm, thoáng mát',
    });
  });

  it('orders images by position', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });
    await createImage({ productId, path: 'images/third.jpg', position: 2 });
    await createImage({ productId, path: 'images/first.jpg', position: 0 });
    await createImage({ productId, path: 'images/second.jpg', position: 1 });

    const product = await findActiveProductBySlug('ao');

    expect(product?.images).toEqual([
      { path: 'images/first.jpg', optionValueId: null },
      { path: 'images/second.jpg', optionValueId: null },
      { path: 'images/third.jpg', optionValueId: null },
    ]);
  });

  it('returns the colour each image is linked to', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });
    const black = await createOptionValue('Màu sắc', 'Đen', '#1A1A1A');
    const white = await createOptionValue('Màu sắc', 'Trắng', '#FFFFFF');
    await createImage({ productId, path: 'images/white.jpg', position: 1, optionValueId: white });
    await createImage({ productId, path: 'images/black.jpg', position: 0, optionValueId: black });
    await createImage({ productId, path: 'images/any.jpg', position: 2 });

    const product = await findActiveProductBySlug('ao');

    expect(product?.images).toEqual([
      { path: 'images/black.jpg', optionValueId: black },
      { path: 'images/white.jpg', optionValueId: white },
      { path: 'images/any.jpg', optionValueId: null },
    ]);
  });

  it('returns every variant, sold out ones included, with its stock', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });
    await createVariant({ productId, price: 250000, salePrice: 199000, stock: 3 });
    await createVariant({ productId, price: 300000, stock: 0 });

    const product = await findActiveProductBySlug('ao');

    expect(product?.variants).toHaveLength(2);
    expect(product?.variants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ price: 250000, salePrice: 199000, stock: 3 }),
        expect.objectContaining({ price: 300000, salePrice: null, stock: 0 }),
      ])
    );
  });

  it('only returns the option values the variants of this product use', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo', slug: 'ao' });
    const otherProductId = await createProduct({ categoryId, name: 'Áo khác', slug: 'ao-khac' });
    const sizeS = await createOptionValue('Size', 'S');
    const black = await createOptionValue('Màu sắc', 'Đen', '#1A1A1A');
    const white = await createOptionValue('Màu sắc', 'Trắng', '#FFFFFF');
    const variantId = await createVariant({
      productId,
      price: 1000,
      optionValueIds: [sizeS, black],
    });
    await createVariant({ productId: otherProductId, price: 1000, optionValueIds: [white] });

    const product = await findActiveProductBySlug('ao');

    expect(product?.optionRows).toEqual([
      expect.objectContaining({ variantId, optionValueId: sizeS, value: 'S', hexCode: null }),
      expect.objectContaining({
        variantId,
        optionValueId: black,
        value: 'Đen',
        hexCode: '#1A1A1A',
      }),
    ]);
  });

  it('rejects two products with the same slug', async () => {
    const categoryId = await createCategory();
    await createProduct({ categoryId, name: 'Áo một', slug: 'ao' });

    await expect(createProduct({ categoryId, name: 'Áo hai', slug: 'ao' })).rejects.toThrow();
  });

  it.each(['Ao', 'ao thun', 'ao--thun', '-ao', 'áo'])('rejects the slug %p', async (slug) => {
    const categoryId = await createCategory();

    await expect(createProduct({ categoryId, name: 'Áo', slug })).rejects.toThrow();
  });
});
