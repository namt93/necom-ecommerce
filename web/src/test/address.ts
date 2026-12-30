import type { Address, AddressList } from '@/types/address';

export const address = (overrides: Partial<Address> = {}): Address => ({
  id: '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40',
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
  isDefault: false,
  ...overrides,
});

export const addressList = (items: Address[]): AddressList => ({
  total: items.length,
  offset: 0,
  limit: 20,
  items,
});
