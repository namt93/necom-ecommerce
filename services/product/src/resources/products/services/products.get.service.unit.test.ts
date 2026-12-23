import { findActiveProductBySlug } from '../models/products.get.model.js';
import type { ProductDetailRow, ProductOptionRow } from '../models/products.get.model.js';
import { getProduct } from './products.get.service.js';

jest.mock('../models/products.get.model.js', () => ({
  findActiveProductBySlug: jest.fn(),
}));

const category = { id: 'c-1', name: 'Áo thun nam', slug: 'ao-thun-nam' };

const makeRow = (overrides: Partial<ProductDetailRow> = {}): ProductDetailRow => ({
  id: 'p-1',
  slug: 'ao-thun',
  name: 'Áo thun',
  description: 'Mềm, thoáng mát',
  category,
  images: [],
  variants: [],
  optionRows: [],
  ...overrides,
});

const variantRow = (id: string, stock: number, salePrice: number | null = null) => ({
  id,
  sku: `sku-${id}`,
  price: 250000,
  salePrice,
  stock,
});

const size = (variantId: string, optionValueId: number, value: string): ProductOptionRow => ({
  variantId,
  optionTypeId: 1,
  optionTypeName: 'Size',
  optionValueId,
  value,
  hexCode: null,
});

const color = (
  variantId: string,
  optionValueId: number,
  value: string,
  hexCode: string
): ProductOptionRow => ({
  variantId,
  optionTypeId: 2,
  optionTypeName: 'Màu sắc',
  optionValueId,
  value,
  hexCode,
});

describe('getProduct', () => {
  const mockFind = jest.mocked(findActiveProductBySlug);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns null when the model finds no product', async () => {
    mockFind.mockResolvedValue(null);

    await expect(getProduct('ao-thun')).resolves.toBeNull();
    expect(mockFind).toHaveBeenCalledWith('ao-thun');
  });

  it('maps the product fields, category and images', async () => {
    mockFind.mockResolvedValue(
      makeRow({
        images: [
          { path: 'images/a.jpg', optionValueId: 5 },
          { path: 'images/b.jpg', optionValueId: null },
        ],
      })
    );

    await expect(getProduct('ao-thun')).resolves.toEqual({
      id: 'p-1',
      slug: 'ao-thun',
      name: 'Áo thun',
      description: 'Mềm, thoáng mát',
      category,
      images: [
        { path: 'images/a.jpg', optionValueId: 5 },
        { path: 'images/b.jpg', optionValueId: null },
      ],
      options: [],
      variants: [],
    });
  });

  it('keeps a null description', async () => {
    mockFind.mockResolvedValue(makeRow({ description: null }));

    expect(await getProduct('ao-thun')).toMatchObject({ description: null });
  });

  it('groups option values by type once each, in the order the model gave them', async () => {
    mockFind.mockResolvedValue(
      makeRow({
        variants: [variantRow('v-1', 3), variantRow('v-2', 3), variantRow('v-3', 3)],
        optionRows: [
          size('v-1', 1, 'S'),
          size('v-2', 1, 'S'),
          size('v-3', 2, 'M'),
          color('v-1', 5, 'Đen', '#1A1A1A'),
          color('v-2', 6, 'Trắng', '#FFFFFF'),
          color('v-3', 5, 'Đen', '#1A1A1A'),
        ],
      })
    );

    const result = await getProduct('ao-thun');

    expect(result?.options).toEqual([
      {
        id: 1,
        name: 'Size',
        values: [
          { id: 1, value: 'S', hexCode: null },
          { id: 2, value: 'M', hexCode: null },
        ],
      },
      {
        id: 2,
        name: 'Màu sắc',
        values: [
          { id: 5, value: 'Đen', hexCode: '#1A1A1A' },
          { id: 6, value: 'Trắng', hexCode: '#FFFFFF' },
        ],
      },
    ]);
  });

  it('gives each variant its own option value ids, price and stock flag', async () => {
    mockFind.mockResolvedValue(
      makeRow({
        variants: [variantRow('v-1', 3, 199000), variantRow('v-2', 0)],
        optionRows: [
          size('v-1', 1, 'S'),
          color('v-1', 5, 'Đen', '#1A1A1A'),
          size('v-2', 2, 'M'),
          color('v-2', 6, 'Trắng', '#FFFFFF'),
        ],
      })
    );

    const result = await getProduct('ao-thun');

    expect(result?.variants).toEqual([
      {
        id: 'v-1',
        sku: 'sku-v-1',
        price: 250000,
        salePrice: 199000,
        inStock: true,
        optionValueIds: [1, 5],
      },
      {
        id: 'v-2',
        sku: 'sku-v-2',
        price: 250000,
        salePrice: null,
        inStock: false,
        optionValueIds: [2, 6],
      },
    ]);
  });

  it('returns no options and no variants for a product without variants', async () => {
    mockFind.mockResolvedValue(makeRow());

    expect(await getProduct('ao-thun')).toMatchObject({ options: [], variants: [] });
  });
});
