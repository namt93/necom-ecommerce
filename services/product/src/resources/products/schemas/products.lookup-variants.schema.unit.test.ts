import { randomUUID } from 'node:crypto';
import {
  lookupVariantsBodySchema,
  lookupVariantsQuerySchema,
  MAX_VARIANT_IDS,
} from './products.lookup-variants.schema.js';

const ids = (count: number) => Array.from({ length: count }, () => randomUUID());

describe('lookupVariantsBodySchema', () => {
  it.each([1, MAX_VARIANT_IDS])('accepts %i ids', (count) => {
    expect(lookupVariantsBodySchema.safeParse({ ids: ids(count) }).success).toBe(true);
  });

  it.each([
    ['no body', undefined],
    ['no ids', {}],
    ['an empty list', { ids: [] }],
    ['too many ids', { ids: ids(MAX_VARIANT_IDS + 1) }],
    ['an id that is not a uuid', { ids: ['1'] }],
    ['an unknown field', { ids: ids(1), extra: true }],
  ])('rejects %s', (_label, body) => {
    expect(lookupVariantsBodySchema.safeParse(body).success).toBe(false);
  });
});

describe('lookupVariantsQuerySchema', () => {
  it('takes no query parameters', () => {
    expect(lookupVariantsQuerySchema.safeParse({}).success).toBe(true);
    expect(lookupVariantsQuerySchema.safeParse({ ids: 'a' }).success).toBe(false);
  });
});
