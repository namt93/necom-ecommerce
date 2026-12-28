import { User } from '../../../models/user.model.js';

export async function findUserByAuthId(authId: string): Promise<User | null> {
  return User.findOne({ where: { authId } });
}
