import { address } from '@/test/address';
import { formatAddress } from './formatAddress';

describe('formatAddress', () => {
  it('joins the street, ward and province', () => {
    expect(formatAddress(address())).toBe('12 Lý Thường Kiệt, Phường Cửa Nam, Hà Nội');
  });
});
