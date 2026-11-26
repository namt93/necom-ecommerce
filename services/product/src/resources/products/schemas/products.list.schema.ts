import { z } from 'zod';
import {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  categoryIdSchema,
  orderBySchema,
  searchTermSchema,
  sortSchema,
} from './products.shared.schema.js';

const integerParam = (message: string) =>
  z.string().regex(/^\d+$/, message).transform(Number).pipe(z.int());

export const productsListQuerySchema = z.strictObject({
  limit: integerParam('Must be an integer')
    .pipe(z.number().min(1).max(MAX_LIMIT))
    .default(DEFAULT_LIMIT),
  offset: integerParam('Must be an integer of 0 or more').default(0),
  categoryId: categoryIdSchema.optional(),
  search: searchTermSchema.optional(),
  orderBy: orderBySchema,
  sort: sortSchema,
});

export type ProductsListQuery = z.infer<typeof productsListQuerySchema>;
