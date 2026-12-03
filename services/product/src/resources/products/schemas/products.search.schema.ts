import { z } from 'zod';
import {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_OPTION_ID,
  MAX_OPTIONS,
  MAX_PRICE,
  categoryIdSchema,
  orderBySchema,
  searchTermSchema,
  sortSchema,
} from './products.shared.schema.js';

const priceSchema = z.int().min(0).max(MAX_PRICE);

const optionsSchema = z
  .array(z.int().min(1).max(MAX_OPTION_ID))
  .transform((ids) => [...new Set(ids)])
  .pipe(z.array(z.number()).max(MAX_OPTIONS));

export const productsSearchBodySchema = z
  .strictObject({
    limit: z.int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
    offset: z.int().min(0).default(0),
    categoryId: categoryIdSchema.optional(),
    search: searchTermSchema.optional(),
    minPrice: priceSchema.optional(),
    maxPrice: priceSchema.optional(),
    options: optionsSchema.optional(),
    onSale: z.literal(true).optional(),
    orderBy: orderBySchema,
    sort: sortSchema,
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    {
      path: ['maxPrice'],
      message: 'Must be greater than or equal to minPrice',
    },
  );

export const productsSearchQuerySchema = z.strictObject({});

export type ProductsSearchBody = z.infer<typeof productsSearchBodySchema>;
