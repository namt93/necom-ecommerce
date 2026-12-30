import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { UNAUTHORIZED } from '@/constants/auth';
import { useAuth } from '@/services/auth/useAuth';
import { addressUrl, apiUrls, get, patch, post, remove } from '@/services/request';
import type { AppQueryOptions } from '@/services/request';
import type {
  Address,
  AddressCreateRequest,
  AddressList,
  AddressUpdateRequest,
} from '@/types/address';

export function useQueryAddresses(options?: AppQueryOptions<AddressList>) {
  const { isAuthenticated, user } = useAuth();
  const userId = user?.id;

  return useQuery<AddressList, AxiosError>({
    queryKey: [apiUrls.addresses, userId],
    queryFn: ({ signal }) => get<AddressList>(apiUrls.addresses, { userId }, signal),
    enabled: isAuthenticated && Boolean(userId),
    retry: (failureCount, error) => error.response?.status !== UNAUTHORIZED && failureCount < 1,
    ...options,
  });
}

function useRefreshAddresses() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [apiUrls.addresses] });
}

export function useMutationCreateAddress() {
  const onSettled = useRefreshAddresses();

  return useMutation<Address, AxiosError, AddressCreateRequest>({
    mutationFn: (body) => post<Address>(apiUrls.addresses, body),
    onSettled,
  });
}

export function useMutationUpdateAddress() {
  const onSettled = useRefreshAddresses();

  return useMutation<Address, AxiosError, { id: string; changes: AddressUpdateRequest }>({
    mutationFn: ({ id, changes }) => patch<Address>(addressUrl(id), changes),
    onSettled,
  });
}

export function useMutationDeleteAddress() {
  const onSettled = useRefreshAddresses();

  return useMutation<void, AxiosError, string>({
    mutationFn: (id) => remove(addressUrl(id)),
    onSettled,
  });
}
