import type { Transaction } from 'sequelize';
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
import {
  addAddress,
  changeAddress,
  getAddress,
  listAddresses,
  removeAddress,
} from './addresses.service.js';

jest.mock('../models/addresses.model.js', () => ({
  clearDefaultAddress: jest.fn(),
  countAddresses: jest.fn(),
  createAddress: jest.fn(),
  deleteAddress: jest.fn(),
  findAddress: jest.fn(),
  findAddresses: jest.fn(),
  findNewestAddress: jest.fn(),
  updateAddress: jest.fn(),
  withUserAddressLock: jest.fn(),
}));

const SUB = 'auth0|abc';
const TRANSACTION = {} as Transaction;
const INPUT = {
  recipientName: 'Nguyễn Văn An',
  phone: '0901234567',
  addressLine: '12 Lý Thường Kiệt',
  ward: 'Phường Cửa Nam',
  province: 'Hà Nội',
};
const ID = '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40';
const RESPONSE = { id: ID, ...INPUT, isDefault: false };

const row = (overrides: Partial<UserAddress> = {}) =>
  ({
    ...RESPONSE,
    userId: SUB,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  }) as unknown as UserAddress;

const orderOf = (mock: (...args: never[]) => unknown) =>
  jest.mocked(mock).mock.invocationCallOrder[0] ?? 0;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(withUserAddressLock).mockImplementation((_userId, work) => work(TRANSACTION));
  jest.mocked(createAddress).mockResolvedValue(row());
  jest.mocked(updateAddress).mockResolvedValue(row());
});

describe('listAddresses', () => {
  it('returns the list shape without user ids or timestamps', async () => {
    jest.mocked(findAddresses).mockResolvedValue([row()]);

    await expect(listAddresses(SUB)).resolves.toEqual({
      total: 1,
      offset: 0,
      limit: 20,
      items: [RESPONSE],
    });
    expect(findAddresses).toHaveBeenCalledWith(SUB);
  });
});

describe('getAddress', () => {
  it.each([
    ['the address', row(), RESPONSE],
    ['null when there is none', null, null],
  ])('returns %s', async (_label, found, expected) => {
    jest.mocked(findAddress).mockResolvedValue(found);

    await expect(getAddress(SUB, ID)).resolves.toEqual(expected);
    expect(findAddress).toHaveBeenCalledWith(SUB, ID);
  });
});

describe('addAddress', () => {
  it.each([
    ['the first address', 0, undefined, true],
    ['a first address that asks not to be', 0, false, true],
    ['a later address', 1, undefined, false],
    ['a later address that asks to be', 1, true, true],
  ])('sets the default flag for %s', async (_label, count, requested, isDefault) => {
    jest.mocked(countAddresses).mockResolvedValue(count);

    await addAddress(SUB, { ...INPUT, isDefault: requested });

    expect(createAddress).toHaveBeenCalledWith(SUB, { ...INPUT, isDefault }, TRANSACTION);
    expect(clearDefaultAddress).toHaveBeenCalledTimes(isDefault ? 1 : 0);
  });

  it('counts and clears for the caller, in the transaction, before creating', async () => {
    jest.mocked(countAddresses).mockResolvedValue(1);

    await addAddress(SUB, { ...INPUT, isDefault: true });

    expect(withUserAddressLock).toHaveBeenCalledWith(SUB, expect.any(Function));
    expect(countAddresses).toHaveBeenCalledWith(SUB, TRANSACTION);
    expect(clearDefaultAddress).toHaveBeenCalledWith(SUB, TRANSACTION);
    expect(orderOf(clearDefaultAddress)).toBeLessThan(orderOf(createAddress));
  });

  it('returns the created address', async () => {
    jest.mocked(countAddresses).mockResolvedValue(0);
    jest.mocked(createAddress).mockResolvedValue(row({ isDefault: true }));

    await expect(addAddress(SUB, INPUT)).resolves.toEqual({ ...RESPONSE, isDefault: true });
  });

  it('returns null and creates nothing at the limit', async () => {
    jest.mocked(countAddresses).mockResolvedValue(20);

    await expect(addAddress(SUB, { ...INPUT, isDefault: true })).resolves.toBeNull();
    expect(createAddress).not.toHaveBeenCalled();
    expect(clearDefaultAddress).not.toHaveBeenCalled();
  });
});

