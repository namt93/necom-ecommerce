import axios from 'axios';
import type { AxiosError } from 'axios';
import type { UseQueryOptions } from '@tanstack/react-query';
import { getAccessToken } from '@/services/auth/token';

export const apiClient = axios.create({ timeout: 30_000 });

apiClient.interceptors.request.use(async (requestConfig) => {
  const token = await getAccessToken();
  if (token) {
    requestConfig.headers.set('Authorization', `Bearer ${token}`);
  }
  return requestConfig;
});

export const apiUrls = {
  products: '/api/products',
  currentUser: '/api/users/me',
} as const;

export async function get<T>(url: string, params?: object, signal?: AbortSignal): Promise<T> {
  const response = await apiClient.get<T>(url, { params, signal });
  return response.data;
}

export type AppQueryOptions<T> = Omit<UseQueryOptions<T, AxiosError>, 'queryKey'>;
