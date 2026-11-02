import { z } from 'zod';

const integerParam = (message: string) =>
  z.string().regex(/^\d+$/, message).transform(Number).pipe(z.int());

export const productsListQuerySchema = z.strictObject({
  limit: integerParam('Must be an integer')
    .pipe(z.number().min(1).max(100))
    .default(20),
  offset: integerParam('Must be an integer of 0 or more').default(0),
  categoryId: z.uuid().optional(),
  search: z.string().trim().min(1).max(100).optional(),
  orderBy: z.enum(['createdAt', 'name']).default('createdAt'),
  sort: z.enum(['asc', 'desc']).default('desc'),
});

export type ProductsListQuery = z.infer<typeof productsListQuerySchema>;
