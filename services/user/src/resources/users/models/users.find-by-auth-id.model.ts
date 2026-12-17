import { User } from '../../../models/index.js';

export async function findUserByAuthId(authId: string): Promise<User | null> {
  return User.findOne({ where: { authId } });
}
