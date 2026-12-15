import type { AuthState } from '@/types/auth';

export const authState = (overrides: Partial<AuthState> = {}): AuthState => ({
  isAuthenticated: false,
  isLoading: false,
  user: null,
  login: jest.fn().mockResolvedValue(undefined),
  logout: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});
