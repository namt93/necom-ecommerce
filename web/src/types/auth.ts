export type AuthUser = {
  id: string;
};

export type AuthState = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  login: (returnTo?: string) => Promise<void>;
  logout: () => Promise<void>;
};
