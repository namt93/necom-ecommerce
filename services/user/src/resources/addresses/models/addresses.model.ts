import { QueryTypes, type Transaction } from 'sequelize';
import { sequelize } from '../../../db.js';
import { UserAddress } from '../../../models/user-address.model.js';
import type { AddressCreateInput, AddressUpdateInput } from '../schemas/addresses.schema.js';

const NEWEST_FIRST: [string, string][] = [
  ['createdAt', 'DESC'],
  ['id', 'DESC'],
];

export async function withUserAddressLock<T>(
  userId: string,
  work: (transaction: Transaction) => Promise<T>
): Promise<T> {
  return sequelize.transaction(async (transaction) => {
    await sequelize.query('SELECT pg_advisory_xact_lock(hashtextextended(:userId, 0))', {
      replacements: { userId },
      type: QueryTypes.SELECT,
      transaction,
    });
    return work(transaction);
  });
}

export async function findAddresses(userId: string): Promise<UserAddress[]> {
  return UserAddress.findAll({
    where: { userId },
    order: [['isDefault', 'DESC'], ...NEWEST_FIRST],
  });
}

export async function findAddress(
  userId: string,
  id: string,
  transaction?: Transaction
): Promise<UserAddress | null> {
  return UserAddress.findOne({ where: { id, userId }, transaction });
}

export async function findNewestAddress(
  userId: string,
  transaction: Transaction
): Promise<UserAddress | null> {
  return UserAddress.findOne({ where: { userId }, order: NEWEST_FIRST, transaction });
}

export async function countAddresses(userId: string, transaction: Transaction): Promise<number> {
  return UserAddress.count({ where: { userId }, transaction });
}

export async function createAddress(
  userId: string,
  values: AddressCreateInput & { isDefault: boolean },
  transaction: Transaction
): Promise<UserAddress> {
  return UserAddress.create({ ...values, userId }, { transaction });
}

export async function clearDefaultAddress(userId: string, transaction: Transaction): Promise<void> {
  await UserAddress.update(
    { isDefault: false },
    { where: { userId, isDefault: true }, transaction }
  );
}

export async function updateAddress(
  address: UserAddress,
  changes: AddressUpdateInput,
  transaction: Transaction
): Promise<UserAddress> {
  return address.update(changes, { transaction });
}

export async function deleteAddress(address: UserAddress, transaction: Transaction): Promise<void> {
  await address.destroy({ transaction });
}
