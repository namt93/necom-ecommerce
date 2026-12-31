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
  addresses: '/api/addresses',
  cart: '/api/cart',
  cartItems: '/api/cart/items',
} as const;

export const addressUrl = (id: string): string => `${apiUrls.addresses}/${encodeURIComponent(id)}`;

export const cartItemUrl = (id: string): string => `${apiUrls.cartItems}/${encodeURIComponent(id)}`;

export async function get<T>(url: string, params?: object, signal?: AbortSignal): Promise<T> {
  const response = await apiClient.get<T>(url, { params, signal });
  return response.data;
}

export async function post<T>(url: string, body: object): Promise<T> {
  const response = await apiClient.post<T>(url, body);
  return response.data;
}

export async function patch<T>(url: string, body: object): Promise<T> {
  const response = await apiClient.patch<T>(url, body);
  return response.data;
}

export async function remove(url: string): Promise<void> {
  await apiClient.delete(url);
}

export type AppQueryOptions<T> = Omit<UseQueryOptions<T, AxiosError>, 'queryKey'>;
