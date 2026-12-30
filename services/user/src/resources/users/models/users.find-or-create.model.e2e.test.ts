import { User } from '../../../models/user.model.js';
import { setupUserSchema } from '../../../test/database.js';
import { findOrCreateUserByAuthId } from './users.find-or-create.model.js';

const SUB = 'auth0|abc';
const PROFILE = { email: 'an@example.com', displayName: 'Nguyễn Văn An', avatarUrl: null };

describe('findOrCreateUserByAuthId', () => {
  setupUserSchema();

  it('creates a customer with the profile', async () => {
    await expect(findOrCreateUserByAuthId(SUB, PROFILE)).resolves.toMatchObject({
      authId: SUB,
      role: 'customer',
      ...PROFILE,
    });
  });

  it('returns the existing user without changing it', async () => {
    const created = await findOrCreateUserByAuthId(SUB, PROFILE);

    const found = await findOrCreateUserByAuthId(SUB, { ...PROFILE, email: 'new@example.com' });

    expect(found.id).toBe(created.id);
    expect(found.email).toBe(PROFILE.email);
    await expect(User.count()).resolves.toBe(1);
  });
});
