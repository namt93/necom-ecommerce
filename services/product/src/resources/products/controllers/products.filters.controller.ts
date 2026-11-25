import type { Request, Response } from 'express';
import { getProductFilters } from '../services/products.service.js';
import { productsFiltersQuerySchema } from '../schemas/products.filters.schema.js';
import { sendInvalidQuery } from './invalid-query.js';

export async function getProductFiltersHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = productsFiltersQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendInvalidQuery(res, parsed.error);
    return;
  }

  res.json(await getProductFilters(parsed.data));
}
