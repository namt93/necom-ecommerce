import { fetchAuth0Profile } from '../../../clients/auth0-userinfo.js';
import type { User } from '../../../models/user.model.js';
import { findUserByAuthId } from '../models/users.find-by-auth-id.model.js';
import { findOrCreateUserByAuthId } from '../models/users.find-or-create.model.js';
import { getCurrentUser } from './users.service.js';

jest.mock('../../../clients/auth0-userinfo.js', () => ({ fetchAuth0Profile: jest.fn() }));
jest.mock('../models/users.find-by-auth-id.model.js', () => ({ findUserByAuthId: jest.fn() }));
jest.mock('../models/users.find-or-create.model.js', () => ({
  findOrCreateUserByAuthId: jest.fn(),
}));

const SUB = 'auth0|abc';
const CURRENT = {
  id: '3f1c2b9a-8d4e-4a51-9c3b-2f6e7a1d5c40',
  role: 'customer',
  email: 'an@example.com',
  displayName: 'Nguyễn Văn An',
  avatarUrl: null,
};
const user = { ...CURRENT, authId: SUB } as unknown as User;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(findUserByAuthId).mockResolvedValue(null);
  jest.mocked(findOrCreateUserByAuthId).mockResolvedValue(user);
});

describe('getCurrentUser', () => {
  it('returns an existing user without asking Auth0', async () => {
    jest.mocked(findUserByAuthId).mockResolvedValue(user);

    await expect(getCurrentUser(SUB, 'token')).resolves.toEqual(CURRENT);
    expect(fetchAuth0Profile).not.toHaveBeenCalled();
  });

  it('creates a new user from the Auth0 profile', async () => {
    jest
      .mocked(fetchAuth0Profile)
      .mockResolvedValue({ email: CURRENT.email, name: CURRENT.displayName, picture: null });

    await expect(getCurrentUser(SUB, 'token')).resolves.toEqual(CURRENT);
    expect(findOrCreateUserByAuthId).toHaveBeenCalledWith(SUB, {
      email: CURRENT.email,
      displayName: CURRENT.displayName,
      avatarUrl: null,
    });
  });

  it.each([
    ['there is no access token', undefined],
    ['Auth0 returns no profile', 'token'],
  ])('returns null and creates nothing when %s', async (_label, token) => {
    jest.mocked(fetchAuth0Profile).mockResolvedValue(null);

    await expect(getCurrentUser(SUB, token)).resolves.toBeNull();
    expect(findOrCreateUserByAuthId).not.toHaveBeenCalled();
  });

  it.each([
    ['the lookup', findUserByAuthId],
    ['the Auth0 call', fetchAuth0Profile],
    ['the insert', findOrCreateUserByAuthId],
  ])('lets a failure of %s propagate', async (_label, dependency) => {
    jest
      .mocked(fetchAuth0Profile)
      .mockResolvedValue({ email: CURRENT.email, name: null, picture: null });
    jest.mocked(dependency as () => Promise<unknown>).mockRejectedValue(new Error('db down'));

    await expect(getCurrentUser(SUB, 'token')).rejects.toThrow('db down');
  });
});
