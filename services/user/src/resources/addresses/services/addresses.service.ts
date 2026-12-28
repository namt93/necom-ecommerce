import type { components } from '@ecommerce/api-types/openapi';
import type { UserAddress } from '../../../models/user-address.model.js';
import {
  clearDefaultAddress,
  countAddresses,
  createAddress,
  deleteAddress,
  findAddress,
  findAddresses,
  findNewestAddress,
  updateAddress,
  withUserAddressLock,
} from '../models/addresses.model.js';
import type { AddressCreateInput, AddressUpdateInput } from '../schemas/addresses.schema.js';

export const MAX_ADDRESSES = 20;

export type Address = components['schemas']['Address'];

export type AddressListResponse = components['schemas']['AddressListResponse'];

const toAddress = (address: UserAddress): Address => ({
  id: address.id,
  recipientName: address.recipientName,
  phone: address.phone,
  addressLine: address.addressLine,
  ward: address.ward,
  province: address.province,
  isDefault: address.isDefault,
});

export async function listAddresses(userId: string): Promise<AddressListResponse> {
  const addresses = await findAddresses(userId);
  return {
    total: addresses.length,
    offset: 0,
    limit: MAX_ADDRESSES,
    items: addresses.map(toAddress),
  };
}

export async function getAddress(userId: string, id: string): Promise<Address | null> {
  const address = await findAddress(userId, id);
  return address ? toAddress(address) : null;
}

export async function addAddress(
  userId: string,
  input: AddressCreateInput
): Promise<Address | null> {
  return withUserAddressLock(userId, async (transaction) => {
    const count = await countAddresses(userId, transaction);
    if (count >= MAX_ADDRESSES) return null;
    const isDefault = count === 0 || input.isDefault === true;
    if (isDefault) await clearDefaultAddress(userId, transaction);
    return toAddress(await createAddress(userId, { ...input, isDefault }, transaction));
  });
}

export async function changeAddress(
  userId: string,
  id: string,
  changes: AddressUpdateInput
): Promise<Address | null> {
  return withUserAddressLock(userId, async (transaction) => {
    const address = await findAddress(userId, id, transaction);
    if (!address) return null;
    if (changes.isDefault && !address.isDefault) await clearDefaultAddress(userId, transaction);
    return toAddress(await updateAddress(address, changes, transaction));
  });
}

export async function removeAddress(userId: string, id: string): Promise<boolean> {
  return withUserAddressLock(userId, async (transaction) => {
    const address = await findAddress(userId, id, transaction);
    if (!address) return false;
    await deleteAddress(address, transaction);
    if (address.isDefault) {
      const newest = await findNewestAddress(userId, transaction);
      if (newest) await updateAddress(newest, { isDefault: true }, transaction);
    }
    return true;
  });
}
