import { randomUUID } from 'node:crypto';
import {
  createCategory,
  createImage,
  createOptionValue,
  createProduct,
  createVariant,
  setupCatalogSchema,
} from '../../../test/catalog.js';
import { findActiveVariants } from './products.lookup-variants.model.js';

describe('findActiveVariants', () => {
  setupCatalogSchema();

  it('loads each variant with its product, ordered images and option values', async () => {
    const categoryId = await createCategory();
    const productId = await createProduct({ categoryId, name: 'Áo thun', slug: 'ao-thun' });
    const black = await createOptionValue('Màu sắc', 'Đen');
    const variantId = await createVariant({
      productId,
      price: 250000,
      stock: 0,
      optionValueIds: [black],
    });
    await createImage({ productId, path: 'second.jpg', position: 1 });
    await createImage({ productId, path: 'first.jpg', position: 0, optionValueId: black });

    await expect(findActiveVariants([variantId])).resolves.toEqual([
      {
        id: variantId,
        name: expect.any(String),
        sku: expect.any(String),
        price: 250000,
        salePrice: null,
        stock: 0,
        product: {
          slug: 'ao-thun',
          name: 'Áo thun',
          images: [
            { path: 'first.jpg', optionValueId: black },
            { path: 'second.jpg', optionValueId: null },
          ],
        },
        optionValueIds: [black],
      },
    ]);
  });

  it('leaves out unknown ids and variants of inactive products', async () => {
    const categoryId = await createCategory();
    const active = await createProduct({ categoryId, name: 'Áo' });
    const inactive = await createProduct({ categoryId, name: 'Quần', isActive: false });
    const activeVariant = await createVariant({ productId: active, price: 1000 });
    const inactiveVariant = await createVariant({ productId: inactive, price: 1000 });

    const rows = await findActiveVariants([activeVariant, inactiveVariant, randomUUID()]);

    expect(rows.map((row) => row.id)).toEqual([activeVariant]);
    await expect(findActiveVariants([inactiveVariant])).resolves.toEqual([]);
  });
});
