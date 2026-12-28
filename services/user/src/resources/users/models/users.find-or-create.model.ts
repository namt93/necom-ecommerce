import { User } from '../../../models/user.model.js';

export type NewUserProfile = {
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
};

export async function findOrCreateUserByAuthId(
  authId: string,
  profile: NewUserProfile
): Promise<User> {
  const [user] = await User.findOrCreate({
    where: { authId },
    defaults: { authId, role: 'customer', ...profile },
  });
  return user;
}
