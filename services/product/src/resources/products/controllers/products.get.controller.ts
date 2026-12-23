import type { Request, Response } from 'express';
import { getProduct } from '../services/products.get.service.js';
import { productSlugParamsSchema } from '../schemas/products.get.schema.js';
import { sendInvalidInput } from './invalid-input.js';

export async function getProductHandler(req: Request, res: Response): Promise<void> {
  const parsed = productSlugParamsSchema.safeParse(req.params);

  if (!parsed.success) {
    sendInvalidInput(res, parsed.error, 'Invalid path parameters');
    return;
  }

  const product = await getProduct(parsed.data.slug);

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  res.json(product);
}
