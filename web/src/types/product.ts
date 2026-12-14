import type { components } from '@ecommerce/api-types/openapi';

export type ProductCategory = components['schemas']['ProductCategory'];

export type ProductListItem = components['schemas']['ProductListItem'];

export type ProductListResponse = components['schemas']['ProductListResponse'];

export type ProductListParams = {
  limit: number;
  offset: number;
  search?: string;
  orderBy: 'createdAt' | 'name';
  sort: 'asc' | 'desc';
};
