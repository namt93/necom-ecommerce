import { useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { UNAUTHORIZED } from '@/constants/auth';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls, get } from '@/services/request';
import type { AppQueryOptions } from '@/services/request';
import type { CurrentUser } from '@/types/user';

export function useQueryCurrentUser(options?: AppQueryOptions<CurrentUser>) {
  const { isAuthenticated } = useAuth();

  return useQuery<CurrentUser, AxiosError>({
    queryKey: [apiUrls.currentUser],
    queryFn: ({ signal }) => get<CurrentUser>(apiUrls.currentUser, undefined, signal),
    enabled: isAuthenticated,
    retry: (failureCount, error) => error.response?.status !== UNAUTHORIZED && failureCount < 1,
    ...options,
  });
}