describe('changeAddress', () => {
  it('returns null for an address the user does not have', async () => {
    jest.mocked(findAddress).mockResolvedValue(null);

    await expect(changeAddress(SUB, ID, { isDefault: true })).resolves.toBeNull();
    expect(clearDefaultAddress).not.toHaveBeenCalled();
    expect(updateAddress).not.toHaveBeenCalled();
  });

  it.each([
    ['clears the previous default', false, 1],
    ['keeps the flag of the current default', true, 0],
  ])('%s', async (_label, isDefault, clears) => {
    const address = row({ isDefault });
    jest.mocked(findAddress).mockResolvedValue(address);

    await changeAddress(SUB, ID, { isDefault: true });

    expect(clearDefaultAddress).toHaveBeenCalledTimes(clears);
    expect(updateAddress).toHaveBeenCalledWith(address, { isDefault: true }, TRANSACTION);
  });

  it('locks and reads for the caller, and clears before updating', async () => {
    jest.mocked(findAddress).mockResolvedValue(row());

    await changeAddress(SUB, ID, { isDefault: true });

    expect(withUserAddressLock).toHaveBeenCalledWith(SUB, expect.any(Function));
    expect(findAddress).toHaveBeenCalledWith(SUB, ID, TRANSACTION);
    expect(clearDefaultAddress).toHaveBeenCalledWith(SUB, TRANSACTION);
    expect(orderOf(clearDefaultAddress)).toBeLessThan(orderOf(updateAddress));
  });

  it('leaves the default alone when the change does not ask for it', async () => {
    jest.mocked(findAddress).mockResolvedValue(row());

    await changeAddress(SUB, ID, { ward: 'Phường Hoàn Kiếm' });

    expect(clearDefaultAddress).not.toHaveBeenCalled();
  });

  it('returns the address as updated', async () => {
    jest.mocked(findAddress).mockResolvedValue(row());
    jest.mocked(updateAddress).mockResolvedValue(row({ ward: 'Phường Hoàn Kiếm' }));

    await expect(changeAddress(SUB, ID, { ward: 'Phường Hoàn Kiếm' })).resolves.toEqual({
      ...RESPONSE,
      ward: 'Phường Hoàn Kiếm',
    });
  });
});

describe('removeAddress', () => {
  it('returns false for an address the user does not have', async () => {
    jest.mocked(findAddress).mockResolvedValue(null);

    await expect(removeAddress(SUB, ID)).resolves.toBe(false);
    expect(deleteAddress).not.toHaveBeenCalled();
  });

  it('deletes for the caller, then promotes the newest remaining address', async () => {
    const deleted = row({ isDefault: true });
    const newest = row();
    jest.mocked(findAddress).mockResolvedValue(deleted);
    jest.mocked(findNewestAddress).mockResolvedValue(newest);

    await expect(removeAddress(SUB, ID)).resolves.toBe(true);
    expect(withUserAddressLock).toHaveBeenCalledWith(SUB, expect.any(Function));
    expect(findAddress).toHaveBeenCalledWith(SUB, ID, TRANSACTION);
    expect(deleteAddress).toHaveBeenCalledWith(deleted, TRANSACTION);
    expect(findNewestAddress).toHaveBeenCalledWith(SUB, TRANSACTION);
    expect(updateAddress).toHaveBeenCalledWith(newest, { isDefault: true }, TRANSACTION);
    expect(orderOf(deleteAddress)).toBeLessThan(orderOf(updateAddress));
  });

  it('promotes nothing when the deleted address was not the default', async () => {
    jest.mocked(findAddress).mockResolvedValue(row());
    jest.mocked(findNewestAddress).mockResolvedValue(row());

    await expect(removeAddress(SUB, ID)).resolves.toBe(true);
    expect(updateAddress).not.toHaveBeenCalled();
  });

  it('promotes nothing when no address remains', async () => {
    jest.mocked(findAddress).mockResolvedValue(row({ isDefault: true }));
    jest.mocked(findNewestAddress).mockResolvedValue(null);

    await expect(removeAddress(SUB, ID)).resolves.toBe(true);
    expect(updateAddress).not.toHaveBeenCalled();
  });
});

describe('model failures', () => {
  it.each([
    ['the lock', withUserAddressLock, () => addAddress(SUB, INPUT)],
    ['the list query', findAddresses, () => listAddresses(SUB)],
    ['the lookup', findAddress, () => getAddress(SUB, ID)],
    ['the count', countAddresses, () => addAddress(SUB, INPUT)],
    ['clearing the default', clearDefaultAddress, () => addAddress(SUB, INPUT)],
    ['the insert', createAddress, () => addAddress(SUB, INPUT)],
    ['the update', updateAddress, () => changeAddress(SUB, ID, { ward: 'Phường Hoàn Kiếm' })],
    ['the delete', deleteAddress, () => removeAddress(SUB, ID)],
    ['finding the newest', findNewestAddress, () => removeAddress(SUB, ID)],
  ])('lets a failure of %s propagate', async (_label, model, act) => {
    jest.mocked(countAddresses).mockResolvedValue(0);
    jest.mocked(findAddress).mockResolvedValue(row({ isDefault: true }));
    jest.mocked(model as () => Promise<unknown>).mockRejectedValue(new Error('db down'));

    await expect(act()).rejects.toThrow('db down');
  });
});
