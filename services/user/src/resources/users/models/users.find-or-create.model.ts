import { User } from '../../../models/index.js';

export async function findOrCreateUserBySub(sub: string): Promise<User> {
  const [user] = await User.findOrCreate({
    where: { sub },
    defaults: { sub, role: 'customer' },
  });
  return user;
}
