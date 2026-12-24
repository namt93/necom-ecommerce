import { MAX_SLUG_LENGTH, productSlugParamsSchema } from './products.get.schema.js';

describe('productSlugParamsSchema', () => {
  it.each(['ao-thun', 'ao-khoac-nam-windbreaker-nylon', 'a', '2xl-ao'])('accepts %p', (slug) => {
    expect(productSlugParamsSchema.parse({ slug })).toEqual({ slug });
  });

  it.each([
    '',
    'Ao-Thun',
    'ao thun',
    'ao_thun',
    '-ao',
    'ao-',
    'ao--thun',
    'áo-thun',
    '0b6f2f0e-6c3c-4f4e-9a55-3f1f1f1f1f1f/x',
  ])('rejects %p', (slug) => {
    expect(productSlugParamsSchema.safeParse({ slug }).success).toBe(false);
  });

  it('accepts the longest slug and rejects one character more', () => {
    expect(productSlugParamsSchema.safeParse({ slug: 'a'.repeat(MAX_SLUG_LENGTH) }).success).toBe(
      true
    );
    expect(
      productSlugParamsSchema.safeParse({ slug: 'a'.repeat(MAX_SLUG_LENGTH + 1) }).success
    ).toBe(false);
  });

  it('rejects a missing slug', () => {
    expect(productSlugParamsSchema.safeParse({}).success).toBe(false);
  });

  it('rejects unknown params', () => {
    expect(productSlugParamsSchema.safeParse({ slug: 'ao-thun', extra: '1' }).success).toBe(false);
  });
});
