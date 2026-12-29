import { COPY } from '@/constants/copy';
import { addressSchema } from './addressSchema';

const VALID = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
  isDefault: false,
};

const { form } = COPY.addresses;

describe('addressSchema', () => {
  it('trims the text and removes spaces from the phone number', () => {
    expect(
      addressSchema.cast({ ...VALID, ward: '  Phường Cửa Nam ', phone: '0901 234 567' })
    ).toEqual(VALID);
  });

  it.each([
    ['recipientName', 255],
    ['addressLine', 255],
    ['ward', 100],
    ['province', 100],
  ])('limits %s to %i characters', async (field, max) => {
    await expect(addressSchema.isValid({ ...VALID, [field]: 'a'.repeat(max) })).resolves.toBe(true);
    await expect(
      addressSchema.validate({ ...VALID, [field]: 'a'.repeat(max + 1) })
    ).rejects.toThrow(form.tooLong(max));
  });

  it.each([
    ['a blank name', { recipientName: '   ' }, form.required],
    ['a line break', { addressLine: 'a\nb' }, form.invalidCharacters],
    ['a short phone number', { phone: '090123456' }, form.invalidPhone],
    ['a phone number not starting with 0', { phone: '1901234567' }, form.invalidPhone],
  ])('rejects %s', async (_label, change, message) => {
    await expect(addressSchema.validate({ ...VALID, ...change })).rejects.toThrow(message);
  });
});
