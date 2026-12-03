import type { Request, Response } from 'express';
import { listProducts } from '../services/products.service.js';
import { productsListQuerySchema } from '../schemas/products.list.schema.js';
import { sendInvalidInput } from './invalid-input.js';

export async function listProductsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = productsListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendInvalidInput(res, parsed.error, 'Invalid query parameters');
    return;
  }

  res.json(await listProducts(parsed.data));
}
