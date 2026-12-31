import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { UNAUTHORIZED } from '@/constants/auth';
import { useAuth } from '@/services/auth/useAuth';
import { apiUrls, cartItemUrl, get, patch, post, remove } from '@/services/request';
import type { AppQueryOptions } from '@/services/request';
import type { Cart, CartItemCreateRequest, CartItemUpdateRequest, CartLine } from '@/types/cart';
import type { ApiError } from '@/types/api';

export function useQueryCart(options?: AppQueryOptions<Cart>) {
  const { isAuthenticated, user } = useAuth();

  return useQuery<Cart, AxiosError>({
    queryKey: [apiUrls.cart, user?.id],
    queryFn: ({ signal }) => get<Cart>(apiUrls.cart, undefined, signal),
    enabled: isAuthenticated,
    retry: (failureCount, error) => error.response?.status !== UNAUTHORIZED && failureCount < 1,
    ...options,
  });
}

function useRefreshCart() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [apiUrls.cart] });
}

export function useMutationAddCartItem() {
  const onSettled = useRefreshCart();

  return useMutation<CartLine, AxiosError<ApiError>, CartItemCreateRequest>({
    mutationFn: (body) => post<CartLine>(apiUrls.cartItems, body),
    onSettled,
  });
}

export function useMutationUpdateCartItem() {
  const onSettled = useRefreshCart();

  return useMutation<CartLine, AxiosError, CartItemUpdateRequest & { id: string }>({
    mutationFn: ({ id, quantity }) => patch<CartLine>(cartItemUrl(id), { quantity }),
    onSettled,
  });
}

export function useMutationDeleteCartItem() {
  const onSettled = useRefreshCart();

  return useMutation<void, AxiosError, string>({
    mutationFn: (id) => remove(cartItemUrl(id)),
    onSettled,
  });
}
