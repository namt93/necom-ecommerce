import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { apiUrls, get } from '@/services/request';
import type { AppQueryOptions } from '@/services/request';
import type { ProductListParams, ProductListResponse } from '@/types/product';

export function useQueryProducts(
  params: ProductListParams,
  options?: AppQueryOptions<ProductListResponse>,
) {
  return useQuery<ProductListResponse, AxiosError>({
    queryKey: [apiUrls.products, params],
    queryFn: ({ signal }) =>
      get<ProductListResponse>(apiUrls.products, params, signal),
    placeholderData: keepPreviousData,
    ...options,
  });
}
