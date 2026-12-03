import type { Request, Response } from 'express';
import { searchProducts } from '../services/products.service.js';
import {
  productsSearchBodySchema,
  productsSearchQuerySchema,
} from '../schemas/products.search.schema.js';
import { sendInvalidInput } from './invalid-input.js';

export async function searchProductsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const query = productsSearchQuerySchema.safeParse(req.query);

  if (!query.success) {
    sendInvalidInput(res, query.error, 'Invalid query parameters');
    return;
  }

  const parsed = productsSearchBodySchema.safeParse(req.body);

  if (!parsed.success) {
    sendInvalidInput(res, parsed.error, 'Invalid request body');
    return;
  }

  res.json(await searchProducts(parsed.data));
}
