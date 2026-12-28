import { User } from '../../../models/user.model.js';
import { setupUserSchema } from '../../../test/database.js';
import { findUserByAuthId } from './users.find-by-auth-id.model.js';

describe('findUserByAuthId', () => {
  setupUserSchema();

  beforeEach(async () => {
    await User.create({ authId: 'auth0|abc', role: 'customer', email: 'an@example.com' });
  });

  it('finds the user with that auth id', async () => {
    await expect(findUserByAuthId('auth0|abc')).resolves.toMatchObject({
      authId: 'auth0|abc',
      email: 'an@example.com',
    });
  });

  it('returns null for an unknown auth id', async () => {
    await expect(findUserByAuthId('auth0|other')).resolves.toBeNull();
  });
});
