import type { components } from '@ecommerce/api-types/openapi';
import { findOrCreateUserBySub } from '../models/users.find-or-create.model.js';

export type CurrentUser = components['schemas']['CurrentUser'];

export async function getCurrentUser(sub: string): Promise<CurrentUser> {
  const user = await findOrCreateUserBySub(sub);
  return {
    id: user.id,
    role: user.role,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}
