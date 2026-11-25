import type { Request, Response } from 'express';
import { listProducts } from '../services/products.service.js';
import { productsListQuerySchema } from '../schemas/products.list.schema.js';
import { sendInvalidQuery } from './invalid-query.js';

export async function listProductsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = productsListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendInvalidQuery(res, parsed.error);
    return;
  }

  res.json(await listProducts(parsed.data));
}
