import {
  addressCreateSchema,
  addressListQuerySchema,
  addressParamsSchema,
  addressUpdateSchema,
} from './addresses.schema.js';

const VALID = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};

const LENGTHS = [
  ['recipientName', 255],
  ['addressLine', 255],
  ['ward', 100],
  ['province', 100],
] as const;

describe('addressCreateSchema', () => {
  it('trims every text field', () => {
    const padded = Object.fromEntries(
      Object.entries(VALID).map(([key, value]) => [key, `  ${value}  `])
    );

    expect(addressCreateSchema.parse(padded)).toEqual(VALID);
  });

  it.each(LENGTHS)('accepts %s up to %i characters and no more', (field, max) => {
    const parse = (length: number) =>
      addressCreateSchema.safeParse({ ...VALID, [field]: 'a'.repeat(length) }).success;

    expect(parse(max)).toBe(true);
    expect(parse(max + 1)).toBe(false);
  });

  const BAD_TEXT = LENGTHS.flatMap(([field]) => [
    [field, 'blank', '   '],
    [field, 'empty', ''],
    [field, 'a null byte', 'a\u0000b'],
    [field, 'a line break', 'a\nb'],
  ]);

  it.each(BAD_TEXT)('rejects %s that is %s', (field, _label, value) => {
    expect(addressCreateSchema.safeParse({ ...VALID, [field]: value }).success).toBe(false);
  });

  it.each([true, false])('accepts isDefault %s', (isDefault) => {
    expect(addressCreateSchema.parse({ ...VALID, isDefault })).toEqual({ ...VALID, isDefault });
  });

  it.each(Object.keys(VALID))('requires %s', (field) => {
    expect(addressCreateSchema.safeParse({ ...VALID, [field]: undefined }).success).toBe(false);
  });

  it.each(['901234567', '1901234567', '090123456', '09012345678', '090 123 4567', '+84901234567'])(
    'rejects the phone %s',
    (phone) => {
      expect(addressCreateSchema.safeParse({ ...VALID, phone }).success).toBe(false);
    }
  );

  it.each([
    ['a user id', { userId: 'auth0|other' }],
    ['a district', { district: 'Hoàn Kiếm' }],
    ['a non-boolean isDefault', { isDefault: 'true' }],
  ])('rejects %s', (_label, extra) => {
    expect(addressCreateSchema.safeParse({ ...VALID, ...extra }).success).toBe(false);
  });
});

describe('addressUpdateSchema', () => {
  it.each([[{ ward: 'Phường Hoàn Kiếm' }], [{ isDefault: true }]])('accepts %j', (changes) => {
    expect(addressUpdateSchema.parse(changes)).toEqual(changes);
  });

  it.each(LENGTHS)('accepts %s up to %i characters and no more', (field, max) => {
    const parse = (length: number) =>
      addressUpdateSchema.safeParse({ [field]: 'a'.repeat(length) }).success;

    expect(parse(max)).toBe(true);
    expect(parse(max + 1)).toBe(false);
  });

  it('trims the fields it is sent', () => {
    expect(addressUpdateSchema.parse({ phone: ' 0901234567 ' })).toEqual({ phone: '0901234567' });
  });

  it.each([
    ['no field', {}],
    ['an invalid phone', { phone: '123' }],
    ['a blank field', { ward: '  ' }],
    ['isDefault false', { isDefault: false }],
    ['a null field', { ward: null }],
    ['an unknown field', { userId: 'auth0|other' }],
    ['no body', undefined],
  ])('rejects %s', (_label, changes) => {
    expect(addressUpdateSchema.safeParse(changes).success).toBe(false);
  });
});

describe('addressListQuerySchema', () => {
  it('accepts a userId up to 255 characters and no more', () => {
    const parse = (length: number) =>
      addressListQuerySchema.safeParse({ userId: 'a'.repeat(length) }).success;

    expect(parse(255)).toBe(true);
    expect(parse(256)).toBe(false);
  });

  it.each([
    ['a missing userId', {}],
    ['an empty userId', { userId: '' }],
    ['a repeated userId', { userId: ['a', 'b'] }],
    ['an unknown parameter', { userId: 'auth0|abc', limit: '5' }],
  ])('rejects %s', (_label, query) => {
    expect(addressListQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('addressParamsSchema', () => {
  it('accepts a uuid', () => {
    const params = { id: '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40' };

    expect(addressParamsSchema.parse(params)).toEqual(params);
  });

  it('rejects an id that is not a uuid', () => {
    expect(addressParamsSchema.safeParse({ id: '42' }).success).toBe(false);
  });
});
