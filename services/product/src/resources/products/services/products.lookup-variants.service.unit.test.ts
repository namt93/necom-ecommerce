import { findActiveVariants, type VariantRow } from '../models/products.lookup-variants.model.js';
import { lookupVariants } from './products.lookup-variants.service.js';

jest.mock('../models/products.lookup-variants.model.js', () => ({
  findActiveVariants: jest.fn(),
}));

const row = (overrides: Partial<VariantRow> = {}): VariantRow => ({
  id: 'variant-1',
  name: 'Đen / M',
  sku: 'AT-DEN-M',
  price: 250000,
  salePrice: 199000,
  stock: 1,
  product: { slug: 'ao-thun', name: 'Áo thun', images: [] },
  optionValueIds: [1, 3],
  ...overrides,
});

const withImages = (images: VariantRow['product']['images']) =>
  row({ product: { slug: 'ao-thun', name: 'Áo thun', images } });

const lookup = async (variant: VariantRow) => {
  jest.mocked(findActiveVariants).mockResolvedValue([variant]);
  const { items } = await lookupVariants([variant.id]);
  return items[0];
};

describe('lookupVariants', () => {
  it('returns the product and variant details without the stock count', async () => {
    await expect(lookup(row())).resolves.toEqual({
      id: 'variant-1',
      productSlug: 'ao-thun',
      productName: 'Áo thun',
      name: 'Đen / M',
      sku: 'AT-DEN-M',
      price: 250000,
      salePrice: 199000,
      inStock: true,
      imagePath: null,
    });
    expect(findActiveVariants).toHaveBeenCalledWith(['variant-1']);
  });

  it('marks a variant with no stock as sold out', async () => {
    await expect(lookup(row({ stock: 0 }))).resolves.toMatchObject({ inStock: false });
  });

  it.each([
    [
      'the first image of one of its option values',
      [
        { path: 'white.jpg', optionValueId: 2 },
        { path: 'black.jpg', optionValueId: 1 },
        { path: 'any.jpg', optionValueId: null },
      ],
      'black.jpg',
    ],
    [
      'the first image with no option value',
      [
        { path: 'white.jpg', optionValueId: 2 },
        { path: 'any.jpg', optionValueId: null },
      ],
      'any.jpg',
    ],
    [
      "the product's first image when none match",
      [
        { path: 'white.jpg', optionValueId: 2 },
        { path: 'red.jpg', optionValueId: 4 },
      ],
      'white.jpg',
    ],
  ])('picks %s', async (_label, images, expected) => {
    await expect(lookup(withImages(images))).resolves.toMatchObject({ imagePath: expected });
  });
});
