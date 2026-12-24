import type { components } from '@ecommerce/api-types/openapi';

export type ProductCategory = components['schemas']['ProductCategory'];

export type ProductListItem = components['schemas']['ProductListItem'];

export type ProductListResponse = components['schemas']['ProductListResponse'];

export type ProductDetail = components['schemas']['ProductDetail'];

export type ProductDetailOption = components['schemas']['ProductDetailOption'];

export type ProductDetailOptionValue = components['schemas']['ProductDetailOptionValue'];

export type ProductDetailVariant = components['schemas']['ProductDetailVariant'];

export type ProductListParams = {
  limit: number;
  offset: number;
  search?: string;
  orderBy: 'createdAt' | 'name';
  sort: 'asc' | 'desc';
};
