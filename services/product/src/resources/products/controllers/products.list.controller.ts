import type { Request, Response } from 'express';
import { listProducts } from '../services/products.service.js';
import { productsListQuerySchema } from '../schemas/products.list.schema.js';

export async function listProductsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = productsListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    const details = parsed.error.issues.flatMap((issue) =>
      issue.code === 'unrecognized_keys'
        ? issue.keys.map((key) => ({
            field: key,
            message: 'Unknown parameter',
          }))
        : [{ field: issue.path.join('.'), message: issue.message }],
    );
    res.status(400).json({ error: 'Invalid query parameters', details });
    return;
  }

  res.json(await listProducts(parsed.data));
}
