import { z } from 'zod';
import { optionsParam } from './products.list.schema.js';

export const productsFiltersQuerySchema = z.strictObject({
  categoryId: z.uuid().optional(),
  options: optionsParam.optional(),
});

export type ProductsFiltersQuery = z.infer<typeof productsFiltersQuerySchema>;
