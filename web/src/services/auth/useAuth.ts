import type { AuthState } from '@/types/auth';

const ANONYMOUS: AuthState = { isAuthenticated: false, user: null };

export function useAuth(): AuthState {
  return ANONYMOUS;
}
