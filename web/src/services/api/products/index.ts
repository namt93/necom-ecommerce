import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { apiUrls, get } from '@/services/request';
import type { AppQueryOptions } from '@/services/request';
import type { ProductDetail, ProductListParams, ProductListResponse } from '@/types/product';

const RETRY_LIMIT = 1;
const CLIENT_ERROR_MIN = 400;
const SERVER_ERROR_MIN = 500;

const retryUnlessClientError = (failureCount: number, error: AxiosError): boolean => {
  const status = error.response?.status;
  const isClientError =
    status !== undefined && status >= CLIENT_ERROR_MIN && status < SERVER_ERROR_MIN;
  return !isClientError && failureCount < RETRY_LIMIT;
};

export function useQueryProducts(
  params: ProductListParams,
  options?: AppQueryOptions<ProductListResponse>
) {
  return useQuery<ProductListResponse, AxiosError>({
    queryKey: [apiUrls.products, params],
    queryFn: ({ signal }) => get<ProductListResponse>(apiUrls.products, params, signal),
    placeholderData: keepPreviousData,
    ...options,
  });
}

export function useQueryProduct(slug: string, options?: AppQueryOptions<ProductDetail>) {
  const url = `${apiUrls.products}/${encodeURIComponent(slug)}`;
  return useQuery<ProductDetail, AxiosError>({
    queryKey: [url],
    queryFn: ({ signal }) => get<ProductDetail>(url, undefined, signal),
    retry: retryUnlessClientError,
    ...options,
  });
}
