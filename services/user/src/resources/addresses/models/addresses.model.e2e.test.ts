import { UniqueConstraintError } from 'sequelize';
import { UserAddress } from '../../../models/user-address.model.js';
import { setupUserSchema } from '../../../test/database.js';
import { findAddress, findAddresses, withUserAddressLock } from './addresses.model.js';

const SUB = 'auth0|abc';

const insert = (overrides: Record<string, unknown> = {}) =>
  UserAddress.create({
    userId: SUB,
    recipientName: 'Nguyễn Văn An',
    phone: '0901234567',
    addressLine: '12 Lý Thường Kiệt',
    ward: 'Phường Cửa Nam',
    province: 'Hà Nội',
    isDefault: false,
    ...overrides,
  });

describe('addresses model', () => {
  setupUserSchema();

  it('lists the default first, then newest first, for one user only', async () => {
    const oldest = await insert({ isDefault: true, createdAt: new Date('2026-01-01') });
    const middle = await insert({ createdAt: new Date('2026-02-01') });
    const newest = await insert({ createdAt: new Date('2026-03-01') });
    await insert({ userId: 'auth0|other' });

    const rows = await findAddresses(SUB);

    expect(rows.map(({ id }) => id)).toEqual([oldest.id, newest.id, middle.id]);
  });

  it('does not find an address through another user', async () => {
    const { id } = await insert();

    await expect(findAddress('auth0|other', id)).resolves.toBeNull();
    await expect(findAddress(SUB, id)).resolves.toMatchObject({ id });
  });

  it('refuses a second default for the same user', async () => {
    await insert({ isDefault: true });

    await expect(insert({ isDefault: true })).rejects.toThrow(UniqueConstraintError);
    await expect(insert({ userId: 'auth0|other', isDefault: true })).resolves.toBeDefined();
  });

  it('runs the writes of one user one at a time', async () => {
    const events: string[] = [];
    const work = (name: string) =>
      withUserAddressLock(SUB, async () => {
        events.push(`${name} start`);
        await new Promise((resolve) => setTimeout(resolve, 50));
        events.push(`${name} end`);
      });

    await Promise.all([work('a'), work('b')]);

    const first = events[0]?.split(' ')[0];
    const second = first === 'a' ? 'b' : 'a';
    expect(events).toEqual([`${first} start`, `${first} end`, `${second} start`, `${second} end`]);
  });
});
