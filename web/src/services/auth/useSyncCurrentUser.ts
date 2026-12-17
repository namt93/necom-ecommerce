import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { LOGIN_RETRY_KEY, UNAUTHORIZED } from '@/constants/auth';
import { useQueryCurrentUser } from '@/services/api/users';
import { useAuth } from '@/services/auth/useAuth';

export function useSyncCurrentUser(): void {
  const { login, logout } = useAuth();
  const { isSuccess, error } = useQueryCurrentUser();
  const { pathname, search } = useLocation();
  const returnTo = useRef('');

  useEffect(() => {
    returnTo.current = `${pathname}${search}`;
  }, [pathname, search]);

  useEffect(() => {
    const unauthorized = error?.response?.status === UNAUTHORIZED;
    if (isSuccess || (error !== null && !unauthorized)) {
      sessionStorage.removeItem(LOGIN_RETRY_KEY);
      return;
    }
    if (!unauthorized) return;
    if (sessionStorage.getItem(LOGIN_RETRY_KEY) === null) {
      sessionStorage.setItem(LOGIN_RETRY_KEY, 'true');
      void login(returnTo.current);
      return;
    }
    void logout();
  }, [isSuccess, error, login, logout]);
}
