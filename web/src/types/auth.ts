export type AuthUser = {
  id: string;
};

export type AuthState = {
  isAuthenticated: boolean;
  user: AuthUser | null;
};
