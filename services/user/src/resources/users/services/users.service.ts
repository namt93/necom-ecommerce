import type { components } from '@ecommerce/api-types/openapi';
import { fetchAuth0Profile } from '../../../clients/auth0-userinfo.js';
import type { User } from '../../../models/user.model.js';
import { findUserByAuthId } from '../models/users.find-by-auth-id.model.js';
import { findOrCreateUserByAuthId } from '../models/users.find-or-create.model.js';

export type CurrentUser = components['schemas']['CurrentUser'];

function toCurrentUser(user: User): CurrentUser {
  return {
    id: user.id,
    role: user.role,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}

export async function getCurrentUser(
  authId: string,
  accessToken: string | undefined
): Promise<CurrentUser | null> {
  const existing = await findUserByAuthId(authId);
  if (existing !== null) return toCurrentUser(existing);
  if (accessToken === undefined) return null;
  const profile = await fetchAuth0Profile(accessToken);
  if (profile === null) return null;
  const created = await findOrCreateUserByAuthId(authId, {
    email: profile.email,
    displayName: profile.name,
    avatarUrl: profile.picture,
  });
  return toCurrentUser(created);
}
